const Booking = require('../models/Booking');
const Transaction = require('../models/Transaction');
const User = require('../models/User');
const { generateOrderId, initiatePayIn, checkPayInStatus } = require('../utils/dhankubera');
const { finalizeWalletPayment, normalizeGatewayStatus, extractUtr } = require('../utils/paymentService');

// @desc    Create payment order (standalone — used by /api/payments/create-order)
// @route   POST /api/payments/create-order
// @access  Private
exports.createPaymentOrder = async (req, res) => {
  try {
    const { bookingId } = req.body;

    const booking = await Booking.findById(bookingId)
      .populate('user')
      .populate('professional');

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    if (booking.user._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized'
      });
    }

    if (booking.paymentStatus === 'paid') {
      return res.status(400).json({
        success: false,
        message: 'Payment already completed'
      });
    }

    const orderid = generateOrderId('PAY');
    // CRITICAL: callback URL must be the BACKEND API, not the frontend
    const callbackUrl = process.env.PAYIN_CALLBACK_URL || `https://mycarepe.com/api/payments/payin-callback`;

    let dhankuberaResponse;
    try {
      dhankuberaResponse = await initiatePayIn({
        amount: Number(booking.amount),
        mobile: String(booking.user.phone || '').trim(),
        name: String(booking.user.name || 'Customer').trim(),
        orderid,
        callbackUrl,
      });
    } catch (err) {
      console.error('Dhankubera PayIn error (createPaymentOrder):', err.message);
      return res.status(502).json({
        success: false,
        message: 'Payment gateway error. Please try again later.'
      });
    }

    if (!dhankuberaResponse.success) {
      return res.status(502).json({
        success: false,
        message: 'Payment gateway error. Please try again later.'
      });
    }

    const paymentUrl = dhankuberaResponse.paymentUrl || dhankuberaResponse.shortLink;
    if (!paymentUrl) {
      return res.status(502).json({
        success: false,
        message: 'Payment URL not received from gateway.'
      });
    }

    // Create transaction record
    const transaction = await Transaction.create({
      user: booking.user._id,
      professional: booking.professional._id,
      type: 'booking',
      amount: booking.amount,
      status: 'PENDING_CONFIRMATION',
      paymentMethod: 'upi',
      booking: booking._id,
      paymentGatewayResponse: {
        orderId: orderid,
        rawResponse: dhankuberaResponse.responseData,
      },
      metadata: {
        gateway: 'dhankubera',
        bookingId: booking._id,
        professionalId: booking.professional._id,
        serviceType: booking.serviceType,
        callbackUrl,
      }
    });

    booking.transaction = transaction._id;
    booking.paymentId = orderid;
    await booking.save();

    res.status(200).json({
      success: true,
      message: 'Payment order created',
      paymentSession: orderid,
      orderId: orderid,
      paymentUrl,
      qrCode: dhankuberaResponse.qrCode || null,
    });
  } catch (error) {
    const isProduction = (process.env.NODE_ENV || '').toString().trim().toLowerCase() === 'production';
    console.error('Payment order creation error:', isProduction ? error.message : (error.response?.data || error));
    res.status(500).json({
      success: false,
      message: error.response?.data?.message || error.message
    });
  }
};

// @desc    Verify payment (by orderId) using Dhankubera
// @route   POST /api/payments/verify
// @access  Private
exports.verifyPayment = async (req, res) => {
  try {
    const { orderId } = req.body;
    if (!orderId) {
      return res.status(400).json({ success: false, message: 'orderId is required' });
    }

    const transaction = await Transaction.findOne({ 'paymentGatewayResponse.orderId': orderId });
    if (!transaction) {
      return res.status(404).json({ success: false, message: 'Transaction not found' });
    }

    // ── Wallet / recharge payments → use central finalizeWalletPayment (UTR-aware)
    if (transaction.type === 'recharge') {
      const result = await finalizeWalletPayment(orderId);
      console.log(`[verifyPayment] recharge result:`, JSON.stringify(result));

      if (result.status === 'success') {
        return res.status(200).json({
          success: true,
          message: 'Payment verified successfully',
          balance: result.balance,
          utr: result.utr || null,
          amount: result.amount,
          alreadyProcessed: result.alreadyProcessed || false,
        });
      }
      if (result.status === 'PENDING_CONFIRMATION') {
        return res.status(200).json({
          success: false,
          status: 'PENDING_CONFIRMATION',
          message: result.message || 'Payment is still processing',
        });
      }
      return res.status(400).json({
        success: false,
        status: 'failed',
        message: result.message || 'Payment failed',
      });
    }

    // ── Booking payments — call gateway with UTR-aware normalizer
    let rawData = {};
    try {
      const statusResp = await checkPayInStatus({
        userid: process.env.DHANKUBERA_USER_ID,
        orderid: orderId,
      });
      rawData = statusResp?.responseData || {};
    } catch (err) {
      console.error('[verifyPayment] Gateway check error:', err.message);
      return res.status(200).json({ success: false, status: 'PENDING_CONFIRMATION', message: 'Gateway unreachable, retry shortly' });
    }

    console.log(`[verifyPayment] booking gateway raw:`, JSON.stringify(rawData));

    const gatewayStatus = normalizeGatewayStatus(rawData); // handles UTR + bank-side-pending → success
    const receivedAmount = Number(rawData?.amount) || 0;
    const utr = extractUtr(rawData);

    const booking = transaction.booking
      ? await Booking.findById(transaction.booking)
      : null;

    if (gatewayStatus === 'success') {
      // Credit / confirm only once
      if (transaction.status !== 'success') {
        await Transaction.findByIdAndUpdate(transaction._id, {
          $set: {
            status: 'success',
            processedAt: new Date(),
            utr: utr,
            amount: receivedAmount || transaction.amount,
            'paymentGatewayResponse.rawResponse': rawData,
            'paymentGatewayResponse.verifiedAmount': receivedAmount,
          },
        });
        if (booking) {
          await Booking.findByIdAndUpdate(booking._id, {
            $set: { paymentStatus: 'paid', status: 'CONFIRMED' },
          });
          console.log(`[verifyPayment] BOOKING_CONFIRMED bookingId=${booking._id}`);
        }
      }
      return res.status(200).json({
        success: true,
        message: 'Payment verified successfully',
        utr: utr || null,
        amount: receivedAmount || transaction.amount,
        booking: booking || null,
      });
    }

    if (gatewayStatus === 'PENDING_CONFIRMATION') {
      // Never mark as failed while still pending — let frontend retry
      return res.status(200).json({
        success: false,
        status: 'PENDING_CONFIRMATION',
        message: 'Payment is still processing at gateway, please wait',
      });
    }

    // Only mark failed when gateway definitively says failed
    if (transaction.status !== 'success') {
      await Transaction.findByIdAndUpdate(transaction._id, {
        $set: {
          status: 'failed',
          processedAt: new Date(),
          'paymentGatewayResponse.rawResponse': rawData,
        },
      });
    }
    return res.status(400).json({
      success: false,
      status: 'failed',
      message: 'Payment failed at gateway',
    });
  } catch (error) {
    const isProduction = (process.env.NODE_ENV || '').toString().trim().toLowerCase() === 'production';
    console.error('Payment verification error:', isProduction ? error.message : (error.response?.data || error));
    res.status(500).json({
      success: false,
      message: error.response?.data?.message || error.message
    });
  }
};


// @desc    Get transaction history
// @route   GET /api/payments/transactions
// @access  Private
exports.getTransactions = async (req, res) => {
  try {
    const { type, status, page = 1, limit = 10 } = req.query;

    let query = {};

    if (req.user.role === 'professional') {
      // Professional sees their earning and withdrawal transactions
      query.professional = req.user._id;
      if (!type) query.type = { $in: ['earning', 'withdrawal', 'commission'] };
    } else {
      // User sees their booking, recharge, refund, mobile_recharge transactions
      query.user = req.user._id;
      if (!type) query.type = { $in: ['booking', 'recharge', 'refund', 'mobile_recharge'] };
    }

    if (type) query.type = type;
    if (status) query.status = status;

    const skip = (page - 1) * limit;

    const transactions = await Transaction.find(query)
      .populate('user', 'name email profileImage')
      .populate('professional', 'name profession specialization profileImage')
      .populate('booking', '_id serviceType status scheduledDate scheduledTime duration amount')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip(skip);

    const total = await Transaction.countDocuments(query);

    res.status(200).json({
      success: true,
      count: transactions.length,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / limit),
      transactions
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};
