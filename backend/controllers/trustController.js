const TrustAgreement = require('../models/TrustAgreement');
const TrustPhase = require('../models/TrustPhase');
const TrustTemplate = require('../models/TrustTemplate');
const User = require('../models/User');
const Professional = require('../models/Professional');
const { generateAgreementDraft, refineAgreementDraft } = require('../utils/gemini');
const { generateAgreementPDF } = require('../utils/pdfGenerator');
const { savePDFLocally, getLocalPDFBuffer } = require('../utils/pdfStorage');
const { getTransporter } = require('../utils/sendEmail');
const crypto = require('crypto');

const getProvider = async (providerId) => {
  let provider = await Professional.findById(providerId);
  if (!provider) provider = await User.findById(providerId);
  return provider || { name: 'Provider Partner', email: '' };
};

/**
 * Helper to ensure default template exists
 */
const getOrCreateDefaultTemplate = async (profession) => {
  let template = await TrustTemplate.findOne({ profession });
  if (!template) {
    template = await TrustTemplate.create({
      profession,
      body_with_tokens: `This agreement is made between {{providerName}} and {{clientName}}.\n\nScope of Work:\n{{scope}}\n\nTotal Fee: ₹{{totalAmount}}`,
      jurisdiction_notes: 'Subject to local jurisdiction.'
    });
  }
  return template;
};

// @desc    Create AI Draft Agreement
// @route   POST /api/agreements/draft
// @access  Private
exports.createDraft = async (req, res) => {
  try {
    const { sentence, clientName, clientEmail, clientContact } = req.body;
    if (!sentence || !clientName || !clientEmail) {
      return res.status(400).json({ success: false, message: 'Sentence, clientName, and clientEmail are required' });
    }

    // Call Gemini to parse the sentence
    const parsedDraft = await generateAgreementDraft(sentence);

    const provider = req.user;
    const profession = provider?.profession || 'General';
    const template = await getOrCreateDefaultTemplate(profession);

    const agreement = await TrustAgreement.create({
      provider: provider._id,
      client_name: clientName,
      client_email: clientEmail,
      client_contact: clientContact || '',
      title: parsedDraft.title || 'Service Agreement',
      scope_text: parsedDraft.scope || sentence,
      template_id: template._id,
      total_amount: parsedDraft.totalAmount || 0,
      status: 'draft',
    });

    const phasesToCreate = (parsedDraft.phases || []).map((phase, idx) => {
      let dueDate = null;
      if (phase.due_date_offset_days) {
        dueDate = new Date();
        dueDate.setDate(dueDate.getDate() + phase.due_date_offset_days);
      }
      return {
        agreement_id: agreement._id,
        seq: phase.seq || idx + 1,
        label: phase.label || `Phase ${idx + 1}`,
        amount: phase.amount || 0,
        due_date: dueDate,
        status: 'pending'
      };
    });

    let phases = [];
    if (phasesToCreate.length > 0) {
      phases = await TrustPhase.insertMany(phasesToCreate);
    }

    res.status(201).json({
      success: true,
      message: 'Agreement draft successfully created by Gemini AI',
      agreement,
      phases
    });
  } catch (error) {
    console.error('[Trust] createDraft Error:', error);
    res.status(500).json({ success: false, message: 'Failed to generate draft' });
  }
};

// @desc    Refine Draft Agreement with Gemini AI
// @route   POST /api/agreements/refine
// @access  Private
exports.refineDraftWithAI = async (req, res) => {
  try {
    const { agreementId, instruction } = req.body;

    const agreement = await TrustAgreement.findOne({ _id: agreementId, provider: req.user._id, status: 'draft' });
    if (!agreement) {
      return res.status(404).json({ success: false, message: 'Draft agreement not found' });
    }

    const currentPhases = await TrustPhase.find({ agreement_id: agreement._id }).sort('seq');

    const currentDraftObj = {
      title: agreement.title,
      scope: agreement.scope_text,
      totalAmount: agreement.total_amount,
      phases: currentPhases.map(p => ({ seq: p.seq, label: p.label, amount: p.amount }))
    };

    const refined = await refineAgreementDraft(currentDraftObj, instruction);

    agreement.title = refined.title || agreement.title;
    agreement.scope_text = refined.scope || agreement.scope_text;
    agreement.total_amount = refined.totalAmount || agreement.total_amount;
    await agreement.save();

    if (refined.phases && Array.isArray(refined.phases)) {
      await TrustPhase.deleteMany({ agreement_id: agreement._id });
      const newPhases = refined.phases.map((p, idx) => ({
        agreement_id: agreement._id,
        seq: p.seq || idx + 1,
        label: p.label || `Phase ${idx + 1}`,
        amount: p.amount || 0,
        status: 'pending'
      }));
      await TrustPhase.insertMany(newPhases);
    }

    const updatedPhases = await TrustPhase.find({ agreement_id: agreement._id }).sort('seq');
    res.json({ success: true, message: 'Agreement terms refined by Gemini AI', agreement, phases: updatedPhases });
  } catch (error) {
    console.error('[Trust] refineDraftWithAI Error:', error);
    res.status(500).json({ success: false, message: 'Failed to refine draft using AI' });
  }
};

// @desc    Get all provider agreements
// @route   GET /api/agreements
// @access  Private
exports.getAgreements = async (req, res) => {
  try {
    const agreements = await TrustAgreement.find({ provider: req.user._id }).sort({ createdAt: -1 });
    res.json({ success: true, agreements });
  } catch (error) {
    console.error('[Trust] getAgreements Error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch agreements' });
  }
};

// @desc    Get agreement details
// @route   GET /api/agreements/:id
// @access  Private
exports.getAgreementDetails = async (req, res) => {
  try {
    const agreement = await TrustAgreement.findOne({ _id: req.params.id, provider: req.user._id })
      .populate('template_id');
    if (!agreement) {
      return res.status(404).json({ success: false, message: 'Agreement not found' });
    }
    const phases = await TrustPhase.find({ agreement_id: agreement._id }).sort({ seq: 1 });
    res.json({ success: true, agreement, phases });
  } catch (error) {
    console.error('[Trust] getAgreementDetails Error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch agreement details' });
  }
};

// @desc    Update agreement draft
// @route   PATCH /api/agreements/:id
// @access  Private
exports.updateDraft = async (req, res) => {
  try {
    const { title, scope_text, total_amount, phases } = req.body;
    const agreement = await TrustAgreement.findOneAndUpdate(
      { _id: req.params.id, provider: req.user._id, status: 'draft' },
      { $set: { title, scope_text, total_amount } },
      { new: true }
    );

    if (!agreement) {
      return res.status(404).json({ success: false, message: 'Draft not found or already sent' });
    }

    if (phases && Array.isArray(phases)) {
      await TrustPhase.deleteMany({ agreement_id: agreement._id });
      const phasesToCreate = phases.map(p => ({
        agreement_id: agreement._id,
        seq: p.seq,
        label: p.label,
        amount: p.amount,
        due_date: p.due_date,
        status: p.status || 'pending'
      }));
      await TrustPhase.insertMany(phasesToCreate);
    }

    const updatedPhases = await TrustPhase.find({ agreement_id: agreement._id }).sort({ seq: 1 });
    res.json({ success: true, agreement, phases: updatedPhases });
  } catch (error) {
    console.error('[Trust] updateDraft Error:', error);
    res.status(500).json({ success: false, message: 'Failed to update draft' });
  }
};

// @desc    Delete agreement
// @route   DELETE /api/agreements/:id
// @access  Private
exports.deleteAgreement = async (req, res) => {
  try {
    const agreement = await TrustAgreement.findOne({ _id: req.params.id, provider: req.user._id });
    if (!agreement) {
      return res.status(404).json({ success: false, message: 'Agreement not found' });
    }
    
    // Optional: Add logic here to restrict deletion if already signed/paid
    // if (agreement.status === 'signed' || agreement.status === 'paid') {
    //   return res.status(400).json({ success: false, message: 'Cannot delete a finalized agreement' });
    // }

    await TrustAgreement.findByIdAndDelete(agreement._id);
    await TrustPhase.deleteMany({ agreement_id: agreement._id });

    res.json({ success: true, message: 'Agreement deleted successfully' });
  } catch (error) {
    console.error('[Trust] deleteAgreement Error:', error);
    res.status(500).json({ success: false, message: 'Failed to delete agreement' });
  }
};


// @desc    Send Agreement for E-Signature & Generate PDF
// @route   POST /api/agreements/:id/send
// @access  Private
exports.sendForSignature = async (req, res) => {
  try {
    const agreement = await TrustAgreement.findOne({ _id: req.params.id, provider: req.user._id });
    if (!agreement) {
      return res.status(404).json({ success: false, message: 'Agreement draft not found' });
    }

    const phases = await TrustPhase.find({ agreement_id: agreement._id }).sort('seq');

    // 1. Generate Executive PDF Document
    const pdfBuffer = await generateAgreementPDF(agreement, phases, req.user);

    // 2. Compute SHA-256 Hash
    const documentHash = crypto.createHash('sha256').update(pdfBuffer).digest('hex');

    // 3. Save PDF locally & get URL
    const pdfUrl = await savePDFLocally(agreement._id, pdfBuffer);

    // 4. Update agreement status
    agreement.status = 'sent_for_signing';
    agreement.signed_pdf_url = pdfUrl;
    agreement.document_hash = documentHash;
    agreement.digio_ref = `MYCAREPE_ESIGN_${Date.now()}`;
    await agreement.save();

    // 5. Try email notification safely
    const clientSignUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/trust/sign/${agreement._id}`;
    try {
      const transporter = getTransporter();

      await transporter.sendMail({
        from: `"MyCarePe Trust Desk" <${process.env.SMTP_FROM || process.env.SMTP_USER || 'info@mycarepe.com'}>`,
        to: agreement.client_email,
        subject: `Action Required: E-Sign Agreement "${agreement.title}"`,
        html: `
          <div style="font-family: Arial, sans-serif; padding: 24px; color: #111;">
            <h2 style="color: #D4AF37;">MyCarePe Trust Infrastructure</h2>
            <h3>Official E-Sign Required</h3>
            <p>Hello <strong>${agreement.client_name}</strong>,</p>
            <p><strong>${req.user.name}</strong> has generated an official service agreement titled "<strong>${agreement.title}</strong>" valued at <strong>Rs. ${agreement.total_amount}</strong>.</p>
            <p>Click below to review the document and digitally sign it:</p>
            <a href="${clientSignUrl}" style="display: inline-block; padding: 14px 28px; background-color: #D4AF37; color: #000; text-decoration: none; font-weight: bold; border-radius: 8px; margin: 16px 0;">Review & E-Sign Document</a>
            <p style="font-size: 11px; color: #666;">Or copy link: ${clientSignUrl}</p>
          </div>
        `
      });
      console.log(`[Trust] 📧 Email sent to ${agreement.client_email}`);
    } catch (emailErr) {
      console.warn(`[Trust] ⚠️ Email notification warning (PDF generated & saved):`, emailErr.message);
    }

    res.json({
      success: true,
      message: 'Agreement PDF generated & E-Sign portal activated!',
      agreement,
      eSignUrl: clientSignUrl,
      pdfUrl
    });
  } catch (error) {
    console.error('[Trust] sendForSignature Error:', error);
    res.status(500).json({ success: false, message: 'Failed to send for signature' });
  }
};

// @desc    Stream or Download PDF directly from Backend API
// @route   GET /api/agreements/pdf/:id
// @access  Public
exports.streamPDF = async (req, res) => {
  try {
    const agreement = await TrustAgreement.findById(req.params.id);
    if (!agreement) {
      return res.status(404).send('Agreement not found');
    }

    let pdfBuffer = getLocalPDFBuffer(agreement._id);

    // If local file not found on disk, regenerate on the fly
    if (!pdfBuffer) {
      const phases = await TrustPhase.find({ agreement_id: agreement._id }).sort('seq');
      const provider = await getProvider(agreement.provider);
      pdfBuffer = await generateAgreementPDF(agreement, phases, provider);
      await savePDFLocally(agreement._id, pdfBuffer);
    }

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="MyCarePe_Agreement_${agreement._id}.pdf"`);
    res.send(pdfBuffer);
  } catch (error) {
    console.error('[Trust] streamPDF Error:', error);
    res.status(500).send('Error generating PDF document');
  }
};

  // @desc    Mark phase paid
  // @route   POST /api/agreements/:id/phases/:phaseId/paid
  // @access  Private
  exports.markPhasePaid = async (req, res) => {
    try {
      const agreement = await TrustAgreement.findOne({ _id: req.params.id, provider: req.user._id });
      if (!agreement) return res.status(404).json({ success: false, message: 'Agreement not found' });
  
      const phase = await TrustPhase.findOneAndUpdate(
        { _id: req.params.phaseId, agreement_id: agreement._id, status: 'pending' },
        { $set: { status: 'paid', marked_paid_at: new Date() } },
        { new: true }
      );
  
      if (!phase) return res.status(404).json({ success: false, message: 'Phase not found or already paid' });
  
      // Check if all phases are paid
      const allPhases = await TrustPhase.find({ agreement_id: agreement._id });
      const allPaid = allPhases.every(p => p.status === 'paid');
      
      if (allPaid) {
        agreement.status = 'paid';
        await agreement.save();
      }

      // Regenerate PDF to reflect the payment
      const provider = await getProvider(agreement.provider);
      const pdfBuffer = await generateAgreementPDF(agreement, allPhases, provider);
      await savePDFLocally(agreement._id, pdfBuffer);

      res.json({ success: true, phase, agreementStatus: agreement.status });
    } catch (error) {
      console.error('[Trust] markPhasePaid Error:', error);
      res.status(500).json({ success: false, message: 'Failed to mark phase paid' });
    }
  };

  // @desc    Mark entire agreement as paid
  // @route   POST /api/agreements/:id/paid
  // @access  Private
  exports.markPaid = async (req, res) => {
    try {
      const agreement = await TrustAgreement.findOne({ _id: req.params.id, provider: req.user._id });
      if (!agreement) return res.status(404).json({ success: false, message: 'Agreement not found' });

      agreement.status = 'paid';
      await agreement.save();

      // Update all pending phases to paid
      await TrustPhase.updateMany(
        { agreement_id: agreement._id, status: 'pending' },
        { $set: { status: 'paid', marked_paid_at: new Date() } }
      );

      const allPhases = await TrustPhase.find({ agreement_id: agreement._id }).sort('seq');
      
      // Regenerate PDF to reflect the payment
      const provider = await getProvider(agreement.provider);
      const pdfBuffer = await generateAgreementPDF(agreement, allPhases, provider);
      await savePDFLocally(agreement._id, pdfBuffer);

      res.json({ success: true, agreement });
    } catch (error) {
      console.error('[Trust] markPaid Error:', error);
      res.status(500).json({ success: false, message: 'Failed to mark agreement paid' });
    }
  };

// --- PUBLIC CLIENT ENDPOINTS ---

exports.getPublicAgreement = async (req, res) => {
  try {
    const agreement = await TrustAgreement.findById(req.params.id);
    if (!agreement) return res.status(404).json({ success: false, message: 'Agreement not found' });
    
    const provider = await getProvider(agreement.provider);
    const backendUrl = process.env.BACKEND_PUBLIC_URL || 'http://localhost:5000';
    const pdfUrl = `${backendUrl}/api/agreements/pdf/${agreement._id}`;

    const publicData = {
      _id: agreement._id,
      title: agreement.title,
      client_name: agreement.client_name,
      client_email: agreement.client_email,
      provider_name: provider.name,
      total_amount: agreement.total_amount,
      status: agreement.status,
      signed_pdf_url: agreement.signed_pdf_url || pdfUrl,
      document_hash: agreement.document_hash,
      signed_at: agreement.signed_at
    };
    
    res.json({ success: true, agreement: publicData });
  } catch (error) {
    console.error('[Trust] getPublicAgreement Error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

exports.sendClientOTP = async (req, res) => {
  try {
    const agreement = await TrustAgreement.findById(req.params.id);
    if (!agreement || agreement.status !== 'sent_for_signing') {
      return res.status(400).json({ success: false, message: 'Agreement not ready for signing' });
    }

    const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
    agreement.otp_code = otpCode;
    agreement.otp_expires = new Date(Date.now() + 10 * 60000);
    await agreement.save();

    try {
      const transporter = getTransporter();

      await transporter.sendMail({
        from: `"MyCarePe Trust" <${process.env.SMTP_FROM || process.env.SMTP_USER || 'info@mycarepe.com'}>`,
        to: agreement.client_email,
        subject: `Your OTP for E-Signing: ${agreement.title}`,
        html: `
          <div style="font-family: Arial, sans-serif; padding: 20px;">
            <h2>E-Signature OTP Verification</h2>
            <p>Your One Time Password (OTP) to digitally sign the agreement is:</p>
            <h1 style="font-size: 32px; letter-spacing: 5px; color: #D4AF37;">${otpCode}</h1>
            <p>This OTP is valid for 10 minutes.</p>
          </div>
        `
      });
    } catch (mailErr) {
      console.warn('[Trust] OTP email error (proceeding with OTP generation):', mailErr.message);
    }

    res.json({ success: true, message: `OTP sent to ${agreement.client_email} (Demo Code: ${otpCode})` });
  } catch (error) {
    console.error('[Trust] sendClientOTP Error:', error);
    res.status(500).json({ success: false, message: 'Failed to send OTP' });
  }
};

exports.signAgreementClient = async (req, res) => {
  try {
    const { otp, signatureImg, userAgent } = req.body;
    const clientIp = req.headers['x-forwarded-for'] || req.socket.remoteAddress || req.ip;

    const agreement = await TrustAgreement.findById(req.params.id);
    if (!agreement || agreement.status !== 'sent_for_signing') {
      return res.status(400).json({ success: false, message: 'Agreement not ready for signing' });
    }

    if (!agreement.otp_code || agreement.otp_code !== otp) {
      return res.status(400).json({ success: false, message: 'Invalid OTP' });
    }

    if (new Date() > agreement.otp_expires) {
      return res.status(400).json({ success: false, message: 'OTP Expired' });
    }

    agreement.status = 'signed';
    agreement.signed_at = new Date();
    agreement.client_ip = clientIp;
    agreement.client_user_agent = userAgent || req.headers['user-agent'];
    agreement.otp_code = undefined;
    agreement.otp_expires = undefined;

    // Regenerate Signed PDF with Digital Certificate & Canvas Signature Stamp
    const phases = await TrustPhase.find({ agreement_id: agreement._id }).sort('seq');
    const provider = await getProvider(agreement.provider);

    const pdfBuffer = await generateAgreementPDF(agreement, phases, provider, signatureImg);
    agreement.document_hash = crypto.createHash('sha256').update(pdfBuffer).digest('hex');

    const pdfUrl = await savePDFLocally(agreement._id, pdfBuffer);
    agreement.signed_pdf_url = pdfUrl;

    await agreement.save();

    res.json({
      success: true,
      message: 'Agreement successfully signed with digital audit certificate!',
      agreement,
      pdfUrl
    });
  } catch (error) {
    console.error('[Trust] signAgreementClient Error:', error);
    res.status(500).json({ success: false, message: 'Failed to sign agreement' });
  }
};
