const crypto = require('crypto');
const User = require('../models/User');
const Professional = require('../models/Professional');
const OtpVerification = require('../models/OtpVerification');
const { sendTokenResponse } = require('../utils/auth');
const { sendOtpToEmail, verifyOtpCodeByEmail } = require('../utils/otpService');
const { sendEmail, getPasswordResetEmailTemplate } = require('../utils/sendEmail');

// @desc    Send OTP for phone verification
// @route   POST /api/auth/send-otp
// @access  Public
exports.sendOtp = async (req, res) => {
  try {
    const { email, role = 'user' } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Email address is required'
      });
    }

    const normalizedRole = role === 'professional' ? 'professional' : 'user';
    const result = await sendOtpToEmail({ email, role: normalizedRole });

    res.status(200).json(result);
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Verify OTP for phone verification
// @route   POST /api/auth/verify-otp
// @access  Public
exports.verifyOtp = async (req, res) => {
  try {
    const { email, role = 'user', otp } = req.body;

    if (!email || !otp) {
      return res.status(400).json({
        success: false,
        message: 'Email address and OTP are required'
      });
    }

    const normalizedRole = role === 'professional' ? 'professional' : 'user';
    const result = await verifyOtpCodeByEmail({ email, role: normalizedRole, otp });

    res.status(200).json(result);
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Register user
// @route   POST /api/auth/register/user
// @access  Public
exports.registerUser = async (req, res) => {
  try {
    const { name, email, phone, password } = req.body;

    if (!name || !email || !phone || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide name, email, phone, and password'
      });
    }

    const existingUser = await User.findOne({ $or: [{ email }, { phone }] });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'Email or phone already registered'
      });
    }

    const otpRecord = await OtpVerification.findOne({
      email: email.toLowerCase().trim(),
      role: 'user',
      verified: true,
      expiresAt: { $gt: new Date() },
    }).sort({ createdAt: -1 });

    if (!otpRecord) {
      return res.status(400).json({
        success: false,
        message: 'Please verify your email address before registering'
      });
    }

    const user = await User.create({
      name,
      email,
      phone,
      password,
      role: 'user',
      wallet: { balance: 0, currency: 'INR' }
    });

    await OtpVerification.deleteMany({ email: email.toLowerCase().trim(), role: 'user' });

    sendTokenResponse(user, 201, res, 'User registered successfully');
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Register professional
// @route   POST  
// @access  Public
exports.registerProfessional = async (req, res) => {
  try {
    const { name, email, phone, password, profession, specialization, experience, bio } = req.body;

    if (!name || !email || !phone || !password || !profession || !specialization || !experience) {
      return res.status(400).json({
        success: false,
        message: 'Please provide all required professional details'
      });
    }

    const existingProfessional = await Professional.findOne({ $or: [{ email }, { phone }] });
    if (existingProfessional) {
      return res.status(400).json({
        success: false,
        message: 'Email or phone already registered'
      });
    }

    const otpRecord = await OtpVerification.findOne({
      email: email.toLowerCase().trim(),
      role: 'professional',
      verified: true,
      expiresAt: { $gt: new Date() },
    }).sort({ createdAt: -1 });

    if (!otpRecord) {
      return res.status(400).json({
        success: false,
        message: 'Please verify your email address before registering'
      });
    }

    const professional = await Professional.create({
      name,
      email,
      phone,
      password,
      profession,
      specialization,
      experience,
      bio,
      role: 'professional',
      isVerified: false,
      isActive: true,
      isAvailable: true,
      wallet: { balance: 0, currency: 'INR' }
    });

    await OtpVerification.deleteMany({ email: email.toLowerCase().trim(), role: 'professional' });

    sendTokenResponse(professional, 201, res, 'Professional registered successfully. Your profile is ready!');
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Login user or professional
// @route   POST /api/auth/login
// @access  Public
exports.login = async (req, res) => {
  try {
    const { email, password, role } = req.body;

    // Validate input
    if (!email || !password || !role) {
      return res.status(400).json({
        success: false,
        message: 'Please provide email, password, and role'
      });
    }

    // Find user based on role
    let user;
    if (role === 'professional') {
      user = await Professional.findOne({ email }).select('+password');
    } else if (role === 'user') {
      user = await User.findOne({ email }).select('+password');
    } else {
      return res.status(400).json({
        success: false,
        message: `Role '${role}' is not supported for login on this platform.`,
      });
    }

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    // Check password
    const isPasswordCorrect = await user.comparePassword(password);
    if (!isPasswordCorrect) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    // Check if account is active
    if (!user.isActive) {
      return res.status(401).json({
        success: false,
        message: 'Account is deactivated. Please contact support.'
      });
    }

    sendTokenResponse(user, 200, res, 'Logged in successfully');
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get current logged in user
// @route   GET /api/auth/me
// @access  Private
exports.getMe = async (req, res) => {
  try {
    let user;
    if (req.user.role === 'professional') {
      user = await Professional.findById(req.user._id)
        .populate('bookings')
        .populate('reviews');
    } else {
      user = await User.findById(req.user._id)
        .populate('bookings')
        .populate('reviews');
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

// @desc    Logout user
// @route   POST /api/auth/logout
// @access  Private
exports.logout = async (req, res) => {
  res.cookie('token', 'none', {
    expires: new Date(Date.now() + 10 * 1000),
    httpOnly: true
  });

  res.status(200).json({
    success: true,
    message: 'Logged out successfully'
  });
};

// @desc    Update password
// @route   PUT /api/auth/updatepassword
// @access  Private
exports.updatePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    let user;
    if (req.user.role === 'professional') {
      user = await Professional.findById(req.user._id).select('+password');
    } else {
      user = await User.findById(req.user._id).select('+password');
    }

    // Check current password
    const isPasswordCorrect = await user.comparePassword(currentPassword);
    if (!isPasswordCorrect) {
      return res.status(401).json({
        success: false,
        message: 'Current password is incorrect'
      });
    }

    user.password = newPassword;
    await user.save();

    sendTokenResponse(user, 200, res, 'Password updated successfully');
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Forgot password
// @route   POST /api/auth/forgot-password
// @access  Public
exports.forgotPassword = async (req, res) => {
  try {
    const { email, role } = req.body;

    if (!email || !role) {
      return res.status(400).json({ success: false, message: 'Please provide an email and role' });
    }

    let user;
    if (role === 'professional') {
      user = await Professional.findOne({ email });
    } else {
      user = await User.findOne({ email });
    }

    if (!user) {
      return res.status(404).json({ success: false, message: 'There is no user with that email' });
    }

    // Get reset token
    const resetToken = crypto.randomBytes(20).toString('hex');

    // Hash token and set to resetPasswordToken field
    user.resetPasswordToken = crypto.createHash('sha256').update(resetToken).digest('hex');

    // Set expire (10 minutes)
    user.resetPasswordExpire = Date.now() + 10 * 60 * 1000;

    await user.save({ validateBeforeSave: false });

    // Create reset url
    // Use the backend public URL or fallback to frontend URL for redirection
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    const resetUrl = `${frontendUrl}/reset-password/${resetToken}?role=${role}`;

    try {
      await sendEmail({
        email: user.email,
        subject: 'MyCarepe - Password Reset Request',
        html: getPasswordResetEmailTemplate(resetUrl, user.name),
      });

      res.status(200).json({ success: true, message: 'Email sent' });
    } catch (err) {
      user.resetPasswordToken = undefined;
      user.resetPasswordExpire = undefined;
      await user.save({ validateBeforeSave: false });

      console.error('Email send error:', err);
      return res.status(500).json({ success: false, message: 'Email could not be sent' });
    }
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Reset password
// @route   PUT /api/auth/reset-password/:resetToken
// @access  Public
exports.resetPassword = async (req, res) => {
  try {
    const { password, role } = req.body;

    if (!password || !role) {
      return res.status(400).json({ success: false, message: 'Please provide a password and role' });
    }

    // Get hashed token
    const resetPasswordToken = crypto.createHash('sha256').update(req.params.resetToken).digest('hex');

    let user;
    if (role === 'professional') {
      user = await Professional.findOne({
        resetPasswordToken,
        resetPasswordExpire: { $gt: Date.now() },
      });
    } else {
      user = await User.findOne({
        resetPasswordToken,
        resetPasswordExpire: { $gt: Date.now() },
      });
    }

    if (!user) {
      return res.status(400).json({ success: false, message: 'Invalid or expired token' });
    }

    // Set new password
    user.password = password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    await user.save();

    sendTokenResponse(user, 200, res, 'Password reset successful');
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
