const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Professional = require('../models/Professional');
const Admin = require('../models/Admin');

// Protect routes - verify JWT token
exports.protect = async (req, res, next) => {
  let token;

  // Check for token in headers
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  } else if (req.cookies && req.cookies.token) {
    token = req.cookies.token;
  }

  // Check if token exists
  if (!token) {
    console.error('🔴 [AUTH] No token provided');
    return res.status(401).json({
      success: false,
      message: 'Not authorized to access this route'
    });
  }

  try {
    console.log('🔵 [AUTH] Token provided, verifying...');
    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    console.log('✓ [AUTH] Token verified. Role:', decoded.role, 'ID:', decoded.id);

    // Find user based on role
    let user;
    if (decoded.role === 'professional') {
      user = await Professional.findById(decoded.id).select('-password');
    } else if (decoded.role === 'user') {
      user = await User.findById(decoded.id).select('-password');
    }

    if (!user) {
      console.error('🔴 [AUTH] User not found in database:', decoded.id);
      return res.status(401).json({
        success: false,
        message: 'User not found'
      });
    }

    console.log('✓ [AUTH] User found. Active:', user.isActive, 'Role:', user.role);

    if (!user.isActive) {
      console.error('🔴 [AUTH] Account deactivated');
      return res.status(401).json({
        success: false,
        message: 'Account is deactivated'
      });
    }

    req.user = user;
    next();
  } catch (error) {
    console.error('🔴 [AUTH] Error:', error.message);
    return res.status(401).json({
      success: false,
      message: 'Not authorized to access this route'
    });
  }
};

// Authorize specific roles
exports.authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Role ${req.user.role} is not authorized to access this route`
      });
    }
    next();
  };
};

// Check if user or professional
exports.checkUserType = (userType) => {
  return (req, res, next) => {
    console.log('🔵 [AUTH] Checking user type. Expected:', userType, 'Actual:', req.user?.role);
    if (req.user.role !== userType) {
      console.error('🔴 [AUTH] Role mismatch! Expected:', userType, 'Got:', req.user.role);
      return res.status(403).json({
        success: false,
        message: `This route is only accessible to ${userType}s`
      });
    }
    console.log('✓ [AUTH] User type check passed');
    next();
  };
};

// Protect admin routes
exports.protectAdmin = async (req, res, next) => {
  let token;

  // Check for token in headers
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  } else if (req.cookies && req.cookies.token) {
    token = req.cookies.token;
  }

  // Check if token exists
  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Not authorized to access this route'
    });
  }

  try {
    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Find admin
    const admin = await Admin.findById(decoded.id).select('-password');

    if (!admin) {
      return res.status(401).json({
        success: false,
        message: 'Admin not found'
      });
    }

    if (!admin.isActive) {
      return res.status(401).json({
        success: false,
        message: 'Account is deactivated'
      });
    }

    req.admin = admin;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Not authorized to access this route'
    });
  }
};
