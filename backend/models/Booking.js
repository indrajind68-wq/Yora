const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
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
  serviceType: {
    type: String,
    enum: ['videoCall', 'messaging', 'phoneCall', 'additional'],
    required: true
  },
  scheduledDate: {
    type: Date,
    required: function() {
      return this.serviceType !== 'messaging';
    }
  },
  scheduledTime: {
    type: String, // HH:MM format (legacy/display)
    required: function() {
      return this.serviceType !== 'messaging';
    }
  },
  startTime: {
    type: Date,
    required: function() {
      return this.serviceType !== 'messaging';
    }
  },
  endTime: {
    type: Date,
    required: function() {
      return this.serviceType !== 'messaging';
    }
  },
  timezone: {
    type: String,
    default: 'Asia/Kolkata'
  },
  duration: {
    type: Number, // in minutes
    default: 30
  },
  amount: {
    type: Number,
    required: true
  },
  status: {
    type: String,
    enum: [
      'PENDING_CONFIRMATION', 
      'CONFIRMED', 
      'REJECTED', 
      'CANCELLED_BY_CUSTOMER', 
      'CANCELLED_BY_PROFESSIONAL', 
      'COMPLETED', 
      'NO_SHOW', 
      'IN_PROGRESS'
    ],
    default: 'PENDING_CONFIRMATION'
  },
  paymentStatus: {
    type: String,
    enum: ['pending', 'paid', 'failed', 'refunded'],
    default: 'pending'
  },
  paymentId: {
    type: String
  },
  transaction: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Transaction'
  },
  meetingRoom: {
    type: String
  },
  meetingProvider: {
    type: String,
    default: 'Jitsi'
  },
  confirmedAt: {
    type: Date
  },
  cancelledAt: {
    type: Date
  },
  completedAt: {
    type: Date
  },
  notes: {
    type: String,
    maxlength: 500
  },
  cancellationReason: {
    type: String
  },
  review: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Review'
  },
  reminder10MinutesSent: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

// Indexes for efficient queries and double-booking protection
bookingSchema.index({ user: 1, status: 1 });
bookingSchema.index({ professional: 1, status: 1 });
bookingSchema.index({ professional: 1, startTime: 1 });
bookingSchema.index({ user: 1, startTime: 1 });
bookingSchema.index({ status: 1, startTime: 1 });
bookingSchema.index({ meetingRoom: 1 });

module.exports = mongoose.model('Booking', bookingSchema);
