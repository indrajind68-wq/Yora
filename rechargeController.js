const Recharge = require('../models/Recharge');
const Transaction = require('../models/Transaction');
const User = require('../models/User');
const { generateOrderId, getCallbackUrl, initiatePayIn, checkPayInStatus } = require('../utils/dhankubera');

const generateClubApiUrid = () => {
  // ClubAPI urid must be unique and max length <= 20.
  // Use numeric-only 20 digits: YYMMDDHHmmss + 8 random digits.
  const now = new Date();
  const pad = (value, length) => value.toString().padStart(length, '0');

  const yy = pad(now.getFullYear() % 100, 2);
  const MM = pad(now.getMonth() + 1, 2);
  const dd = pad(now.getDate(), 2);
  const HH = pad(now.getHours(), 2);
  const mm = pad(now.getMinutes(), 2);
  const ss = pad(now.getSeconds(), 2);

  const datePart = `${yy}${MM}${dd}${HH}${mm}${ss}`; // 12 digits
  const randomPart = pad(Math.floor(Math.random() * 1e8), 8); // 8 digits
  return `${datePart}${randomPart}`; // 20 digits
};

// Operator code mapping
const OPERATOR_CODES = {
  'AT': 'Airtel',
  'BT': 'BSNL',
  'JIO': 'Jio',
  'VI': 'Vi'
};

// @desc    Fetch operator details from mobile number
// @route   POST /api/recharge/operator/fetch
// @access  Private
exports.fetchOperator = async (req, res) => {
  try {
    const { mobile } = req.body;

    if (!mobile || mobile.length !== 10) {
      return res.status(400).json({
        success: false,
        message: 'Valid 10-digit mobile number is required'
      });
    }

    // Simple operator detection based on mobile number prefix
    const operatorMap = {
      '6': { operator: 'Airtel', operator_code: 'AT', circle: 'Delhi', circle_code: 'DL' },
      '7': { operator: 'Jio', operator_code: 'JIO', circle: 'Mumbai', circle_code: 'MH' },
      '8': { operator: 'Vi', operator_code: 'VI', circle: 'Karnataka', circle_code: 'KA' },
      '9': { operator: 'BSNL', operator_code: 'BT', circle: 'Punjab', circle_code: 'PB' }
    };

    const firstDigit = mobile.charAt(0);
    const detected = operatorMap[firstDigit] || operatorMap['7']; // Default to Jio

    res.status(200).json({
      success: true,
      operator: detected.operator,
      circle: detected.circle,
      operator_code: detected.operator_code,
      circle_code: detected.circle_code
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get recharge operators
// @route   GET /api/recharge/operators
// @access  Private
exports.getOperators = async (req, res) => {
  try {
    const operators = {
      prepaid: [
        { name: 'Airtel', code: 'AT', logo: 'airtel-logo.png' },
        { name: 'Jio', code: 'JIO', logo: 'jio-logo.png' },
        { name: 'Vi', code: 'VI', logo: 'vi-logo.png' },
        { name: 'BSNL', code: 'BT', logo: 'bsnl-logo.png' }
      ],
      postpaid: [
        { name: 'Airtel', code: 'AT', logo: 'airtel-logo.png' },
        { name: 'Jio', code: 'JIO', logo: 'jio-logo.png' },
        { name: 'Vi', code: 'VI', logo: 'vi-logo.png' },
        { name: 'BSNL', code: 'BT', logo: 'bsnl-logo.png' }
      ],
      dth: [
        { name: 'Tata Play', code: 'TATAPLAY', logo: 'tataplay-logo.png' },
        { name: 'Airtel Digital TV', code: 'AIRTELDTH', logo: 'airtel-logo.png' },
        { name: 'Dish TV', code: 'DISHTV', logo: 'dishtv-logo.png' },
        { name: 'Sun Direct', code: 'SUNDIRECT', logo: 'sundirect-logo.png' }
      ]
    };

    res.status(200).json({
      success: true,
      operators
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get recharge plans
// @route   POST /api/recharge/plans
// @access  Private
exports.getRechargePlans = async (req, res) => {
  try {
    const { operator_code, circle_code } = req.body;

    if (!operator_code || !circle_code) {
      return res.status(400).json({
        success: false,
        message: 'Operator code and circle code are required'
      });
    }

    // Dummy recharge plans data
    const plans = [
      { amount: 199, data: '1.5GB/Day', validity: '28 Days', description: 'Unlimited Calls' },
      { amount: 299, data: '2GB/Day', validity: '28 Days', description: 'Unlimited Calls + 100 SMS/Day' },
      { amount: 479, data: '1.5GB/Day', validity: '56 Days', description: 'Unlimited Calls' },
      { amount: 666, data: '1.5GB/Day', validity: '84 Days', description: 'Unlimited Calls + Disney+ Hotstar' },
      { amount: 719, data: '2GB/Day', validity: '84 Days', description: 'Unlimited Calls + OTT Benefits' },
      { amount: 149, data: '1GB/Day', validity: '24 Days', description: 'Unlimited Calls' },
      { amount: 359, data: '2.5GB/Day', validity: '28 Days', description: 'Unlimited Calls + Netflix' },
      { amount: 839, data: '2GB/Day', validity: '90 Days', description: 'Unlimited Calls + All OTT' }
    ];

    res.status(200).json({
      success: true,
      plans
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Create payment order for recharge
// @route   POST /api/recharge/create-payment
// @access  Private
exports.createRechargePayment = async (req, res) => {
  try {
    const { customer_mobile, operator_code, circle_code, amount, type, plan_details } = req.body;

    // Validate input
    if (!customer_mobile || !operator_code || !circle_code || !amount || !type) {
      return res.status(400).json({
        success: false,
        message: 'All fields are required'
      });
    }

    // Validate DhanKuber credentials
    if (!process.env.DHANKUBERA_USER_ID || !process.env.DHANKUBERA_TOKEN) {
      return res.status(500).json({
        success: false,
        message: 'Payment gateway not configured. Please contact support.'
      });
    }

    // Create recharge record
    const recharge = await Recharge.create({
      user: req.user._id,
      mobileNumber: customer_mobile,
      operator: operator_code,
      circle: circle_code,
      amount: Number(amount),
      type,
      planDetails: plan_details,
      status: 'payment_pending'
    });

    const orderId = generateOrderId(`RCH${recharge._id.toString().slice(-6).toUpperCase()}`);

    // Use environment variable for webhook URL, not request-derived URL
    const callbackUrl = `${process.env.BACKEND_PUBLIC_URL || getCallbackUrl(req, '')}/api/payments/webhook?rechargeId=${recharge._id}`;

    const paymentResponse = await initiatePayIn({
      amount: Number(amount),
      mobile: req.user.phone || customer_mobile,
      name: req.user.name,
      orderid: orderId,
      callbackUrl,
    });

    // Create transaction record
    const transaction = await Transaction.create({
      user: req.user._id,
      type: 'recharge',
      amount: Number(amount),
      status: 'PENDING_CONFIRMATION',
      paymentMethod: 'dhankuber',
      recharge: recharge._id,
      description: `${type} recharge for ${customer_mobile}`,
      paymentGatewayResponse: {
        orderId: orderId,
        rawResponse: paymentResponse.responseData
      }
    });

    recharge.transaction = transaction._id;
    recharge.paymentId = orderId;
    await recharge.save();

    res.status(200).json({
      success: true,
      message: 'Payment order created',
      paymentUrl: paymentResponse.paymentUrl,
      shortLink: paymentResponse.shortLink,
      qrCode: paymentResponse.qrCode,
      orderId: orderId,
      rechargeId: recharge._id
    });
  } catch (error) {
    console.error('Recharge payment creation error:', error.response?.data || error.message);
    res.status(500).json({
      success: false,
      message: error.response?.data?.message || 'Payment order creation failed'
    });
  }
};

// @desc    Get recharge history
// @route   GET /api/recharge/history
// @access  Private
exports.getRechargeHistory = async (req, res) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;

    let query = { user: req.user._id };
    if (status) {
      query.status = status;
    }

    const skip = (page - 1) * limit;

    const recharges = await Recharge.find(query)
      .populate('transaction')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip(skip);

    const total = await Recharge.countDocuments(query);

    res.status(200).json({
      success: true,
      count: recharges.length,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / limit),
      recharges
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get recharge status by ID
// @route   GET /api/recharge/:id/status
// @access  Private
exports.getRechargeStatus = async (req, res) => {
  try {
    const recharge = await Recharge.findById(req.params.id)
      .populate('transaction');

    if (!recharge) {
      return res.status(404).json({
        success: false,
        message: 'Recharge not found'
      });
    }

    if (recharge.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized'
      });
    }

    res.status(200).json({
      success: true,
      recharge
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get recharge status for polling (lightweight)
// @route   GET /api/recharge/status/:rechargeId
// @access  Private
exports.getRechargeStatusForPolling = async (req, res) => {
  try {
    const { rechargeId } = req.params;

    if (!rechargeId || !/^[0-9a-fA-F]{24}$/.test(rechargeId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid rechargeId'
      });
    }

    const recharge = await Recharge.findById(rechargeId).select(
      '_id user mobileNumber operator amount status rechargeStatus failureReason updatedAt'
    );

    if (!recharge) {
      return res.status(404).json({
        success: false,
        message: 'Recharge not found'
      });
    }

    if (recharge.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized'
      });
    }

    const derivedStatus = (() => {
      if (recharge.rechargeStatus) return recharge.rechargeStatus;

      if (recharge.status === 'success') return 'SUCCESS';

      if (['failed', 'payment_failed', 'payment_success_recharge_failed', 'refunded'].includes(recharge.status)) {
        return 'FAILED';
      }

      return 'PENDING';
    })();

    const message = (() => {
      if (derivedStatus === 'SUCCESS') return 'Recharge successful';
      if (derivedStatus === 'FAILED') return recharge.failureReason || 'Recharge failed';
      return 'Recharge is processing';
    })();

    const mobile = (() => {
      const value = (recharge.mobileNumber || '').toString();
      if (value.length === 10) return `${value.slice(0, 3)}xxxxxxx`;
      return value;
    })();

    return res.status(200).json({
      success: true,
      rechargeId: recharge._id,
      status: derivedStatus,
      message,
      operator: recharge.operator,
      amount: recharge.amount,
      mobile,
      updatedAt: recharge.updatedAt
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Webhook handler for recharges - Called by DhanKuber after payment
// @route   POST /api/recharge/payment-webhook
// @access  Public
exports.rechargePaymentWebhook = async (req, res) => {
  // This is now handled by the unified payment webhook in paymentController.
  // This function is kept to avoid breaking imports but should not be called.
  console.warn('DEPRECATED: rechargePaymentWebhook should not be called directly.');
  res.status(200).json({ success: true, message: 'Webhook processed by unified handler.' });
};

// @desc    Callback handler - Called by ClubAPI with final recharge status
// @route   GET /api/recharge/callback
// @access  Public
exports.rechargeCallbackHandler = async (req, res) => {
  try {
    console.log('\n🔵 ===== CLUBAPI CALLBACK RECEIVED =====');
    const { 
      refId, 
      txnId, 
      status, 
      operatorId, 
      operatorCode, 
      number, 
      amount, 
      balance 
    } = req.query;

    console.log('📥 Callback Data:', { 
      refId, 
      txnId, 
      status, 
      operatorCode,
      number,
      amount,
      balance
    });

    // Find recharge by ref_id (stored in apiResponse)
    const recharge = await Recharge.findOne({
      'apiResponse.ref_id': refId
    });

    if (!recharge) {
      console.error('❌ Recharge not found for ref_id:', refId);
      // Return 200 to acknowledge callback even if not found
      return res.status(200).json({ success: false, message: 'Recharge not found' });
    }

    console.log('✓ Recharge found:', recharge._id);
    recharge.apiResponse = recharge.apiResponse || {};

    const normalizedStatus = (status || '').toString().trim().toUpperCase();

    // Store callback snapshot (additive; keeps prior initiation rawResponse)
    recharge.clubapiStatus = normalizedStatus || recharge.clubapiStatus;
    recharge.clubapiOrderId = recharge.clubapiOrderId || refId;
    recharge.clubapiTransId = (txnId || recharge.clubapiTransId || '').toString();
    recharge.clubapiRawResponse = {
      ...(typeof recharge.clubapiRawResponse === 'object' && recharge.clubapiRawResponse ? recharge.clubapiRawResponse : {}),
      callback: {
        refId,
        txnId,
        status,
        operatorId,
        operatorCode,
        number,
        amount,
        balance
      }
    };

    // Update status based on ClubAPI response
    if (['SUCCESS', 'SUCCESSFUL'].includes(normalizedStatus)) {
      recharge.status = 'success';
      recharge.rechargeStatus = 'SUCCESS';
      recharge.apiResponse.final_status = 'Success';
      recharge.apiResponse.txn_id = txnId;
      recharge.apiResponse.opt_id = operatorId;
      recharge.apiResponse.balance = balance;
      recharge.apiResponse.apiTransactionId = txnId;
      recharge.apiResponse.operatorRef = operatorId;
      
      console.log('✅ Recharge marked as SUCCESS');
    } 
    else if (['FAILED', 'FAILURE'].includes(normalizedStatus)) {
      recharge.status = 'failed';
      recharge.rechargeStatus = 'FAILED';
      recharge.failureReason = 'Recharge failed at operator';
      recharge.apiResponse.final_status = 'Failure';
      recharge.apiResponse.txn_id = txnId;
      recharge.apiResponse.opt_id = operatorId;
      recharge.apiResponse.apiTransactionId = txnId;
      recharge.apiResponse.operatorRef = operatorId;
      
      console.error('❌ Recharge marked as FAILED');
    } 
    else if (status === 'Refunded' || status === 'refunded') {
      recharge.status = 'refunded';
      recharge.rechargeStatus = 'FAILED';
      recharge.apiResponse.final_status = 'Refunded';
      recharge.apiResponse.txn_id = txnId;
      recharge.apiResponse.opt_id = operatorId;
      recharge.apiResponse.apiTransactionId = txnId;
      recharge.apiResponse.operatorRef = operatorId;
      
      console.warn('⚠️ Recharge marked as REFUNDED');
    }
    else if (['PENDING', 'PROCESSING'].includes(normalizedStatus)) {
      recharge.status = 'processing';
      recharge.rechargeStatus = 'PENDING';
      recharge.apiResponse.final_status = 'Pending';
      
      console.log('⏳ Recharge still PENDING');
    }

    // Update transaction status
    if (recharge.transaction) {
      const transaction = await Transaction.findById(recharge.transaction);
      if (transaction) {
        if (recharge.status === 'success') {
          transaction.status = 'success';
        } else if (recharge.status === 'failed' || recharge.status === 'refunded') {
          transaction.status = 'failed';
        }
        await transaction.save();
        console.log('✓ Transaction updated:', transaction._id);
      }
    }

    await recharge.save();
    console.log('✓ Recharge saved with final status:', recharge.status);
    console.log('🎉 ===== CALLBACK PROCESSING COMPLETED =====\n');

    // Return 200 OK to acknowledge callback
    res.status(200).json({ 
      success: true, 
      message: 'Callback processed',
      rechargeId: recharge._id,
      status: recharge.status
    });
  } 
  catch (error) {
    console.error('\n🔴 ===== CALLBACK ERROR =====');
    console.error('❌ Error:', error.message);
    console.error('❌ Stack:', error.stack);
    console.error('=============================\n');
    // Still return 200 so ClubAPI doesn't retry
    res.status(200).json({ success: false, message: error.message });
  }
};

// @desc    Manual verification endpoint
// @route   POST /api/recharge/verify-payment
// @access  Private
exports.verifyRechargePayment = async (req, res) => {
  try {
    console.log('\n🔵 ===== RECHARGE VERIFICATION STARTED =====');
    const { rechargeId } = req.body;
    const userId = req.user.id;

    if (!rechargeId) {
      return res.status(400).json({ success: false, message: 'rechargeId is required' });
    }

    const recharge = await Recharge.findById(rechargeId);
    if (!recharge) {
      return res.status(404).json({ success: false, message: 'Recharge not found' });
    }

    if (recharge.user.toString() !== userId) {
      return res.status(403).json({ success: false, message: 'Unauthorized' });
    }

    const normalize = (value) => (value || '').toString().trim().toLowerCase();

    const updateTransactionStatus = async (status) => {
      if (!recharge.transaction) return;
      const transaction = await Transaction.findById(recharge.transaction);
      if (!transaction) return;
      transaction.status = status;
      await transaction.save();
    };

    // 1) Verify payment with Cashfree if payment is not yet confirmed
    if (['PENDING_CONFIRMATION', 'payment_pending'].includes(recharge.status)) {
      if (!recharge.paymentId) {
        return res.status(400).json({
          success: false,
          message: 'Payment orderId not found for this recharge'
        });
      }

      const statusResponse = await checkPayInStatus({
        userid: process.env.DHANKUBERA_USER_ID,
        orderid: recharge.paymentId,
      });
      const orderStatus = normalize(statusResponse?.responseData?.status);
      if (orderStatus === 'success' || orderStatus === 'paid') {
        // Payment confirmed; initiate recharge if not already initiated
        if (!recharge.apiResponse?.ref_id) {
          const clubApi = require('../utils/clubApiUtils');
          const refId = generateClubApiUrid();

          // Concurrency-safe idempotency: claim this recharge initiation once.
          const claimed = await Recharge.findOneAndUpdate(
            {
              _id: recharge._id,
              user: recharge.user,
              $or: [
                { apiResponse: { $exists: false } },
                { 'apiResponse.ref_id': { $exists: false } },
                { 'apiResponse.ref_id': null }
              ]
            },
            { $set: { 'apiResponse.ref_id': refId } },
            { new: true }
          );

          if (!claimed) {
            const latest = await Recharge.findById(recharge._id);
            return res.status(200).json({ success: true, recharge: latest });
          }

          const clubApiResult = await clubApi.performRecharge({
            mobileNumber: claimed.mobileNumber,
            operator: claimed.operator,
            amount: claimed.amount,
            circle: claimed.circle,
            refId
          });

          claimed.apiResponse = {
            ...(claimed.apiResponse || {}),
            ref_id: refId,
            initial_status: clubApiResult.clubapiStatus || clubApiResult.status,
            txn_id: clubApiResult.txn_id,
            opt_id: clubApiResult.opt_id,
            balance: clubApiResult.balance,
            apiTransactionId: clubApiResult.txn_id,
            operatorRef: clubApiResult.opt_id,
            res_code: clubApiResult.clubapiResCode || clubApiResult.errorCode,
            res_text: clubApiResult.clubapiResText || clubApiResult.message,
            rawResponse: clubApiResult.rawResponse
          };

          claimed.clubapiStatus = clubApiResult.clubapiStatus || clubApiResult.status;
          claimed.clubapiOrderId = clubApiResult.clubapiOrderId || refId;
          claimed.clubapiTransId = clubApiResult.clubapiTransId ?? clubApiResult.txn_id ?? '';
          claimed.clubapiResCode = clubApiResult.clubapiResCode || clubApiResult.errorCode || '';
          claimed.clubapiResText = clubApiResult.clubapiResText || clubApiResult.message || '';
          claimed.clubapiRawResponse = clubApiResult.rawResponse;

          const mappedRechargeStatus =
            clubApiResult.rechargeStatus ||
            (clubApiResult.success ? 'PENDING' : 'FAILED');

          claimed.rechargeStatus = mappedRechargeStatus;

          if (mappedRechargeStatus === 'SUCCESS') {
            claimed.status = 'success';
            await updateTransactionStatus('success');
          } else if (mappedRechargeStatus === 'PENDING') {
            claimed.status = 'processing';
            await updateTransactionStatus('success');
          } else {
            claimed.status = 'payment_success_recharge_failed';
            claimed.failureReason = clubApiResult.message || 'Recharge failed at provider';
            await updateTransactionStatus('failed');
          }

          await claimed.save();
        }
      } else if (orderStatus === 'failed' || orderStatus === 'failure') {
        recharge.status = 'payment_failed';
        recharge.failureReason = 'Payment was not completed';
        await updateTransactionStatus('failed');
        await recharge.save();
      }
    }

    // 2) If recharge is processing, try to refresh final status from ClubAPI (best-effort)
    if (recharge.status === 'processing' && recharge.apiResponse?.ref_id) {
      const clubApi = require('../utils/clubApiUtils');
      const refId = recharge.apiResponse.ref_id;
      const rechargeDate = new Date(recharge.createdAt).toISOString().split('T')[0];

      const statusResult = await clubApi.checkRechargeStatus(refId, rechargeDate);
      const clubStatus = normalize(statusResult.status);

      recharge.apiResponse = {
        ...(recharge.apiResponse || {}),
        final_status: statusResult.status,
        txn_id: statusResult.txn_id || recharge.apiResponse?.txn_id,
        opt_id: statusResult.opt_id || recharge.apiResponse?.opt_id,
        balance: statusResult.balance || recharge.apiResponse?.balance,
        apiTransactionId: statusResult.txn_id || recharge.apiResponse?.apiTransactionId,
        operatorRef: statusResult.opt_id || recharge.apiResponse?.operatorRef,
        rawResponse: statusResult.rawResponse || recharge.apiResponse?.rawResponse
      };

      // Persist latest ClubAPI status snapshot for polling
      recharge.clubapiStatus = statusResult.status || recharge.clubapiStatus;
      recharge.clubapiTransId = (statusResult.txn_id || recharge.clubapiTransId || '').toString();
      recharge.clubapiRawResponse = statusResult.rawResponse || recharge.clubapiRawResponse;
      if (statusResult.rechargeStatus) {
        recharge.rechargeStatus = statusResult.rechargeStatus;
      }

      if (statusResult.rechargeStatus === 'SUCCESS' || clubStatus === 'success') {
        recharge.status = 'success';
        recharge.rechargeStatus = 'SUCCESS';
        await updateTransactionStatus('success');
        await recharge.save();
      } else if (statusResult.rechargeStatus === 'PENDING' || clubStatus === 'PENDING_CONFIRMATION' || clubStatus === 'processing') {
        recharge.status = 'processing';
        recharge.rechargeStatus = 'PENDING';
        await recharge.save();
      } else if (statusResult.rechargeStatus === 'FAILED' || clubStatus === 'failure' || clubStatus === 'failed') {
        recharge.status = 'failed';
        recharge.rechargeStatus = 'FAILED';
        recharge.failureReason = recharge.failureReason || 'Recharge failed at operator';
        await updateTransactionStatus('failed');
        await recharge.save();
      } else if (clubStatus === 'refunded') {
        recharge.status = 'refunded';
        recharge.rechargeStatus = 'FAILED';
        await updateTransactionStatus('failed');
        await recharge.save();
      }
    }

    res.status(200).json({ success: true, recharge });
  } 
  catch (error) {
    console.error('Verification Error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Process a successful recharge after payment confirmed (called internally by paymentController webhook)
// @access  Internal
exports.processSuccessfulRecharge = async (rechargeId) => {
  try {
    const recharge = await Recharge.findById(rechargeId);
    if (!recharge) return;

    // Only process if not already handled
    if (recharge.status === 'success' || recharge.status === 'payment_success_recharge_failed') return;

    const clubApi = require('../utils/clubApiUtils');
    const refId = generateClubApiUrid();

    // Concurrency-safe: only one call initiates the recharge
    const claimed = await Recharge.findOneAndUpdate(
      {
        _id: recharge._id,
        $or: [
          { apiResponse: { $exists: false } },
          { 'apiResponse.ref_id': { $exists: false } },
          { 'apiResponse.ref_id': null },
        ],
      },
      { $set: { 'apiResponse.ref_id': refId } },
      { new: true }
    );

    if (!claimed) return; // Already being processed

    const clubApiResult = await clubApi.performRecharge({
      mobileNumber: claimed.mobileNumber,
      operator: claimed.operator,
      amount: claimed.amount,
      circle: claimed.circle,
      refId,
    });

    claimed.clubapiStatus = clubApiResult.clubapiStatus || clubApiResult.status;
    claimed.clubapiOrderId = clubApiResult.clubapiOrderId || refId;
    claimed.clubapiTransId = (clubApiResult.clubapiTransId ?? clubApiResult.txn_id ?? '').toString();
    claimed.clubapiRawResponse = clubApiResult.rawResponse;

    const mappedStatus = clubApiResult.rechargeStatus || (clubApiResult.success ? 'PENDING' : 'FAILED');
    claimed.rechargeStatus = mappedStatus;

    if (mappedStatus === 'SUCCESS') {
      claimed.status = 'success';
    } else if (mappedStatus === 'PENDING') {
      claimed.status = 'processing';
    } else {
      claimed.status = 'payment_success_recharge_failed';
      claimed.failureReason = clubApiResult.message || 'Recharge failed at provider';
    }

    await claimed.save();
  } catch (error) {
    console.error('processSuccessfulRecharge error:', error.message);
  }
};

// @desc    Mark a recharge as failed (called internally by paymentController webhook on payment failure)
// @access  Internal
exports.processFailedRecharge = async (rechargeId, reason) => {
  try {
    await Recharge.findByIdAndUpdate(rechargeId, {
      status: 'payment_failed',
      rechargeStatus: 'FAILED',
      failureReason: reason || 'Payment failed',
    });
  } catch (error) {
    console.error('processFailedRecharge error:', error.message);
  }
};
