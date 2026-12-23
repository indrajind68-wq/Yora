const express = require('express');
const router = express.Router();
const {
  getAllProfessionals,
  getProfessionalById,
  updateProfile,
  uploadProfileImage,
  updateServices,
  toggleAvailability,
  getDashboardStats,
  addAdditionalService,
  updateAdditionalService,
  deleteAdditionalService,
  getEarnings,
  getTransactionHistory,
  updateBankDetails
} = require('../controllers/professionalController');
const { protect, checkUserType } = require('../middleware/auth');
const { upload } = require('../utils/cloudinary');

// Public routes
router.get('/', getAllProfessionals);

// ── Protected routes (Professional only) ─────────────────────────────────────
// IMPORTANT: All named routes MUST be registered BEFORE the wildcard GET /:id
// otherwise Express treats "dashboard", "earnings", etc. as an :id param
// and getDashboardStats / getEarnings never get called.

router.put('/profile',       protect, checkUserType('professional'), updateProfile);
router.put('/bank-details',  protect, checkUserType('professional'), updateBankDetails);
router.post('/upload-image', protect, checkUserType('professional'), upload.single('image'), uploadProfileImage);
router.put('/services',      protect, checkUserType('professional'), updateServices);
router.put('/availability',  protect, checkUserType('professional'), toggleAvailability);
router.get('/dashboard/stats', protect, checkUserType('professional'), getDashboardStats);

// Additional services management
router.post('/services/additional',              protect, checkUserType('professional'), addAdditionalService);
router.put('/services/additional/:serviceId',    protect, checkUserType('professional'), updateAdditionalService);
router.delete('/services/additional/:serviceId', protect, checkUserType('professional'), deleteAdditionalService);

// Earnings management
router.get('/earnings/overview',     protect, checkUserType('professional'), getEarnings);
router.get('/earnings/transactions', protect, checkUserType('professional'), getTransactionHistory);

// Wildcard public route — MUST be LAST so it does not shadow named routes above
router.get('/:id', getProfessionalById);

module.exports = router;
