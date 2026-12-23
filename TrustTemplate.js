const mongoose = require('mongoose');

const trustTemplateSchema = new mongoose.Schema({
  profession: {
    type: String,
    required: true,
  },
  body_with_tokens: {
    type: String,
    required: true,
    // e.g. "Agreement between {{providerName}} and {{clientName}}... Scope: {{scope}}... Total: {{totalAmount}}"
  },
  jurisdiction_notes: {
    type: String,
  }
}, { timestamps: true });

module.exports = mongoose.model('TrustTemplate', trustTemplateSchema);
