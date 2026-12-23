const Transaction = require('../models/Transaction');
const User = require('../models/User');
const Booking = require('../models/Booking');
const { generateOrderId, initiatePayIn, checkPayInStatus, initiatePayout, checkPayoutStatus } = require('../utils/dhankubera');
const { finalizeWalletPayment, normalizeGatewayStatus } = require('../utils/paymentService');

// ─────────────────────────────────────────────────────────────────────────────
// initiatePayIn — initiate a generic PayIn (used for booking payments)
// ─────────────────────────────────────────────────────────────────────────────
exports.initiatePayIn = async (req, res) => {
  try {
    const { amount, mobile, name } = req.body || {};

    if (!amount || !mobile || !name) {
      return res.status(400).json({ success: false, message: 'amount, mobile, and name are required' });
    }

    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      return res.status(400).json({ success: false, message: 'amount must be a positive number' });
    }

    const orderid = generateOrderId('PAY');

    const callbackUrl = process.env.PAYIN_CALLBACK_URL || `https://mycarepe.com/api/payments/payin-callback`;

    console.log(`[PayIn] Initiating payment orderid=${orderid} amount=${numericAmount} callbackUrl=${callbackUrl}`);

    const paymentResponse = await initiatePayIn({
      amount: numericAmount,
      mobile: String(mobile).trim(),
      name: String(name).trim(),
      orderid,
      callbackUrl,
    });

    if (!paymentResponse.success) {
      return res.status(502).json({ success: false, message: 'Payment gateway initiation failed' });
    }

    const transaction = await Transaction.create({
      user: req.user?._id,
      type: 'booking',
      amount: numericAmount,
      status: 'PENDING_CONFIRMATION',
      walletCredited: false,
      paymentMethod: 'upi',
      paymentGatewayResponse: {
        orderId: orderid,
        rawResponse: paymentResponse.responseData,
      },
      metadata: {
        gateway: 'dhankubera',
        callbackUrl,
      },
    });

    console.log(`[PayIn] Transaction created _id=${transaction._id} orderid=${orderid}`);

    return res.status(200).json({
      success: true,
      transactionId: transaction._id,
      orderId: orderid,
      qr_code: paymentResponse.qrCode,
      url: paymentResponse.paymentUrl || paymentResponse.shortLink,
      short_link: paymentResponse.shortLink,
    });
  } catch (error) {
    console.error('[PayIn] Initiation error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to initiate payment at the moment' });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// payinCallback — called by DhanKubera gateway (server-to-server POST)
//   OR by browser redirect (GET with query params)
//
// For server callbacks: verifies payment and credits wallet via central service.
// For browser redirects: redirects user to appropriate frontend page.
// ─────────────────────────────────────────────────────────────────────────────
exports.payinCallback = async (req, res) => {
  const isBrowserRequest = req.headers.accept && req.headers.accept.includes('text/html');
  const frontendUrl = process.env.FRONTEND_URL || 'https://mycarepe.com';

  try {
    // Extract order ID from wherever the gateway sends it
    const orderId =
      req.body?.client_txn_id ||
      req.body?.orderid ||
      req.body?.orderId ||
      req.body?.order_id ||
      req.query?.client_txn_id ||
      req.query?.orderid ||
      req.query?.orderId ||
      req.query?.order_id;

    console.log(`[Callback] CALLBACK_RECEIVED method=${req.method} content-type=${req.headers['content-type']} orderId=${orderId}`);
    console.log(`[Callback] body keys=${Object.keys(req.body || {}).join(',')}, query keys=${Object.keys(req.query || {}).join(',')}`);

    if (!orderId) {
      console.warn('[Callback] No orderId found in callback — ignoring');
      if (isBrowserRequest) return res.redirect(`${frontendUrl}/user/wallet`);
      return res.status(200).send('OK');
    }

    // Find transaction to determine redirect type
    const transaction = await Transaction.findOne({ 'paymentGatewayResponse.orderId': orderId });

    if (!transaction) {
      console.error(`[Callback] TRANSACTION_NOT_FOUND orderId=${orderId}`);
      if (isBrowserRequest) return res.redirect(`${frontendUrl}/user/wallet`);
      return res.status(200).send('OK');
    }

    // Log the raw incoming webhook/redirect immediately
    await Transaction.findByIdAndUpdate(transaction._id, {
      $push: {
        auditLogs: {
          action: isBrowserRequest ? 'BROWSER_REDIRECT_RECEIVED' : 'WEBHOOK_RECEIVED',
          message: `Received ${req.method} request to callback URL`,
          data: {
            body: req.body,
            query: req.query
          }
        }
      }
    });

    // For recharge transactions: use central service
    if (transaction.type === 'recharge') {
      const result = await finalizeWalletPayment(orderId);
      console.log(`[Callback] finalizeWalletPayment result:`, JSON.stringify(result));

      if (isBrowserRequest) {
        // Redirect to wallet-callback page which will show success/pending UI
        return res.redirect(`${frontendUrl}/user/wallet-callback?order_id=${orderId}`);
      }
      return res.status(200).send('OK');
    }

    // For booking transactions: check status and update booking
    if (transaction.type === 'booking') {
      let rawData = {};
      try {
        const resp = await checkPayInStatus({
          userid: process.env.DHANKUBERA_USER_ID,
          orderid: orderId,
        });
        rawData = resp?.responseData || {};
      } catch (e) {
        console.error(`[Callback] Gateway status check failed for booking orderId=${orderId}:`, e.message);
      }

      const status = normalizeGatewayStatus(rawData);

      if (status === 'success' && transaction.status !== 'success') {
        await Transaction.findByIdAndUpdate(transaction._id, {
          $set: {
            status: 'success',
            processedAt: new Date(),
            'paymentGatewayResponse.rawResponse': rawData,
          },
        });
        if (transaction.booking) {
          await Booking.findByIdAndUpdate(transaction.booking, {
            $set: { paymentStatus: 'paid', status: 'CONFIRMED' },
          });
          console.log(`[Callback] BOOKING_CONFIRMED bookingId=${transaction.booking}`);
        }
      } else if (status === 'failed' && transaction.status !== 'failed' && transaction.status !== 'success') {
        await Transaction.findByIdAndUpdate(transaction._id, {
          $set: { status: 'failed', processedAt: new Date(), 'paymentGatewayResponse.rawResponse': rawData },
        });
      }

      if (isBrowserRequest) {
        return res.redirect(`${frontendUrl}/user/booking-callback?bookingId=${transaction.booking}&orderId=${orderId}`);
      }
      return res.status(200).send('OK');
    }

    // Fallback
    if (isBrowserRequest) return res.redirect(`${frontendUrl}/user/wallet`);
    return res.status(200).send('OK');

  } catch (error) {
    console.error('[Callback] CRITICAL ERROR:', error.message, error.stack);
    if (isBrowserRequest) return res.redirect(`${frontendUrl}/user/wallet`);
    return res.status(200).send('OK'); // Always return 200 to gateway to prevent retries on error
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// verifyPayInStatus — frontend polling endpoint for payment status
// ─────────────────────────────────────────────────────────────────────────────
exports.verifyPayInStatus = async (req, res) => {
  try {
    const { orderId } = req.body || {};
    if (!orderId) {
      return res.status(400).json({ success: false, message: 'orderId is required' });
    }

    const transaction = await Transaction.findOne({ 'paymentGatewayResponse.orderId': orderId });
    if (!transaction) {
      return res.status(404).json({ success: false, message: 'Transaction not found' });
    }

    // If recharge, use central service
    if (transaction.type === 'recharge') {
      const result = await finalizeWalletPayment(orderId);
      return res.status(200).json({
        success: result.success,
        status: result.status,
        balance: result.balance,
        utr: result.utr || null,
        amount: result.amount,
        message: result.message,
      });
    }

    const resp = await checkPayInStatus({ userid: process.env.DHANKUBERA_USER_ID, orderid: orderId });
    const rawData = resp?.responseData || {};
    const status = normalizeGatewayStatus(rawData);

    if (status === 'success' && transaction.status !== 'success') {
      await Transaction.findByIdAndUpdate(transaction._id, {
        $set: {
          status: 'success',
          processedAt: new Date(),
          'paymentGatewayResponse.rawResponse': rawData,
        },
      });
      if (transaction.booking) {
        await Booking.findByIdAndUpdate(transaction.booking, {
          $set: { paymentStatus: 'paid', status: 'CONFIRMED' },
        });
      }
    } else if (status === 'failed' && transaction.status !== 'failed' && transaction.status !== 'success') {
      await Transaction.findByIdAndUpdate(transaction._id, {
        $set: { status: 'failed', processedAt: new Date(), 'paymentGatewayResponse.rawResponse': rawData },
      });
    }

    return res.status(200).json({ success: true, status, rawStatus: rawData?.status });
  } catch (error) {
    console.error('[VerifyPayIn] Error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to verify payment status' });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// getPaymentStatus — fast DB-only status check (no gateway call)
// ─────────────────────────────────────────────────────────────────────────────
exports.getPaymentStatus = async (req, res) => {
  try {
    const { orderId } = req.params;
    const transaction = await Transaction.findOne({
      user: req.user._id,
      'paymentGatewayResponse.orderId': orderId,
    }).select('status amount utr walletCredited processedAt type');

    if (!transaction) {
      return res.status(404).json({ success: false, message: 'Transaction not found' });
    }

    return res.json({
      success: true,
      status: transaction.status,
      amount: transaction.amount,
      utr: transaction.utr || null,
      walletCredited: transaction.walletCredited,
      processedAt: transaction.processedAt,
    });
  } catch (error) {
    console.error('[GetPaymentStatus] Error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to fetch status' });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// initiatePayout
// ─────────────────────────────────────────────────────────────────────────────
exports.initiatePayout = async (req, res) => {
  try {
    const { amount, mobile, name, accountNumber, ifsc } = req.body || {};
    if (!amount || !mobile || !name || !accountNumber || !ifsc) {
      return res.status(400).json({ success: false, message: 'amount, mobile, name, accountNumber, and ifsc are required' });
    }

    const orderid = generateOrderId('OUT');
    const payoutResponse = await initiatePayout({
      amount: Number(amount),
      name: String(name).trim(),
      accountNumber: String(accountNumber).trim(),
      ifsc: String(ifsc).trim(),
      mobile: String(mobile).trim(),
      orderid,
    });

    const transaction = await Transaction.create({
      user: req.user?._id,
      type: 'withdrawal',
      amount: Number(amount),
      status: 'processing',
      paymentMethod: 'upi',
      paymentGatewayResponse: {
        orderId: orderid,
        rawResponse: payoutResponse.responseData,
      },
      metadata: { gateway: 'dhankubera', payout: true },
    });

    return res.status(200).json({ success: true, transactionId: transaction._id, orderId: orderid });
  } catch (error) {
    console.error('[Payout] Initiation error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to process payout at the moment' });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// payoutCallback
// ─────────────────────────────────────────────────────────────────────────────
exports.payoutCallback = async (req, res) => {
  try {
    const { status, client_txn_id, amount } = req.body || {};
    console.log(`[PayoutCallback] Received status=${status} orderId=${client_txn_id}`);

    const transaction = await Transaction.findOne({ 'paymentGatewayResponse.orderId': client_txn_id });
    if (!transaction) {
      return res.status(200).send('OK');
    }

    const normalizedStatus = normalizeGatewayStatus({ status });
    if (normalizedStatus === 'success') {
      await Transaction.findByIdAndUpdate(transaction._id, { $set: { status: 'success', processedAt: new Date() } });
    } else if (normalizedStatus === 'failed') {
      await Transaction.findByIdAndUpdate(transaction._id, { $set: { status: 'failed', processedAt: new Date() } });
      // Refund wallet on failed payout
      if (transaction.user) {
        const refundAmt = Number(amount || transaction.amount || 0);
        if (refundAmt > 0) {
          await User.findByIdAndUpdate(transaction.user, { $inc: { 'wallet.balance': refundAmt } });
          console.log(`[PayoutCallback] Refunded ${refundAmt} to userId=${transaction.user}`);
        }
      }
    }

    return res.status(200).send('OK');
  } catch (error) {
    console.error('[PayoutCallback] Error:', error.message);
    return res.status(200).send('OK');
  }
};
