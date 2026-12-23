const InvoiceRecovery = require('../models/InvoiceRecovery');
const User = require('../models/User');

// @desc    Create & Protect a new Invoice (30 days + 15-day guarantee)
// @route   POST /api/recovery/invoices
// @access  Private (Vendor/User)
exports.createInvoice = async (req, res) => {
  try {
    const { clientName, clientEmail, clientPhone, clientCompany, invoiceNumber, invoiceAmount, subscriptionTier } = req.body;

    if (!clientName || !clientEmail || !invoiceNumber || !invoiceAmount) {
      return res.status(400).json({ success: false, message: 'Client name, email, invoice number and amount are required' });
    }

    const now = new Date();
    const dueDate = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000); // 30 days
    const recoveryDeadline = new Date(now.getTime() + 45 * 24 * 60 * 60 * 1000); // 45 days

    const tier = subscriptionTier || 'pro_vendor';
    const commissionPct = tier === 'enterprise_vendor' ? 3.5 : 5.0; // 5% for Pro, 3.5% for Enterprise

    const invoice = await InvoiceRecovery.create({
      vendor: req.user._id,
      client_name: clientName,
      client_email: clientEmail,
      client_phone: clientPhone || '',
      client_company: clientCompany || '',
      invoice_number: invoiceNumber,
      invoice_amount: Number(invoiceAmount),
      invoice_date: now,
      due_date: dueDate,
      recovery_deadline: recoveryDeadline,
      subscription_tier: tier,
      commission_percentage: commissionPct,
      commission_amount: (Number(invoiceAmount) * commissionPct) / 100,
      payout_amount: Number(invoiceAmount) - (Number(invoiceAmount) * commissionPct) / 100,
      status: 'within_30_days',
    });

    res.status(201).json({
      success: true,
      message: 'Invoice registered under 15-Day Corporate Recovery Guarantee',
      invoice
    });
  } catch (error) {
    console.error('[InvoiceRecovery] createInvoice Error:', error);
    res.status(500).json({ success: false, message: 'Failed to create protected invoice' });
  }
};

// @desc    Get all vendor protected invoices & recovery dashboard metrics
// @route   GET /api/recovery/invoices
// @access  Private (Vendor/User)
exports.getVendorInvoices = async (req, res) => {
  try {
    const invoices = await InvoiceRecovery.find({ vendor: req.user._id }).sort('-createdAt');

    // Calculate metrics
    let totalProtectedAmount = 0;
    let activeRecoveryAmount = 0;
    let totalRecoveredAmount = 0;
    let activeRecoveryCount = 0;
    let stallingEscalatedCount = 0;

    const now = new Date();

    invoices.forEach(inv => {
      totalProtectedAmount += inv.invoice_amount;

      // Auto check if > 30 days and still pending -> auto elevate to recovery_active
      if (inv.status === 'within_30_days' && now > new Date(inv.due_date)) {
        inv.status = 'recovery_active';
        inv.ombudsman_notice_generated = true;
        inv.save();
      }

      if (inv.status === 'recovery_active' || inv.status === 'stalling_escalated') {
        activeRecoveryAmount += inv.invoice_amount;
        activeRecoveryCount++;
      }
      if (inv.status === 'stalling_escalated') {
        stallingEscalatedCount++;
      }
      if (inv.status === 'paid_collected') {
        totalRecoveredAmount += inv.invoice_amount;
      }
    });

    res.json({
      success: true,
      count: invoices.length,
      metrics: {
        totalProtectedAmount,
        activeRecoveryAmount,
        totalRecoveredAmount,
        activeRecoveryCount,
        stallingEscalatedCount,
        vendorSavedHours: activeRecoveryCount * 12 // Est. hours saved from zero follow-up involvement
      },
      invoices
    });
  } catch (error) {
    console.error('[InvoiceRecovery] getVendorInvoices Error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch recovery invoices' });
  }
};

// @desc    Activate 15-Day Professional Ombudsman Protocol manually (Day 31+)
// @route   POST /api/recovery/invoices/:id/activate
// @access  Private (Vendor/User)
exports.activateRecovery = async (req, res) => {
  try {
    const invoice = await InvoiceRecovery.findOne({ _id: req.params.id, vendor: req.user._id });
    if (!invoice) {
      return res.status(404).json({ success: false, message: 'Invoice not found' });
    }

    if (invoice.status === 'paid_collected') {
      return res.status(400).json({ success: false, message: 'Invoice is already paid & collected' });
    }

    invoice.status = 'recovery_active';
    invoice.ombudsman_notice_generated = true;
    await invoice.save();

    res.json({
      success: true,
      message: '15-Day Corporate Representative Ombudsman Protocol activated. Zero vendor follow-up required.',
      invoice
    });
  } catch (error) {
    console.error('[InvoiceRecovery] activateRecovery Error:', error);
    res.status(500).json({ success: false, message: 'Failed to activate recovery protocol' });
  }
};

// @desc    Get Public Client Ombudsman Portal data
// @route   GET /api/recovery/public/:id
// @access  Public
exports.getPublicPortalInvoice = async (req, res) => {
  try {
    const invoice = await InvoiceRecovery.findById(req.params.id).populate('vendor', 'name email phone');
    if (!invoice) {
      return res.status(404).json({ success: false, message: 'Invoice recovery record not found' });
    }

    res.json({
      success: true,
      invoice: {
        _id: invoice._id,
        invoice_number: invoice.invoice_number,
        invoice_amount: invoice.invoice_amount,
        client_name: invoice.client_name,
        client_company: invoice.client_company,
        due_date: invoice.due_date,
        recovery_deadline: invoice.recovery_deadline,
        status: invoice.status,
        client_response: invoice.client_response,
        stalling_reason: invoice.stalling_reason,
        promised_payment_date: invoice.promised_payment_date,
        vendor_name: invoice.vendor?.name || 'Vendor Partner',
        vendor_email: invoice.vendor?.email || '',
        ombudsman_notice_generated: invoice.ombudsman_notice_generated,
        statutory_audit_generated: invoice.statutory_audit_generated
      }
    });
  } catch (error) {
    console.error('[InvoiceRecovery] getPublicPortalInvoice Error:', error);
    res.status(500).json({ success: false, message: 'Failed to load ombudsman portal' });
  }
};

// @desc    Respond to Ombudsman Notice (Detects Vague "Under process/Soon" Stalling)
// @route   POST /api/recovery/public/:id/respond
// @access  Public
exports.respondClientPortal = async (req, res) => {
  try {
    const { actionType, stallingText, firmDate } = req.body;
    const invoice = await InvoiceRecovery.findById(req.params.id);

    if (!invoice) {
      return res.status(404).json({ success: false, message: 'Invoice not found' });
    }

    if (actionType === 'genuine_delay') {
      if (!firmDate) {
        return res.status(400).json({ success: false, message: 'Please select a firm committed payment date' });
      }
      invoice.status = 'genuine_delay_committed';
      invoice.client_response = 'genuine_delay';
      invoice.promised_payment_date = new Date(firmDate);
      await invoice.save();

      return res.json({
        success: true,
        message: 'Genuine delay commitment registered under MyCarePe Trust Desk.',
        invoice
      });
    }

    if (actionType === 'stalling_soon') {
      // VAGUE STALLING DETECTED: "It is under process / soon"
      // Automatically trigger Statutory Executive Audit Notice
      invoice.status = 'stalling_escalated';
      invoice.client_response = 'stalled_soon';
      invoice.stalling_reason = stallingText || 'Under process / Soon';
      invoice.statutory_audit_generated = true;
      await invoice.save();

      return res.json({
        success: true,
        message: 'Stalling phrase ("under process/soon") identified. Statutory Financial Accountability Notice issued.',
        isStallingEscalated: true,
        invoice
      });
    }

    res.status(400).json({ success: false, message: 'Invalid response action' });
  } catch (error) {
    console.error('[InvoiceRecovery] respondClientPortal Error:', error);
    res.status(500).json({ success: false, message: 'Failed to record response' });
  }
};

// @desc    Process Invoice Payment directly to Vendor Bank Escrow
// @route   POST /api/recovery/public/:id/pay
// @access  Public
exports.payInvoicePortal = async (req, res) => {
  try {
    const invoice = await InvoiceRecovery.findById(req.params.id).populate('vendor');
    if (!invoice) {
      return res.status(404).json({ success: false, message: 'Invoice not found' });
    }

    // Mark as paid & collected
    invoice.status = 'paid_collected';
    invoice.client_response = 'paid';
    invoice.payout_status = 'processed_to_bank';
    await invoice.save();

    // Credit Vendor's MyCarePe Wallet / Bank Account
    if (invoice.vendor) {
      const vendorUser = await User.findById(invoice.vendor._id);
      if (vendorUser) {
        if (!vendorUser.wallet) vendorUser.wallet = { balance: 0, totalEarnings: 0 };
        vendorUser.wallet.balance = (vendorUser.wallet.balance || 0) + invoice.payout_amount;
        vendorUser.wallet.totalEarnings = (vendorUser.wallet.totalEarnings || 0) + invoice.payout_amount;
        await vendorUser.save();
      }
    }

    res.json({
      success: true,
      message: `Invoice ₹${invoice.invoice_amount} successfully paid! ₹${invoice.payout_amount} deposited into vendor bank account.`,
      invoice
    });
  } catch (error) {
    console.error('[InvoiceRecovery] payInvoicePortal Error:', error);
    res.status(500).json({ success: false, message: 'Failed to process payment' });
  }
};
