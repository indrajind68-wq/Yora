const ResolveCase = require('../models/ResolveCase');
const TrustAgreement = require('../models/TrustAgreement');
const { generateLegalNoticePDF } = require('../utils/pdfGenerator');
const { uploadPDFBuffer } = require('../utils/cloudinaryPdf');

// @desc    Open a new Resolve Case
// @route   POST /api/resolve
// @access  Private (Professional)
exports.openCase = async (req, res) => {
  try {
    const { agreementId, debtorName, debtorContact, amount } = req.body;

    let agreement = null;
    if (agreementId) {
      agreement = await TrustAgreement.findOne({ _id: agreementId, provider: req.user._id });
      if (!agreement) {
        return res.status(404).json({ success: false, message: 'Agreement not found' });
      }
    }

    const resolveCase = await ResolveCase.create({
      provider: req.user._id,
      agreement: agreementId || null,
      debtor_name: debtorName || agreement?.client_name,
      debtor_contact: debtorContact || agreement?.client_email,
      amount: amount || agreement?.total_amount,
      status: 'opened'
    });

    res.status(201).json({ success: true, message: 'Resolve case opened', resolveCase });
  } catch (error) {
    console.error('[Resolve] openCase Error:', error);
    res.status(500).json({ success: false, message: 'Failed to open case' });
  }
};

// @desc    Escalate a Case (Generate Legal Notice PDF)
// @route   POST /api/resolve/:id/escalate
// @access  Private (Professional)
exports.escalateCase = async (req, res) => {
  try {
    const resolveCase = await ResolveCase.findOne({ _id: req.params.id, provider: req.user._id });
    if (!resolveCase) {
      return res.status(404).json({ success: false, message: 'Case not found' });
    }

    if (resolveCase.status === 'escalated') {
      return res.status(400).json({ success: false, message: 'Case is already escalated' });
    }

    // Get associated agreement if any
    let agreement = { title: "Unpaid Invoice/Services" };
    if (resolveCase.agreement) {
      const foundAgreement = await TrustAgreement.findById(resolveCase.agreement);
      if (foundAgreement) agreement = foundAgreement;
    }

    // Generate Legal Notice PDF
    const pdfBuffer = await generateLegalNoticePDF(resolveCase, agreement, req.user);
    const pdfUrl = await uploadPDFBuffer(pdfBuffer);

    // Update Status
    resolveCase.status = 'escalated';
    resolveCase.legal_notice_url = pdfUrl;
    await resolveCase.save();

    res.json({ success: true, message: 'Case escalated and Legal Notice generated', resolveCase });
  } catch (error) {
    console.error('[Resolve] escalateCase Error:', error);
    res.status(500).json({ success: false, message: 'Failed to escalate case' });
  }
};

// @desc    Get all cases for the logged-in provider
// @route   GET /api/resolve
// @access  Private (Professional)
exports.getMyCases = async (req, res) => {
  try {
    const cases = await ResolveCase.find({ provider: req.user._id }).sort('-createdAt');
    res.json({ success: true, count: cases.length, cases });
  } catch (error) {
    console.error('[Resolve] getMyCases Error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch cases' });
  }
};
