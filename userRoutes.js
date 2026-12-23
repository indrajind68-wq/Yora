const express = require('express');
const router = express.Router();
const {
  getProfile,
  updateProfile,
  uploadProfileImage,
  toggleFavorite,
  getFavorites,
  getUserById
} = require('../controllers/userController');
const { protect, checkUserType } = require('../middleware/auth');
const { upload } = require('../utils/cloudinary');

// Public route for getting user by ID (for professionals during consultations)
router.get('/:userId', protect, getUserById);

// User-specific routes
router.use(checkUserType('user'));

router.get('/profile', getProfile);
router.put('/profile', updateProfile);
router.post('/upload-image', upload.single('image'), uploadProfileImage);
router.put('/favorites/:professionalId', toggleFavorite);
router.get('/favorites', getFavorites);

module.exports = router;
