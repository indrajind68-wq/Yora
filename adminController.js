const Admin = require('../models/Admin');
const User = require('../models/User');
const Professional = require('../models/Professional');
const Booking = require('../models/Booking');
const Transaction = require('../models/Transaction');
const jwt = require('jsonwebtoken');

// Generate JWT Token
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: '30d'
  });
};

// @desc    Admin login
// @route   POST /api/admin/login
// @access  Public
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide email and password'
      });
    }

    const admin = await Admin.findOne({ email }).select('+password');

    if (!admin || !admin.isActive) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    const isMatch = await admin.comparePassword(password);

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    // Update last login
    admin.lastLogin = new Date();
    await admin.save();

    const token = generateToken(admin._id);

    res.status(200).json({
      success: true,
      token,
      admin: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
        permissions: admin.permissions
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Change admin password
// @route   PUT /api/admin/change-password
// @access  Private (Admin)
exports.changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Please provide current password and new password'
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 6 characters'
      });
    }

    // Get admin with password field
    const admin = await Admin.findById(req.admin._id).select('+password');

    if (!admin) {
      return res.status(404).json({
        success: false,
        message: 'Admin not found'
      });
    }

    // Verify current password
    const isMatch = await admin.comparePassword(currentPassword);

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Current password is incorrect'
      });
    }

    // Update password
    admin.password = newPassword;
    await admin.save();

    res.status(200).json({
      success: true,
      message: 'Password changed successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get dashboard statistics
// @route   GET /api/admin/dashboard/stats
// @access  Private (Admin)
exports.getDashboardStats = async (req, res) => {
  try {
    // Get counts
    const totalUsers = await User.countDocuments();
    const totalProfessionals = await Professional.countDocuments();
    const totalBookings = await Booking.countDocuments();
    const activeBookings = await Booking.countDocuments({ 
      status: { $in: ['PENDING_CONFIRMATION', 'CONFIRMED', 'IN_PROGRESS'] } 
    });

    // Get revenue stats
    const revenueStats = await Transaction.aggregate([
      {
        $match: {
          type: 'booking',
          status: 'success'
        }
      },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: '$amount' },
          count: { $sum: 1 }
        }
      }
    ]);

    // Monthly revenue (last 12 months)
    const twelveMonthsAgo = new Date();
    twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 12);

    const monthlyRevenue = await Transaction.aggregate([
      {
        $match: {
          type: 'booking',
          status: 'success',
          createdAt: { $gte: twelveMonthsAgo }
        }
      },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' }
          },
          revenue: { $sum: '$amount' },
          count: { $sum: 1 }
        }
      },
      {
        $sort: { '_id.year': 1, '_id.month': 1 }
      }
    ]);

    // Recent bookings
    const recentBookings = await Booking.find()
      .populate('user', 'name email')
      .populate('professional', 'name specialization')
      .sort({ createdAt: -1 })
      .limit(10);

    // Top professionals by earnings
    const topProfessionals = await Professional.find()
      .sort({ 'earnings.total': -1 })
      .limit(5)
      .select('name specialization earnings rating');

    // Get today's stats
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    
    const todayBookings = await Booking.countDocuments({
      createdAt: { $gte: startOfDay }
    });

    const todayRevenue = await Transaction.aggregate([
      {
        $match: {
          type: 'booking',
          status: 'success',
          createdAt: { $gte: startOfDay }
        }
      },
      {
        $group: {
          _id: null,
          total: { $sum: '$amount' }
        }
      }
    ]);

    res.status(200).json({
      success: true,
      stats: {
        users: {
          total: totalUsers,
          today: await User.countDocuments({ createdAt: { $gte: startOfDay } })
        },
        professionals: {
          total: totalProfessionals,
          active: await Professional.countDocuments({ isActive: true })
        },
        bookings: {
          total: totalBookings,
          active: activeBookings,
          today: todayBookings
        },
        revenue: {
          total: revenueStats[0]?.totalRevenue || 0,
          today: todayRevenue[0]?.total || 0,
          bookingCount: revenueStats[0]?.count || 0
        }
      },
      monthlyRevenue: monthlyRevenue.map(item => ({
        month: `${item._id.year}-${String(item._id.month).padStart(2, '0')}`,
        revenue: item.revenue,
        bookings: item.count
      })),
      recentBookings,
      topProfessionals
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get all users with filters
// @route   GET /api/admin/users
// @access  Private (Admin)
exports.getAllUsers = async (req, res) => {
  try {
    const { search, page = 1, limit = 20, sortBy = 'createdAt' } = req.query;

    let query = {};

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } }
      ];
    }

    const skip = (page - 1) * limit;

    const users = await User.find(query)
      .sort({ [sortBy]: -1 })
      .limit(parseInt(limit))
      .skip(skip)
      .select('-password');

    const total = await User.countDocuments(query);

    res.status(200).json({
      success: true,
      users,
      pagination: {
        total,
        page: parseInt(page),
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get all professionals with filters
// @route   GET /api/admin/professionals
// @access  Private (Admin)
exports.getAllProfessionalsAdmin = async (req, res) => {
  try {
    const { search, profession, isActive, page = 1, limit = 20 } = req.query;

    let query = {};

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { specialization: { $regex: search, $options: 'i' } }
      ];
    }

    if (profession && profession !== 'all') {
      query.profession = profession;
    }

    if (isActive !== undefined) {
      query.isActive = isActive === 'true';
    }

    const skip = (page - 1) * limit;

    const professionals = await Professional.find(query)
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip(skip)
      .select('-password');

    const total = await Professional.countDocuments(query);

    res.status(200).json({
      success: true,
      professionals,
      pagination: {
        total,
        page: parseInt(page),
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Create new professional
// @route   POST /api/admin/professionals
// @access  Private (Admin)
exports.createProfessional = async (req, res) => {
  try {
    const professional = await Professional.create({
      ...req.body,
      isVerified: true, // Auto-verify for admin-created professionals
      isActive: true,
      isAvailable: true,
      wallet: { balance: 0, currency: 'INR' }
    });

    res.status(201).json({
      success: true,
      message: 'Professional created successfully',
      professional
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Update professional status
// @route   PUT /api/admin/professionals/:id/status
// @access  Private (Admin)
exports.updateProfessionalStatus = async (req, res) => {
  try {
    const { isActive, isVerified } = req.body;
    const professional = await Professional.findById(req.params.id);

    if (!professional) {
      return res.status(404).json({
        success: false,
        message: 'Professional not found'
      });
    }

    if (isActive !== undefined) professional.isActive = isActive;
    if (isVerified !== undefined) professional.isVerified = isVerified;

    await professional.save();

    res.status(200).json({
      success: true,
      message: 'Professional status updated',
      professional
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get all bookings
// @route   GET /api/admin/bookings
// @access  Private (Admin)
exports.getAllBookings = async (req, res) => {
  try {
    const { status, paymentStatus, startDate, endDate, page = 1, limit = 20 } = req.query;

    let query = {};

    if (status && status !== 'all') {
      query.status = status;
    }

    if (paymentStatus && paymentStatus !== 'all') {
      query.paymentStatus = paymentStatus;
    }

    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        query.createdAt.$lte = end;
      }
    }

    const skip = (page - 1) * limit;

    const bookings = await Booking.find(query)
      .populate('user', 'name email phone')
      .populate('professional', 'name specialization')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip(skip);

    const total = await Booking.countDocuments(query);

    res.status(200).json({
      success: true,
      bookings,
      pagination: {
        total,
        page: parseInt(page),
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get all transactions
// @route   GET /api/admin/transactions
// @access  Private (Admin)
exports.getAllTransactions = async (req, res) => {
  try {
    const { type, status, startDate, endDate, page = 1, limit = 20 } = req.query;

    let query = {};

    if (type && type !== 'all') {
      query.type = type;
    }

    if (status && status !== 'all') {
      query.status = status;
    }

    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        query.createdAt.$lte = end;
      }
    }

    const skip = (page - 1) * limit;

    const transactions = await Transaction.find(query)
      .populate('user', 'name email')
      .populate('professional', 'name specialization')
      .populate('booking', 'serviceType')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip(skip);

    const total = await Transaction.countDocuments(query);

    // Get transaction totals
    const totals = await Transaction.aggregate([
      { $match: query },
      {
        $group: {
          _id: '$status',
          totalAmount: { $sum: '$amount' },
          count: { $sum: 1 }
        }
      }
    ]);

    res.status(200).json({
      success: true,
      transactions,
      pagination: {
        total,
        page: parseInt(page),
        pages: Math.ceil(total / limit)
      },
      totals: totals.reduce((acc, item) => {
        acc[item._id] = { amount: item.totalAmount, count: item.count };
        return acc;
      }, {})
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get earnings overview
// @route   GET /api/admin/earnings
// @access  Private (Admin)
exports.getEarningsOverview = async (req, res) => {
  try {
    // Total platform earnings (all successful booking transactions)
    const totalEarnings = await Transaction.aggregate([
      {
        $match: {
          type: 'booking',
          status: 'success'
        }
      },
      {
        $group: {
          _id: null,
          total: { $sum: '$amount' },
          count: { $sum: 1 }
        }
      }
    ]);

    // Professional earnings breakdown
    const professionalEarnings = await Professional.aggregate([
      {
        $group: {
          _id: null,
          totalEarnings: { $sum: '$earnings.total' },
          totalPending: { $sum: '$earnings.pending' }
        }
      }
    ]);

    // Earnings by service type
    const earningsByService = await Booking.aggregate([
      {
        $match: {
          status: 'COMPLETED',
          paymentStatus: 'paid'
        }
      },
      {
        $group: {
          _id: '$serviceType',
          total: { $sum: '$amount' },
          count: { $sum: 1 }
        }
      }
    ]);

    // Monthly earnings trend
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const monthlyEarnings = await Transaction.aggregate([
      {
        $match: {
          type: 'booking',
          status: 'success',
          createdAt: { $gte: sixMonthsAgo }
        }
      },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' }
          },
          earnings: { $sum: '$amount' },
          bookings: { $sum: 1 }
        }
      },
      {
        $sort: { '_id.year': 1, '_id.month': 1 }
      }
    ]);

    res.status(200).json({
      success: true,
      earnings: {
        platform: {
          total: totalEarnings[0]?.total || 0,
          bookings: totalEarnings[0]?.count || 0
        },
        professionals: {
          total: professionalEarnings[0]?.totalEarnings || 0,
          pending: professionalEarnings[0]?.totalPending || 0
        }
      },
      earningsByService: earningsByService.map(item => ({
        service: item._id,
        total: item.total,
        count: item.count
      })),
      monthlyEarnings: monthlyEarnings.map(item => ({
        month: `${item._id.year}-${String(item._id.month).padStart(2, '0')}`,
        earnings: item.earnings,
        bookings: item.bookings
      }))
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Delete user
// @route   DELETE /api/admin/users/:id
// @access  Private (Admin)
exports.deleteUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    await user.deleteOne();

    res.status(200).json({
      success: true,
      message: 'User deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Delete professional
// @route   DELETE /api/admin/professionals/:id
// @access  Private (Admin)
exports.deleteProfessional = async (req, res) => {
  try {
    const professional = await Professional.findById(req.params.id);

    if (!professional) {
      return res.status(404).json({
        success: false,
        message: 'Professional not found'
      });
    }

    await professional.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Professional deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};
