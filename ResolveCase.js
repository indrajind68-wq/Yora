const mongoose = require('mongoose');

const resolveCaseSchema = new mongoose.Schema({
  provider: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  agreement: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'TrustAgreement',
  },
  debtor_name: {
    type: String,
    required: true,
  },
  debtor_contact: {
    type: String, // email or phone
    required: true,
  },
  amount: {
    type: Number,
    required: true,
  },
  status: {
    type: String,
    enum: ['opened', 'contacted', 'resolved', 'escalated', 'closed_unrecovered'],
    default: 'opened',
  },
  legal_notice_url: {
    type: String, // Set when status becomes 'escalated'
  },
  agent_notes: {
    type: String,
  }
}, { timestamps: true });

module.exports = mongoose.model('ResolveCase', resolveCaseSchema);
