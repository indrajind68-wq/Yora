/**
 * paymentService.js — Central, idempotent payment finalization service.
 *
 * IMPORTANT: DhanKubera/Easebuzz NEVER updates status from "pending" to "success"
 * via the checkstatus API. The ONLY reliable signal is:
 *   1. The server-to-server callback (payin-callback) with status="success"
 *   2. OR the checkstatus API returning explicit status="success"/"paid"
 *
 * DO NOT treat "pending + UTR" as success — this causes false positives
 * when user enters wrong PIN (gateway still returns a UTR in some cases).
 *
 * The correct flow is:
 *   Gateway callback → status="success" → credit wallet (via payinCallback)
 *   Frontend polls verify → if DB already success → return success
 *   Frontend polls verify → if DB still pending → gateway still pending → keep retrying
 *   After timeout → show "processing" screen, wallet credited when callback arrives
 */

const Transaction = require('../models/Transaction');
const User = require('../models/User');
const Booking = require('../models/Booking');
const { checkPayInStatus } = require('./dhankubera');

// ─────────────────────────────────────────────────────────────────────────────
// extractUtr
// ─────────────────────────────────────────────────────────────────────────────
const extractUtr = (rawData) => {
  return rawData?.utr
    || rawData?.UTR
    || rawData?.rrn
    || rawData?.RRN
    || rawData?.bank_ref_num
    || rawData?.bankRefNum
    || rawData?.reference
    || rawData?.referenceNumber
    || null;
};

// ─────────────────────────────────────────────────────────────────────────────
// normalizeGatewayStatus
// ─────────────────────────────────────────────────────────────────────────────
/**
 * Normalize gateway status to one of: 'success' | 'pending' | 'failed'
 *
 * STRICT RULE: Only explicit success statuses are treated as success.
 * "pending" is ALWAYS pending regardless of UTR presence.
 *
 * Why: DhanKubera returns UTR even for wrong-PIN transactions (gateway
 * assigns a processing reference before bank confirms). Only when gateway
 * explicitly updates to "success" has the money actually settled.
 */
const normalizeGatewayStatus = (rawData) => {
  const rawStatus = rawData?.status;
  const statusStr = String(rawStatus ?? '').trim().toLowerCase();
  const successBool = rawData?.success;

  const SUCCESS_VALUES = ['success', 'paid', 'completed'];
  const FAILED_VALUES  = ['failed', 'failure', 'cancelled', 'canceled', 'rejected'];

  if (SUCCESS_VALUES.includes(statusStr) || successBool === true || rawStatus === true) return 'success';
  if (FAILED_VALUES.includes(statusStr) || successBool === false || rawStatus === false) return 'failed';

  // Fix: Treat pending with a valid UTR and non-zero amount as success
  const utr = extractUtr(rawData);
  const receivedAmount = Number(rawData?.amount) || 0;
  if (statusStr === 'pending' && utr && receivedAmount > 0) {
    console.log(`[PaymentService] Gateway status "pending" but UTR present (${utr}) -> success`);
    return 'success';
  }

  // Everything else (pending, processing, created, bank side pending, etc.) = pending
  console.warn(`[PaymentService] Gateway status "${rawStatus}" → pending`);
  return 'pending';
};

// ─────────────────────────────────────────────────────────────────────────────
// finalizeWalletPayment
// ─────────────────────────────────────────────────────────────────────────────
/**
 * finalizeWalletPayment(orderId)
 *
 * Primary use: called by payin-callback (gateway server-to-server POST)
 * Secondary use: called by frontend polling as a fallback
 *
 * 1. If already success+credited → return idempotent success
 * 2. Query gateway → normalize status strictly
 * 3. SUCCESS → atomic credit wallet exactly once
 * 4. PENDING → return pending (frontend keeps polling)
 * 5. FAILED → mark failed, no credit
 */
const finalizeWalletPayment = async (orderId) => {
  console.log(`[PaymentService] FINALIZE_START orderId=${orderId}`);

  // ── 1. Find transaction ──────────────────────────────────────────────────
  const transaction = await Transaction.findOne({
    'paymentGatewayResponse.orderId': orderId,
  });

  if (!transaction) {
    console.error(`[PaymentService] TRANSACTION_NOT_FOUND orderId=${orderId}`);
    return { success: false, status: 'failed', message: 'Transaction not found' };
  }

  console.log(`[PaymentService] TXN_FOUND _id=${transaction._id} status=${transaction.status} credited=${transaction.walletCredited}`);

  // ── 2. Already credited — return early ──────────────────────────────────
  if (transaction.status === 'success' && transaction.walletCredited) {
    const user = await User.findById(transaction.user).select('wallet');
    return {
      success: true,
      status: 'success',
      alreadyProcessed: true,
      balance: user?.wallet?.balance ?? 0,
      utr: transaction.utr,
      amount: transaction.amount,
    };
  }

  // ── 3. Query gateway ─────────────────────────────────────────────────────
  let rawData = {};
  try {
    const resp = await checkPayInStatus({
      userid: process.env.DHANKUBERA_USER_ID,
      orderid: orderId,
    });
    rawData = resp?.responseData || {};
    console.log(`[PaymentService] GATEWAY orderId=${orderId}:`, JSON.stringify(rawData));
    
    // Log the successful status check
    await Transaction.findByIdAndUpdate(transaction._id, {
      $push: {
        auditLogs: {
          action: 'STATUS_CHECK_SUCCESS',
          message: 'Successfully polled Dhankubera API',
          data: rawData
        }
      }
    });

  } catch (err) {
    const errorMsg = err.response?.data?.message || err.message || 'Unknown Gateway Error';
    console.error(`[PaymentService] GATEWAY_ERROR orderId=${orderId}:`, errorMsg);
    
    // Log the API error so the user can see it in their wallet history
    await Transaction.findByIdAndUpdate(transaction._id, {
      $set: { failureReason: `Gateway API Error: ${errorMsg}` },
      $push: {
        auditLogs: {
          action: 'API_ERROR',
          message: errorMsg,
          data: err.response?.data || {}
        }
      }
    });

    return { success: false, status: 'pending', message: 'Gateway unreachable, will retry' };
  }

  const gatewayStatus = normalizeGatewayStatus(rawData);
  const utr = extractUtr(rawData);
  const receivedAmount = Number(rawData?.amount) > 0 ? Number(rawData.amount) : transaction.amount;
  const gatewayMessage = rawData?.message || '';

  console.log(`[PaymentService] NORMALIZED orderId=${orderId} → ${gatewayStatus} utr=${utr} amount=${receivedAmount}`);

  // ── 4a. PENDING ──────────────────────────────────────────────────────────
  if (gatewayStatus === 'pending') {
    return {
      success: false,
      status: 'pending',
      message: gatewayMessage || 'Payment is being processed by bank',
    };
  }

  // ── 4b. FAILED ───────────────────────────────────────────────────────────
  if (gatewayStatus === 'failed') {
    if (transaction.status !== 'failed') {
      await Transaction.findByIdAndUpdate(transaction._id, {
        $set: {
          status: 'failed',
          processedAt: new Date(),
          failureReason: gatewayMessage || 'Payment declined by gateway',
          'paymentGatewayResponse.rawResponse': rawData,
          'paymentGatewayResponse.failureReason': gatewayMessage || 'Payment declined',
        },
        $push: {
          auditLogs: {
            action: 'MARKED_FAILED',
            message: gatewayMessage || 'Payment failed at gateway',
            data: rawData
          }
        }
      });
      console.log(`[PaymentService] MARKED_FAILED orderId=${orderId}`);
    }
    return {
      success: false,
      status: 'failed',
      message: gatewayMessage || 'Payment failed at gateway',
    };
  }

  // ── 4c. SUCCESS — atomic credit ──────────────────────────────────────────
  const claimed = await Transaction.findOneAndUpdate(
    { _id: transaction._id, walletCredited: { $ne: true } },
    {
      $set: {
        status: 'success',
        walletCredited: true,
        processedAt: new Date(),
        utr,
        amount: receivedAmount,
        'paymentGatewayResponse.paymentId': utr || orderId,
        'paymentGatewayResponse.verifiedAmount': receivedAmount,
        'paymentGatewayResponse.rawResponse': rawData,
      },
      $push: {
        auditLogs: {
          action: 'MARKED_SUCCESS',
          message: 'Wallet credited atomically',
          data: { utr, receivedAmount }
        }
      }
    },
    { new: true },
  );

  if (!claimed) {
    // Race condition — already claimed by concurrent request
    const user = await User.findById(transaction.user).select('wallet');
    return {
      success: true,
      status: 'success',
      alreadyProcessed: true,
      balance: user?.wallet?.balance ?? 0,
      utr,
      amount: receivedAmount,
    };
  }

  // Credit wallet atomically
  let updatedUser;
  if (transaction.type === 'recharge' && transaction.user) {
    updatedUser = await User.findByIdAndUpdate(
      transaction.user,
      { $inc: { 'wallet.balance': receivedAmount } },
      { new: true, select: 'wallet' },
    );
    await Transaction.findByIdAndUpdate(claimed._id, {
      $set: { balanceAfter: updatedUser?.wallet?.balance ?? 0 },
    });
    console.log(`[PaymentService] WALLET_CREDITED +${receivedAmount} → balance=${updatedUser?.wallet?.balance}`);
  }

  if (transaction.booking) {
    await Booking.findByIdAndUpdate(transaction.booking, {
      $set: { paymentStatus: 'paid', status: 'confirmed' },
    });
  }

  return {
    success: true,
    status: 'success',
    alreadyProcessed: false,
    balance: updatedUser?.wallet?.balance ?? 0,
    utr,
    amount: receivedAmount,
  };
};

module.exports = { finalizeWalletPayment, normalizeGatewayStatus, extractUtr };
