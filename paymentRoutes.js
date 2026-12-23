const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const {
  initiatePayIn,
  payinCallback,
  verifyPayInStatus,
  initiatePayout,
  payoutCallback,
  getPaymentStatus,
} = require('../controllers/paymentUnifiedController');
const {
  createPaymentOrder,
  verifyPayment,
  getTransactions,
} = require('../controllers/paymentController');

// ─── Public callbacks (called by DhanKubera gateway — NO auth required) ───────
router.post('/payin-callback', payinCallback);
router.get('/payin-callback', payinCallback);   // Gateway may redirect via GET
router.post('/payout-callback', payoutCallback);

// ─── Protected routes (require JWT) ──────────────────────────────────────────
router.post('/initiate', protect, initiatePayIn);
router.post('/verify-status', protect, verifyPayInStatus);
router.post('/payout', protect, initiatePayout);
router.post('/create-order', protect, createPaymentOrder);
router.post('/verify', protect, verifyPayment);
router.get('/transactions', protect, getTransactions);

// Fast DB-only status check (no gateway call) — used by frontend polling
router.get('/status/:orderId', protect, getPaymentStatus);

module.exports = router;
