const mongoose = require('mongoose');

const invoiceRecoverySchema = new mongoose.Schema({
  vendor: {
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
  client_phone: {
    type: String,
  },
  client_company: {
    type: String,
  },
  invoice_number: {
    type: String,
    required: true,
  },
  invoice_amount: {
    type: Number,
    required: true,
  },
  invoice_date: {
    type: Date,
    default: Date.now,
  },
  due_date: {
    type: Date, // Date of invoice + 30 days
    required: true,
  },
  recovery_deadline: {
    type: Date, // Date of invoice + 45 days (15-day recovery window)
    required: true,
  },
  // Status workflow:
  // 'within_30_days': Normal payment period (0-30 days)
  // 'recovery_active': 15-Day Corporate Representative Ombudsman Active (Days 31-45)
  // 'genuine_delay_committed': Client declared legitimate delay with binding payment date
  // 'stalling_escalated': Client attempted vague stalling ("under process / soon") -> Statutory Audit Notice issued
  // 'paid_collected': Payment successfully collected and deposited in vendor bank account
  status: {
    type: String,
    enum: ['within_30_days', 'recovery_active', 'genuine_delay_committed', 'stalling_escalated', 'paid_collected'],
    default: 'within_30_days',
  },
  client_response: {
    type: String,
    enum: ['pending', 'paid', 'genuine_delay', 'stalled_soon'],
    default: 'pending',
  },
  stalling_reason: {
    type: String, // Captures stalling text e.g. "under process, will pay soon"
  },
  promised_payment_date: {
    type: Date, // Firm commitment date if genuine delay
  },
  subscription_tier: {
    type: String,
    enum: ['basic_free', 'pro_vendor', 'enterprise_vendor'],
    default: 'pro_vendor',
  },
  commission_percentage: {
    type: Number,
    default: 5.0, // 5% commission on amount recovered
  },
  commission_amount: {
    type: Number,
    default: 0,
  },
  payout_amount: {
    type: Number, // Amount transferred to vendor (invoice_amount - commission)
  },
  payout_status: {
    type: String,
    enum: ['pending', 'processed_to_bank'],
    default: 'pending',
  },
  ombudsman_notice_generated: {
    type: Boolean,
    default: false,
  },
  statutory_audit_generated: {
    type: Boolean,
    default: false,
  },
}, { timestamps: true });

module.exports = mongoose.model('InvoiceRecovery', invoiceRecoverySchema);
