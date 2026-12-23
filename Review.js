const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  professional: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Professional',
    required: true
  },
  booking: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Booking',
    required: true
  },
  rating: {
    type: Number,
    required: true,
    min: 1,
    max: 5
  },
  comment: {
    type: String,
    maxlength: 500
  },
  response: {
    comment: String,
    respondedAt: Date
  },
  isVerified: {
    type: Boolean,
    default: true // Verified if linked to actual booking
  },
  helpfulCount: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

// Prevent multiple reviews for same booking
reviewSchema.index({ booking: 1 }, { unique: true });
reviewSchema.index({ professional: 1, createdAt: -1 });

module.exports = mongoose.model('Review', reviewSchema);
