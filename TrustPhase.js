const mongoose = require('mongoose');

const trustPhaseSchema = new mongoose.Schema({
  agreement_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'TrustAgreement',
    required: true,
  },
  seq: {
    type: Number,
    required: true,
  },
  label: {
    type: String,
    required: true,
  },
  amount: {
    type: Number,
    required: true,
  },
  due_date: {
    type: Date,
  },
  status: {
    type: String,
    enum: ['pending', 'paid'],
    default: 'pending',
  },
  marked_paid_at: {
    type: Date,
  }
}, { timestamps: true });

module.exports = mongoose.model('TrustPhase', trustPhaseSchema);
