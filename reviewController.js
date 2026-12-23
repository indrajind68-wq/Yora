const Review = require('../models/Review');
const Professional = require('../models/Professional');
const Booking = require('../models/Booking');
const User = require('../models/User');

// @desc    Create review
// @route   POST /api/reviews
// @access  Private (User)
exports.createReview = async (req, res) => {
  try {
    const { bookingId, rating, comment } = req.body;

    // Check if booking exists and belongs to user
    const booking = await Booking.findById(bookingId);

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    if (booking.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized'
      });
    }

    if (booking.status !== 'COMPLETED') {
      return res.status(400).json({
        success: false,
        message: 'Can only review completed bookings'
      });
    }

    // Check if review already exists
    const existingReview = await Review.findOne({ booking: bookingId });
    if (existingReview) {
      return res.status(400).json({
        success: false,
        message: 'Review already exists for this booking'
      });
    }

    // Create review
    const review = await Review.create({
      user: req.user._id,
      professional: booking.professional,
      booking: bookingId,
      rating,
      comment
    });

    // Update booking
    booking.review = review._id;
    await booking.save();

    // Update professional's reviews array
    const professional = await Professional.findById(booking.professional);
    professional.reviews.push(review._id);

    // Recalculate rating
    const allReviews = await Review.find({ professional: booking.professional });
    const totalRating = allReviews.reduce((sum, r) => sum + r.rating, 0);
    professional.rating.average = totalRating / allReviews.length;
    professional.rating.count = allReviews.length;

    await professional.save();

    // Update user's reviews
    await User.findByIdAndUpdate(req.user._id, {
      $push: { reviews: review._id }
    });

    res.status(201).json({
      success: true,
      message: 'Review created successfully',
      review
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get reviews for professional
// @route   GET /api/reviews/professional/:professionalId
// @access  Public
exports.getProfessionalReviews = async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const skip = (page - 1) * limit;

    const reviews = await Review.find({ 
      professional: req.params.professionalId 
    })
    .populate('user', 'name profileImage')
    .populate('booking', 'serviceType createdAt')
    .sort({ createdAt: -1 })
    .limit(parseInt(limit))
    .skip(skip);

    const total = await Review.countDocuments({ 
      professional: req.params.professionalId 
    });

    res.status(200).json({
      success: true,
      count: reviews.length,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / limit),
      reviews
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Respond to review
// @route   PUT /api/reviews/:id/respond
// @access  Private (Professional)
exports.respondToReview = async (req, res) => {
  try {
    const { comment } = req.body;

    const review = await Review.findById(req.params.id);

    if (!review) {
      return res.status(404).json({
        success: false,
        message: 'Review not found'
      });
    }

    if (review.professional.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized'
      });
    }

    review.response = {
      comment,
      respondedAt: new Date()
    };

    await review.save();

    res.status(200).json({
      success: true,
      message: 'Response added successfully',
      review
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};
