const Professional = require('../models/Professional');
const Review = require('../models/Review');
const Booking = require('../models/Booking');
const Transaction = require('../models/Transaction');
const { uploadToCloudinary, deleteFromCloudinary, FALLBACK_IMAGE } = require('../utils/cloudinary');

// @desc    Get all professionals
// @route   GET /api/professionals
// @access  Public
exports.getAllProfessionals = async (req, res) => {
  try {
    const { profession, search, minRating, sortBy, page = 1, limit = 12 } = req.query;

    // Build query
    let query = { isActive: true, isVerified: true };

    if (profession && profession !== 'all') {
      query.profession = profession;
    }

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { specialization: { $regex: search, $options: 'i' } },
        { bio: { $regex: search, $options: 'i' } }
      ];
    }

    if (minRating) {
      query['rating.average'] = { $gte: parseFloat(minRating) };
    }

    // Sorting
    let sort = {};
    switch (sortBy) {
      case 'rating':
        sort = { 'rating.average': -1 };
        break;
      case 'experience':
        sort = { experience: -1 };
        break;
      case 'price_low':
        sort = { 'services.videoCall.pricePerMinute': 1 };
        break;
      case 'price_high':
        sort = { 'services.videoCall.pricePerMinute': -1 };
        break;
      default:
        sort = { createdAt: -1 };
    }

    // Pagination
    const skip = (page - 1) * limit;

    const professionals = await Professional.find(query)
      .sort(sort)
      .limit(parseInt(limit))
      .skip(skip)
      .select('-password');

    const total = await Professional.countDocuments(query);

    res.status(200).json({
      success: true,
      count: professionals.length,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / limit),
      professionals
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get professional by ID
// @route   GET /api/professionals/:id
// @access  Public
exports.getProfessionalById = async (req, res) => {
  try {
    const professional = await Professional.findById(req.params.id)
      .populate({
        path: 'reviews',
        populate: { path: 'user', select: 'name profileImage' }
      })
      .select('-password');

    if (!professional) {
      return res.status(404).json({
        success: false,
        message: 'Professional not found'
      });
    }

    res.status(200).json({
      success: true,
      professional
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Update professional profile
// @route   PUT /api/professionals/profile
// @access  Private (Professional)
exports.updateProfile = async (req, res) => {
  try {
    const {
      name,
      phone,
      bio,
      specialization,
      experience,
      qualifications,
      certifications,
      languages,
      availability,
      bankDetails
    } = req.body;

    const professional = await Professional.findById(req.user._id);

    if (!professional) {
      return res.status(404).json({
        success: false,
        message: 'Professional not found'
      });
    }

    // Update fields
    if (name) professional.name = name;
    if (phone) professional.phone = phone;
    if (bio) professional.bio = bio;
    if (specialization) professional.specialization = specialization;
    if (experience) professional.experience = experience;
    if (qualifications) professional.qualifications = qualifications;
    if (certifications) professional.certifications = certifications;
    if (languages) professional.languages = languages;
    if (availability) professional.availability = availability;
    if (bankDetails) professional.bankDetails = bankDetails;

    await professional.save();

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      professional
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Upload profile image
// @route   POST /api/professionals/upload-image
// @access  Private (Professional)
exports.uploadProfileImage = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Please upload an image'
      });
    }

    const professional = await Professional.findById(req.user._id);
    
    if (!professional) {
      return res.status(404).json({
        success: false,
        message: 'Professional not found'
      });
    }
    
    // Delete old image if exists and not fallback
    if (professional.profileImage && professional.profileImage !== FALLBACK_IMAGE) {
      await deleteFromCloudinary(professional.profileImage);
    }

    let imageUrl;
    try {
      // Upload new image to Cloudinary
      imageUrl = await uploadToCloudinary(req.file.buffer, 'professionals');
    } catch (uploadError) {
      console.error('Image upload failed, using fallback:', uploadError);
      imageUrl = FALLBACK_IMAGE;
    }

    professional.profileImage = imageUrl;
    await professional.save();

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

// @desc    Update service pricing
// @route   PUT /api/professionals/services
// @access  Private (Professional)
exports.updateServices = async (req, res) => {
  try {
    const { videoCall, messaging, phoneCall } = req.body;

    const professional = await Professional.findById(req.user._id);

    if (!professional) {
      return res.status(404).json({
        success: false,
        message: 'Professional not found'
      });
    }

    if (videoCall) {
      if (videoCall.enabled !== undefined) professional.services.videoCall.enabled = videoCall.enabled;
      if (videoCall.pricePerMinute !== undefined) professional.services.videoCall.pricePerMinute = videoCall.pricePerMinute;
      if (videoCall.duration !== undefined) professional.services.videoCall.duration = videoCall.duration;
    }

    if (messaging) {
      if (messaging.enabled !== undefined) professional.services.messaging.enabled = messaging.enabled;
      if (messaging.pricePerMonth !== undefined) professional.services.messaging.pricePerMonth = messaging.pricePerMonth;
    }

    if (phoneCall) {
      if (phoneCall.enabled !== undefined) professional.services.phoneCall.enabled = phoneCall.enabled;
      if (phoneCall.pricePerMinute !== undefined) professional.services.phoneCall.pricePerMinute = phoneCall.pricePerMinute;
    }

    professional.markModified('services');
    await professional.save();

    res.status(200).json({
      success: true,
      message: 'Services updated successfully',
      services: professional.services
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Toggle availability status
// @route   PUT /api/professionals/availability
// @access  Private (Professional)
exports.toggleAvailability = async (req, res) => {
  try {
    const professional = await Professional.findById(req.user._id);

    if (!professional) {
      return res.status(404).json({
        success: false,
        message: 'Professional not found'
      });
    }

    professional.isAvailable = !professional.isAvailable;
    await professional.save();

    res.status(200).json({
      success: true,
      message: `Availability set to ${professional.isAvailable ? 'available' : 'unavailable'}`,
      isAvailable: professional.isAvailable
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get professional dashboard stats
// @route   GET /api/professionals/dashboard
// @access  Private (Professional)
exports.getDashboardStats = async (req, res) => {
  try {
    const professional = await Professional.findById(req.user._id)
      .populate({
        path: 'bookings',
        populate: { path: 'user', select: 'name profileImage' }
      });

    if (!professional) {
      return res.status(404).json({
        success: false,
        message: 'Professional not found'
      });
    }

    const Booking = require('../models/Booking');

    // Get booking statistics
    const totalBookings = await Booking.countDocuments({ professional: req.user._id });
    const completedBookings = await Booking.countDocuments({ 
      professional: req.user._id, 
      status: 'COMPLETED' 
    });
    const upcomingBookings = await Booking.countDocuments({ 
      professional: req.user._id, 
      status: 'CONFIRMED',
      scheduledDate: { $gte: new Date() }
    });
    const todayBookings = await Booking.find({
      professional: req.user._id,
      status: 'CONFIRMED',
      scheduledDate: {
        $gte: new Date().setHours(0, 0, 0, 0),
        $lt: new Date().setHours(23, 59, 59, 999)
      }
    }).populate('user', 'name profileImage');

    res.status(200).json({
      success: true,
      stats: {
        totalBookings,
        completedBookings,
        upcomingBookings,
        todayBookings,
        earnings: professional.earnings,
        rating: professional.rating,
        totalReviews: professional.reviews.length
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Add additional service
// @route   POST /api/professionals/services/additional
// @access  Private (Professional)
exports.addAdditionalService = async (req, res) => {
  try {
    const { serviceName, description, price, duration } = req.body;

    if (!serviceName || !price) {
      return res.status(400).json({
        success: false,
        message: 'Service name and price are required'
      });
    }

    const professional = await Professional.findById(req.user._id);

    if (!professional) {
      return res.status(404).json({
        success: false,
        message: 'Professional not found'
      });
    }

    professional.additionalServices.push({
      serviceName,
      description,
      price,
      duration: duration || 30,
      enabled: true
    });

    await professional.save();

    res.status(201).json({
      success: true,
      message: 'Additional service added successfully',
      service: professional.additionalServices[professional.additionalServices.length - 1]
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Update additional service
// @route   PUT /api/professionals/services/additional/:serviceId
// @access  Private (Professional)
exports.updateAdditionalService = async (req, res) => {
  try {
    const { serviceName, description, price, duration, enabled } = req.body;

    const professional = await Professional.findById(req.user._id);

    if (!professional) {
      return res.status(404).json({
        success: false,
        message: 'Professional not found'
      });
    }

    const service = professional.additionalServices.id(req.params.serviceId);

    if (!service) {
      return res.status(404).json({
        success: false,
        message: 'Service not found'
      });
    }

    if (serviceName) service.serviceName = serviceName;
    if (description !== undefined) service.description = description;
    if (price) service.price = price;
    if (duration) service.duration = duration;
    if (enabled !== undefined) service.enabled = enabled;

    await professional.save();

    res.status(200).json({
      success: true,
      message: 'Service updated successfully',
      service
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Delete additional service
// @route   DELETE /api/professionals/services/additional/:serviceId
// @access  Private (Professional)
exports.deleteAdditionalService = async (req, res) => {
  try {
    const professional = await Professional.findById(req.user._id);

    if (!professional) {
      return res.status(404).json({
        success: false,
        message: 'Professional not found'
      });
    }

    professional.additionalServices.pull(req.params.serviceId);
    await professional.save();

    res.status(200).json({
      success: true,
      message: 'Service deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get earnings overview
// @route   GET /api/professionals/earnings
// @access  Private (Professional)
exports.getEarnings = async (req, res) => {
  try {
    const professionalId = req.user._id;

    // Get professional with earnings data
    const professional = await Professional.findById(professionalId).select('earnings');

    if (!professional) {
      return res.status(404).json({
        success: false,
        message: 'Professional not found'
      });
    }

    // Get completed bookings for earnings breakdown
    const completedBookings = await Booking.find({
      professional: professionalId,
      status: 'COMPLETED',
      paymentStatus: 'paid'
    }).sort({ completedAt: -1 });

    // Calculate earnings by service type
    const earningsByService = completedBookings.reduce((acc, booking) => {
      const serviceType = booking.serviceType;
      if (!acc[serviceType]) {
        acc[serviceType] = { count: 0, amount: 0 };
      }
      acc[serviceType].count += 1;
      acc[serviceType].amount += booking.amount;
      return acc;
    }, {});

    // Get monthly earnings for the last 6 months
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const monthlyEarnings = await Booking.aggregate([
      {
        $match: {
          professional: professionalId,
          status: 'COMPLETED',
          paymentStatus: 'paid',
          completedAt: { $gte: sixMonthsAgo }
        }
      },
      {
        $group: {
          _id: {
            year: { $year: '$completedAt' },
            month: { $month: '$completedAt' }
          },
          totalEarnings: { $sum: '$amount' },
          bookingsCount: { $sum: 1 }
        }
      },
      {
        $sort: { '_id.year': 1, '_id.month': 1 }
      }
    ]);

    res.status(200).json({
      success: true,
      earnings: {
        total: professional.earnings.total || 0,
        pending: professional.earnings.pending || 0,
        available: professional.earnings.total || 0
      },
      earningsByService,
      monthlyEarnings: monthlyEarnings.map(item => ({
        month: `${item._id.year}-${String(item._id.month).padStart(2, '0')}`,
        earnings: item.totalEarnings,
        bookings: item.bookingsCount
      })),
      completedBookingsCount: completedBookings.length
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get transaction history
// @route   GET /api/professionals/earnings/transactions
// @access  Private (Professional)
exports.getTransactionHistory = async (req, res) => {
  try {
    const { type, status, startDate, endDate, page = 1, limit = 20 } = req.query;
    const professionalId = req.user._id;

    // Build query
    let query = { professional: professionalId };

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

    // Pagination
    const skip = (page - 1) * limit;

    const transactions = await Transaction.find(query)
      .populate('booking', 'serviceType scheduledDate scheduledTime')
      .populate('user', 'name email')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip(skip);

    const total = await Transaction.countDocuments(query);

    // Calculate totals by type
    const totals = await Transaction.aggregate([
      { $match: { professional: professionalId } },
      {
        $group: {
          _id: '$type',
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
        pages: Math.ceil(total / limit),
        limit: parseInt(limit)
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

// @desc    Update bank details (for payout)
// @route   PUT /api/professionals/bank-details
// @access  Private (Professional)
exports.updateBankDetails = async (req, res) => {
  try {
    const { accountNumber, ifscCode, accountHolderName, bankName } = req.body;

    if (!accountNumber || !ifscCode || !accountHolderName || !bankName) {
      return res.status(400).json({
        success: false,
        message: 'All bank detail fields are required'
      });
    }

    // Basic IFSC validation (11 chars, first 4 alpha, 5th is 0, last 6 alphanumeric)
    if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifscCode.toUpperCase())) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid IFSC code (e.g. SBIN0001234)'
      });
    }

    const professional = await Professional.findById(req.user._id);

    if (!professional) {
      return res.status(404).json({
        success: false,
        message: 'Professional not found'
      });
    }

    professional.bankDetails = {
      accountNumber: accountNumber.trim(),
      ifscCode: ifscCode.trim().toUpperCase(),
      accountHolderName: accountHolderName.trim(),
      bankName: bankName.trim()
    };

    await professional.save();

    res.status(200).json({
      success: true,
      message: 'Bank details updated successfully',
      bankDetails: professional.bankDetails
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};
