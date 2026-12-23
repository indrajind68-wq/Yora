const express = require('express');
const router = express.Router();
const {
  createBooking,
  createBookingWithWallet,
  getMyBookings,
  getProfessionalBookings,
  getBookingById,
  updateBookingStatus,
  cancelBooking,
  startSession,
  endSession,
  handlePaymentWebhook,
  verifyPayment,
  getProfessionalStats,
  getBookingReceipt,
  getProfessionalEarningsHistory,
} = require('../controllers/bookingController');
const { getAvailableSlots } = require('../controllers/availabilityController');
const { protect, checkUserType } = require('../middleware/auth');

// Public routes
router.post('/webhook/payment', handlePaymentWebhook);
router.get('/professional/:id/slots', getAvailableSlots);

// ── User routes ────────────────────────────────────────────────────────────
// Legacy gateway booking
router.post('/',        protect, checkUserType('user'), createBooking);
router.post('/create',  protect, checkUserType('user'), createBooking);

// NEW: Wallet-based instant booking
router.post('/create-wallet', protect, checkUserType('user'), createBookingWithWallet);

// My bookings list + payment verify
router.get('/my',                  protect, checkUserType('user'), getMyBookings);
router.post('/:id/verify-payment', protect, verifyPayment);

// ── Professional routes ────────────────────────────────────────────────────
router.get('/professional/stats',           protect, checkUserType('professional'), getProfessionalStats);
router.get('/professional/earnings-history', protect, checkUserType('professional'), getProfessionalEarningsHistory);
router.get('/professional',                 protect, checkUserType('professional'), getProfessionalBookings);
router.put('/:id/status',  protect, checkUserType('professional'), updateBookingStatus);
router.post('/:id/start',  protect, checkUserType('professional'), startSession);
router.post('/:id/end',    protect, checkUserType('professional'), endSession);

// ── Common routes (MUST be after all named routes) ─────────────────────────
router.get('/:id/receipt', protect, getBookingReceipt);
router.get('/:id',         protect, getBookingById);
router.put('/:id/cancel',  protect, cancelBooking);

module.exports = router;
