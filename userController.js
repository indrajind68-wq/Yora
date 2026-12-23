const User = require('../models/User');
const { uploadToCloudinary, deleteFromCloudinary, FALLBACK_IMAGE } = require('../utils/cloudinary');

// @desc    Get user profile
// @route   GET /api/users/profile
// @access  Private (User)
exports.getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .populate('bookings')
      .populate('reviews')
      .select('-password');

    res.status(200).json({
      success: true,
      user
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Update user profile
// @route   PUT /api/users/profile
// @access  Private (User)
exports.updateProfile = async (req, res) => {
  try {
    const { name, phone } = req.body;

    const user = await User.findById(req.user._id);

    if (name) user.name = name;
    if (phone) user.phone = phone;

    await user.save();

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      user
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Upload profile image
// @route   POST /api/users/upload-image
// @access  Private (User)
exports.uploadProfileImage = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Please upload an image'
      });
    }

    const user = await User.findById(req.user._id);
    
    // Delete old image if exists and not fallback
    if (user.profileImage && user.profileImage !== FALLBACK_IMAGE) {
      await deleteFromCloudinary(user.profileImage);
    }

    let imageUrl;
    try {
      // Upload new image to Cloudinary
      imageUrl = await uploadToCloudinary(req.file.buffer, 'users');
    } catch (uploadError) {
      console.error('Image upload failed, using fallback:', uploadError);
      imageUrl = FALLBACK_IMAGE;
    }

    user.profileImage = imageUrl;
    await user.save();

    res.status(200).json({
      success: true,
      message: 'Profile image uploaded successfully',
      imageUrl
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
      imageUrl: FALLBACK_IMAGE
    });
  }
};

// @desc    Add/Remove favorite professional
// @route   PUT /api/users/favorites/:professionalId
// @access  Private (User)
exports.toggleFavorite = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    const professionalId = req.params.professionalId;

    const index = user.favoriteProviders.indexOf(professionalId);

    if (index > -1) {
      user.favoriteProviders.splice(index, 1);
      await user.save();
      
      res.status(200).json({
        success: true,
        message: 'Removed from favorites',
        isFavorite: false
      });
    } else {
      user.favoriteProviders.push(professionalId);
      await user.save();
      
      res.status(200).json({
        success: true,
        message: 'Added to favorites',
        isFavorite: true
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get favorite professionals
// @route   GET /api/users/favorites
// @access  Private (User)
exports.getFavorites = async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .populate({
        path: 'favoriteProviders',
        select: 'name profileImage profession specialization rating services'
      });

    res.status(200).json({
      success: true,
      favorites: user.favoriteProviders
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get user by ID (for professionals during consultations)
// @route   GET /api/users/:userId
// @access  Private (authenticated users only)
exports.getUserById = async (req, res) => {
  try {
    const mongoose = require('mongoose');
    const userId = req.params.userId;

    // Validate ObjectId
    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid user ID'
      });
    }

    const user = await User.findById(userId)
      .select('name email profileImage phone');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.status(200).json({
      success: true,
      user
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

