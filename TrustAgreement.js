const mongoose = require('mongoose');

const trustAgreementSchema = new mongoose.Schema({
  provider: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  client_name: {
    type: String,
    required: true,
  },
  client_email: {
    type: String,
    required: true,
  },
  client_contact: {
    type: String, // email or phone
  },
  title: {
    type: String,
    required: true,
  },
  scope_text: {
    type: String,
    required: true,
  },
  template_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'TrustTemplate',
  },
  total_amount: {
    type: Number,
    required: true,
  },
  status: {
    type: String,
    enum: ['draft', 'sent_for_signing', 'signed', 'active', 'completed', 'cancelled'],
    default: 'draft',
  },
  digio_ref: {
    type: String,
  },
  signed_pdf_url: {
    type: String,
  },
  signed_at: {
    type: Date,
  },
  document_hash: {
    type: String, // SHA-256 hash of the generated PDF
  },
  client_ip: {
    type: String, // IP address of the client at time of signing
  },
  client_user_agent: {
    type: String, // Browser/Device info
  },
  otp_code: {
    type: String, // 6-digit OTP for signing
  },
  otp_expires: {
    type: Date,
  }
}, { timestamps: true });

module.exports = mongoose.model('TrustAgreement', trustAgreementSchema);
