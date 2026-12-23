const User = require("../models/User");
const Transaction = require("../models/Transaction");
const { generateOrderId, initiatePayIn } = require('../utils/dhankubera');
const { finalizeWalletPayment } = require('../utils/paymentService');

exports.createOrder = async (req, res) => {
  try {
    const { amount } = req.body;

    const amountValue = Number(amount);
    if (!amountValue || amountValue < 10) {
      return res.status(400).json({ success: false, message: "Minimum recharge amount is ₹10" });
    }

    const orderid = generateOrderId('WAL');

    // ─────────────────────────────────────────────────────────────────────────
    // CRITICAL FIX: callback URL must point to the BACKEND API, NOT the frontend.
    // The gateway calls this URL server-to-server after payment is complete.
    // Using the frontend URL here means the backend never receives the callback
    // and the transaction stays "pending" forever.
    //
    // Production:  https://api.mycarepe.com/api/payments/payin-callback
    // Local dev:   http://localhost:5000/api/payments/payin-callback
    //
    // Set PAYIN_CALLBACK_URL in your .env file.
    // ─────────────────────────────────────────────────────────────────────────
    const callbackUrl = process.env.PAYIN_CALLBACK_URL || `https://mycarepe.com/api/payments/payin-callback`;

    console.log(`[WalletController] Creating order orderid=${orderid} amount=${amountValue} callbackUrl=${callbackUrl}`);

    let dhankuberaResponse;
    try {
      dhankuberaResponse = await initiatePayIn({
        amount: amountValue,
        mobile: String(req.user.phone || '').trim(),
        name: String(req.user.name || 'Customer').trim(),
        orderid,
        callbackUrl,
      });
    } catch (err) {
      console.error('[WalletController] Dhankubera PayIn error:', err.message);
      return res.status(502).json({
        success: false,
        message: 'Payment gateway error. Please try again later.'
      });
    }

    if (!dhankuberaResponse.success) {
      console.error('[WalletController] Dhankubera returned failure for orderid:', orderid, dhankuberaResponse.responseData);
      return res.status(502).json({
        success: false,
        message: 'Payment gateway error. Please try again later.'
      });
    }

    const paymentUrl = dhankuberaResponse.paymentUrl || dhankuberaResponse.shortLink;
    if (!paymentUrl) {
      console.error('[WalletController] No payment URL returned for orderid:', orderid);
      return res.status(502).json({
        success: false,
        message: 'Payment URL not received from gateway.'
      });
    }

    // Create a pending transaction record BEFORE redirecting user to payment page
    const transaction = await Transaction.create({
      user: req.user._id,
      type: "recharge",
      amount: amountValue,
      status: "pending",
      walletCredited: false,
      paymentMethod: "upi",
      description: `Wallet recharge for ${req.user.name}`,
      paymentGatewayResponse: {
        orderId: orderid,
        rawResponse: dhankuberaResponse.responseData
      },
      metadata: {
        purpose: "wallet",
        gateway: 'dhankubera',
        callbackUrl,
      }
    });

    console.log(`[WalletController] Transaction created _id=${transaction._id} orderid=${orderid}`);

    res.json({
      success: true,
      paymentSession: orderid,
      orderId: orderid,
      transactionId: transaction._id,
      paymentUrl,
      qrCode: dhankuberaResponse.qrCode || null
    });
  } catch (error) {
    console.error("Wallet order creation error:", error.response?.data || error.message);
    res.status(500).json({
      success: false,
      message: error.response?.data?.message || error.message
    });
  }
};

/**
 * verifyPayment — called by frontend polling after user returns from payment page.
 * Uses the central finalizeWalletPayment() service so wallet is credited exactly once.
 */
exports.verifyPayment = async (req, res) => {
  try {
    const { orderId } = req.body;
    if (!orderId) {
      return res.status(400).json({ success: false, message: "orderId is required" });
    }

    // Verify the transaction belongs to this user (security check)
    const transaction = await Transaction.findOne({
      user: req.user._id,
      "paymentGatewayResponse.orderId": orderId,
    });

    if (!transaction) {
      return res.status(404).json({ success: false, message: "Transaction not found for this orderId" });
    }

    // Use central service — handles all idempotency, atomic wallet credit, logging
    const result = await finalizeWalletPayment(orderId);

    if (result.status === 'success') {
      return res.json({
        success: true,
        balance: result.balance,
        utr: result.utr || null,
        amount: result.amount,
        alreadyProcessed: result.alreadyProcessed || false,
      });
    }

    if (result.status === 'PENDING_CONFIRMATION') {
      // Return HTTP 200 with pending so frontend retries
      return res.status(200).json({
        success: false,
        status: 'PENDING_CONFIRMATION',
        message: result.message || 'Payment is still processing',
      });
    }

    // failed
    return res.status(400).json({
      success: false,
      status: 'failed',
      message: result.message || 'Payment failed',
    });

  } catch (error) {
    console.error("Wallet verification error:", error.response?.data || error.message);
    res.status(500).json({
      success: false,
      message: error.response?.data?.message || error.message
    });
  }
};
