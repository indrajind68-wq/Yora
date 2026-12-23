const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const professionalSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Please provide a name'],
    trim: true
  },
  email: {
    type: String,
    required: [true, 'Please provide an email'],
    unique: true,
    lowercase: true,
    match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email']
  },
  phone: {
    type: String,
    required: [true, 'Please provide a phone number'],
    match: [/^[0-9]{10}$/, 'Please provide a valid 10-digit phone number']
  },
  password: {
    type: String,
    required: [true, 'Please provide a password'],
    minlength: 6,
    select: false
  },
  role: {
    type: String,
    default: 'professional'
  },
  profileImage: {
    type: String,
    default: 'https://res.cloudinary.com/dsa4zu6en/image/upload/v1765163288/no-image_qkynm8.jpg'
  },
  profession: {
    type: String,
    required: [true, 'Please specify your profession'],
    enum: ['doctor', 'lawyer', 'ca', 'financial_planner', 'freelancer', 'other']
  },
  specialization: {
    type: String,
    required: [true, 'Please provide your specialization']
  },
  experience: {
    type: Number,
    required: [true, 'Please provide years of experience'],
    min: 0
  },
  bio: {
    type: String,
    maxlength: 500
  },
  qualifications: [{
    degree: String,
    institution: String,
    year: Number
  }],
  certifications: [{
    name: String,
    issuedBy: String,
    year: Number,
    certificateUrl: String
  }],
  languages: [String],
  rating: {
    average: {
      type: Number,
      default: 0,
      min: 0,
      max: 5
    },
    count: {
      type: Number,
      default: 0
    }
  },
  services: {
    videoCall: {
      enabled: {
        type: Boolean,
        default: false
      },
      pricePerMinute: {
        type: Number,
        default: 10 // Default rate per minute
      },
      duration: {
        type: Number,
        default: 30 // minutes
      }
    },
    messaging: {
      enabled: {
        type: Boolean,
        default: false
      },
      pricePerMonth: {
        type: Number,
        default: 0
      }
    },
    phoneCall: {
      enabled: {
        type: Boolean,
        default: false
      },
      pricePerMinute: {
        type: Number,
        default: 0
      }
    }
  },
  additionalServices: [{
    serviceName: {
      type: String,
      required: true
    },
    description: {
      type: String,
      maxlength: 200
    },
    price: {
      type: Number,
      required: true,
      min: 0
    },
    duration: {
      type: Number, // in minutes
      default: 30
    },
    enabled: {
      type: Boolean,
      default: true
    }
  }],
  availability: {
    days: [{
      type: String,
      enum: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']
    }],
    timeSlots: [{
      start: String, // HH:MM format
      end: String
    }],
    workingHours: {
      monday: { start: { type: String, default: '09:00' }, end: { type: String, default: '17:00' }, isWorking: { type: Boolean, default: true } },
      tuesday: { start: { type: String, default: '09:00' }, end: { type: String, default: '17:00' }, isWorking: { type: Boolean, default: true } },
      wednesday: { start: { type: String, default: '09:00' }, end: { type: String, default: '17:00' }, isWorking: { type: Boolean, default: true } },
      thursday: { start: { type: String, default: '09:00' }, end: { type: String, default: '17:00' }, isWorking: { type: Boolean, default: true } },
      friday: { start: { type: String, default: '09:00' }, end: { type: String, default: '17:00' }, isWorking: { type: Boolean, default: true } },
      saturday: { start: { type: String, default: '09:00' }, end: { type: String, default: '13:00' }, isWorking: { type: Boolean, default: false } },
      sunday: { start: { type: String, default: '09:00' }, end: { type: String, default: '13:00' }, isWorking: { type: Boolean, default: false } }
    },
    breaks: [{
      day: { type: String, enum: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday', 'all'] },
      start: String,
      end: String
    }],
    timezone: {
      type: String,
      default: 'Asia/Kolkata'
    },
    bufferMinutes: {
      type: Number,
      default: 0
    },
    defaultDuration: {
      type: Number,
      default: 30
    }
  },
  earnings: {
    total: {
      type: Number,
      default: 0
    },
    pending: {
      type: Number,
      default: 0
    },
    withdrawn: {
      type: Number,
      default: 0
    }
  },
  wallet: {
    balance: {
      type: Number,
      default: 0,
    },
    currency: {
      type: String,
      default: "INR",
    },
  },
  bankDetails: {
    accountNumber: String,
    ifscCode: String,
    accountHolderName: String,
    bankName: String
  },
  isVerified: {
    type: Boolean,
    default: false
  },
  isActive: {
    type: Boolean,
    default: true
  },
  isAvailable: {
    type: Boolean,
    default: true
  },
  resetPasswordToken: String,
  resetPasswordExpire: Date,
  bookings: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Booking'
  }],
  reviews: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Review'
  }]
}, {
  timestamps: true
});

// Hash password before saving
professionalSchema.pre('save', async function(next) {
  if (!this.isModified('password')) {
    return next();
  }
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Compare password
professionalSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// Update rating
professionalSchema.methods.updateRating = function() {
  if (this.reviews.length === 0) {
    this.rating.average = 0;
    this.rating.count = 0;
    return;
  }
  // This will be populated when reviews are added
};

module.exports = mongoose.model('Professional', professionalSchema);
