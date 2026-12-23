const express = require('express');
const router = express.Router();
const {
  login,
  changePassword,
  getDashboardStats,
  getAllUsers,
  getAllProfessionalsAdmin,
  createProfessional,
  updateProfessionalStatus,
  getAllBookings,
  getAllTransactions,
  getEarningsOverview,
  deleteUser,
  deleteProfessional
} = require('../controllers/adminController');
const { protectAdmin } = require('../middleware/auth');

// Public routes
router.post('/login', login);

// Protected admin routes
router.put('/change-password', protectAdmin, changePassword);
router.get('/dashboard/stats', protectAdmin, getDashboardStats);
router.get('/users', protectAdmin, getAllUsers);
router.delete('/users/:id', protectAdmin, deleteUser);
router.get('/professionals', protectAdmin, getAllProfessionalsAdmin);
router.post('/professionals', protectAdmin, createProfessional);
router.put('/professionals/:id/status', protectAdmin, updateProfessionalStatus);
router.delete('/professionals/:id', protectAdmin, deleteProfessional);
router.get('/bookings', protectAdmin, getAllBookings);
router.get('/transactions', protectAdmin, getAllTransactions);
router.get('/earnings', protectAdmin, getEarningsOverview);

module.exports = router;
