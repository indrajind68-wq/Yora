const express = require('express');
const router = express.Router();
const {
  createReview,
  getProfessionalReviews,
  respondToReview
} = require('../controllers/reviewController');
const { protect, checkUserType } = require('../middleware/auth');

// Public routes
router.get('/professional/:professionalId', getProfessionalReviews);

// Protected routes
router.post('/', protect, checkUserType('user'), createReview);
router.put('/:id/respond', protect, checkUserType('professional'), respondToReview);

module.exports = router;
