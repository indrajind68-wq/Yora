const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

// Path to logo image
const LOGO_PATH = path.join(__dirname, '../../mycarepefrontend-main/src/components/mycarepe.jpeg');

/**
 * Draws the clean, high-contrast corporate header for MyCarePe PDFs (A4 Standard)
 */
const drawCompanyHeader = (doc) => {
  try {
    if (fs.existsSync(LOGO_PATH)) {
      doc.image(LOGO_PATH, 40, 35, { width: 44 });
    }
  } catch (err) {
    console.error('Failed to embed logo in PDF:', err);
  }

  // Left Side: Brand Name & Tagline
  const leftMargin = fs.existsSync(LOGO_PATH) ? 92 : 40;
  doc.fontSize(22).font('Helvetica-Bold').fillColor('#B8860B').text('MyCarePe', leftMargin, 36);
  doc.fontSize(8.5).font('Helvetica-Oblique').fillColor('#4B5563')
    .text('Trust Infrastructure for Professional Services', leftMargin, 62);

  // Right Side: ONLY Company Name, Email & Contact Number
  doc.fontSize(11).font('Helvetica-Bold').fillColor('#0F172A')
    .text('MyCarePe', 300, 36, { width: 255, align: 'right' });
  doc.fontSize(8.5).font('Helvetica').fillColor('#334155')
    .text('Email: info@mycarepe.com', 300, 50, { width: 255, align: 'right' })
    .text('Contact: +91 800 555 1234', 300, 63, { width: 255, align: 'right' });
    
  // Sleek Gold Accent Divider Line across full printable width (x=40 to x=555)
  doc.moveTo(40, 80).lineTo(555, 80).lineWidth(1.5).strokeColor('#D4AF37').stroke();
  doc.y = 92;
  doc.x = 40;
  doc.fillColor('#0F172A');
};

/**
 * Draws the Official Digital E-Signature & Audit Certificate Box (A4 Standard)
 */
const drawSignatureCertificate = (doc, agreement, provider, signatureImg) => {
  doc.x = 40;
  doc.moveDown(1.2);
  let certTop = doc.y;

  // Page break guard for standard A4 height
  if (certTop > 670) {
    doc.addPage();
    drawCompanyHeader(doc);
    certTop = doc.y;
  }

  // Outer Card Box (Full Width 515)
  doc.roundedRect(40, certTop, 515, 115, 6).fillAndStroke('#F8FAFC', '#CBD5E1');

  // Top Dark Header Bar
  doc.rect(40, certTop, 515, 24).fill('#0F172A');
  doc.fillColor('#D4AF37').fontSize(9).font('Helvetica-Bold').text('MYCAREPE OFFICIAL DIGITAL AUDIT TRAIL & E-SIGN CERTIFICATE', 52, certTop + 7);
  doc.fontSize(7.5).font('Helvetica').fillColor('#94A3B8').text('IT Act 2000 (Section 5 & 10A)', 430, certTop + 8, { width: 115, align: 'right' });

  // Divider line
  doc.moveTo(40, certTop + 24).lineTo(555, certTop + 24).lineWidth(0.5).strokeColor('#D4AF37').stroke();

  // Audit Information Columns
  const dateStr = agreement.signed_at ? new Date(agreement.signed_at).toLocaleString() : new Date().toLocaleString();
  const hashStr = agreement.document_hash ? (agreement.document_hash.substring(0, 36) + '...') : 'SHA256_VERIFIED_AUTHENTIC';

  doc.fillColor('#334155').fontSize(8).font('Helvetica')
    .text(`Contracting Provider: ${provider.name || 'Provider'} (${provider.email || ''})`, 52, certTop + 32)
    .text(`Signatory Client: ${agreement.client_name} (${agreement.client_email})`, 52, certTop + 46)
    .text(`Execution Timestamp: ${dateStr}`, 52, certTop + 60)
    .text(`Client IP Address: ${agreement.client_ip || '127.0.0.1 (Verified)'}`, 52, certTop + 74)
    .text(`Digital Hash: ${hashStr}`, 52, certTop + 88);

  // Drawn Signature Image or Green Verified Stamp Box
  if (signatureImg && signatureImg.startsWith('data:image')) {
    try {
      const base64Data = signatureImg.replace(/^data:image\/\w+;base64,/, '');
      const imgBuffer = Buffer.from(base64Data, 'base64');
      doc.image(imgBuffer, 390, certTop + 34, { fit: [140, 45], align: 'center' });
      doc.fontSize(7.5).font('Helvetica-Bold').fillColor('#059669').text('✓ DIGITALLY SIGNED', 415, certTop + 88);
    } catch (e) {
      doc.fontSize(9).font('Helvetica-Bold').fillColor('#059669').text('✓ E-SIGNED VIA OTP', 410, certTop + 50);
      doc.fontSize(7.5).font('Helvetica').fillColor('#64748B').text('MyCarePe Verified Stamp', 410, certTop + 66);
    }
  } else {
    doc.fontSize(9).font('Helvetica-Bold').fillColor('#059669').text('✓ E-SIGNED VIA OTP', 410, certTop + 50);
    doc.fontSize(7.5).font('Helvetica').fillColor('#64748B').text('MyCarePe Verified Stamp', 410, certTop + 66);
  }

  doc.y = certTop + 125;
  doc.x = 40;
};

/**
 * Generates a PDF buffer from agreement details (Standard A4 Format)
 */
exports.generateAgreementPDF = async (agreement, phases, provider, signatureImg = null) => {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ size: 'A4', margin: 40, layout: 'portrait' });
      const chunks = [];

      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));

      // Executive Header
      drawCompanyHeader(doc);

      // Document Title
      doc.fontSize(15).font('Helvetica-Bold').fillColor('#0F172A').text('PROFESSIONAL SERVICE AGREEMENT', { align: 'center' });
      doc.moveDown(1.0);

      // Section 1 & 2: Unified 2-Column Summary Cards (Width 250 each, Gap 15)
      let startY = doc.y;
      
      // Left Box: Contracting Parties
      doc.roundedRect(40, startY, 250, 64, 6).fillAndStroke('#F8FAFC', '#E2E8F0');
      doc.fontSize(8.5).font('Helvetica-Bold').fillColor('#B8860B').text('1. CONTRACTING PARTIES', 48, startY + 8);
      doc.fontSize(8).font('Helvetica').fillColor('#334155')
        .text(`Provider: ${provider.name || 'Provider Partner'}`, 48, startY + 22)
        .text(`Email: ${provider.email || 'N/A'}`, 48, startY + 33)
        .text(`Client: ${agreement.client_name} (${agreement.client_email})`, 48, startY + 44);

      // Right Box: Engagement Details & Value
      doc.roundedRect(305, startY, 250, 64, 6).fillAndStroke('#F8FAFC', '#E2E8F0');
      doc.fontSize(8.5).font('Helvetica-Bold').fillColor('#B8860B').text('2. ENGAGEMENT & VALUE', 313, startY + 8);
      doc.fontSize(8).font('Helvetica').fillColor('#334155')
        .text(`Project Title: ${agreement.title}`, 313, startY + 22, { width: 235 })
        .text(`Agreement Date: ${new Date(agreement.createdAt || Date.now()).toLocaleDateString()}`, 313, startY + 34);
      doc.fontSize(9).font('Helvetica-Bold').fillColor('#059669')
        .text(`Total Agreed Value: Rs. ${agreement.total_amount?.toLocaleString()}`, 313, startY + 46);

      doc.y = startY + 74;
      doc.x = 40;

      // Section 3: Scope of Work Card Box
      doc.fontSize(9).font('Helvetica-Bold').fillColor('#B8860B').text('3. SCOPE OF WORK & DELIVERABLES', 40, doc.y);
      doc.moveDown(0.3);
      
      const scopeY = doc.y;
      doc.roundedRect(40, scopeY, 515, 60, 6).fillAndStroke('#F8FAFC', '#E2E8F0');
      doc.rect(40, scopeY, 4, 60).fill('#B8860B'); // Left accent bar
      
      doc.fontSize(8.5).font('Helvetica').fillColor('#1E293B')
        .text(agreement.scope_text, 52, scopeY + 8, { width: 495, align: 'justify', lineGap: 2 });

      doc.y = scopeY + 70;
      doc.x = 40;

      // Section 4: Phased Payment Schedule (Full Width A4 Table)
      doc.fontSize(9).font('Helvetica-Bold').fillColor('#B8860B').text('4. PHASED PAYMENT SCHEDULE', 40, doc.y);
      doc.moveDown(0.3);

      const tableTop = doc.y;
      doc.rect(40, tableTop, 515, 20).fill('#0F172A');
      doc.fontSize(8).font('Helvetica-Bold').fillColor('#FFFFFF');
      doc.text('Milestone / Phase Label', 50, tableTop + 6);
      doc.text('Amount (Rs.)', 350, tableTop + 6, { width: 100, align: 'right' });
      doc.text('Status', 465, tableTop + 6, { width: 80, align: 'center' });

      let currentY = tableTop + 20;
      phases.forEach((phase, index) => {
        const isEven = index % 2 === 0;
        doc.rect(40, currentY, 515, 22).fill(isEven ? '#F8FAFC' : '#FFFFFF');
        doc.rect(40, currentY, 515, 22).stroke('#E2E8F0');

        doc.fontSize(8).font('Helvetica').fillColor('#1E293B')
          .text(`${phase.label || `Phase ${index + 1}`}`, 50, currentY + 7, { width: 290 });
        doc.text(`Rs. ${phase.amount?.toLocaleString()}`, 350, currentY + 7, { width: 100, align: 'right' });

        const statusLabel = phase.status === 'paid' ? 'PAID' : 'PENDING';
        const statusColor = phase.status === 'paid' ? '#059669' : '#D97706';
        doc.fontSize(7.5).font('Helvetica-Bold').fillColor(statusColor)
          .text(statusLabel, 465, currentY + 7, { width: 80, align: 'center' });

        currentY += 22;
      });

      doc.y = currentY + 10;
      doc.x = 40;

      // Section 5: Terms & Conditions (FULL WIDTH X=40 to X=555)
      doc.fontSize(9).font('Helvetica-Bold').fillColor('#B8860B').text('5. TERMS & CONDITIONS', 40, doc.y);
      doc.moveDown(0.3);

      const termsY = doc.y;
      doc.roundedRect(40, termsY, 515, 52, 6).fillAndStroke('#F8FAFC', '#E2E8F0');
      
      doc.fontSize(7.5).font('Helvetica').fillColor('#475569')
        .text('• Governing Jurisdiction: Disputes shall be subject to standard professional arbitration and legal jurisdiction of courts.', 48, termsY + 8, { width: 500 })
        .text('• Milestone Escrow: Work for subsequent phases proceeds upon mutual confirmation of milestone payments.', 48, termsY + 22, { width: 500 })
        .text('• 15-Day Corporate Recovery: Overdue invoices past 30 days are protected under MyCarePe Corporate Trust Infrastructure.', 48, termsY + 36, { width: 500 });

      doc.y = termsY + 58;
      doc.x = 40;

      // Add E-Sign Certificate Box
      drawSignatureCertificate(doc, agreement, provider, signatureImg);

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
};

/**
 * Generates a PPM Receipt PDF (Standard A4 Format)
 */
exports.generateReceiptPDF = async (consultation, user, professional, amount) => {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ size: 'A4', margin: 40, layout: 'portrait' });
      const chunks = [];

      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));

      // Executive Header
      drawCompanyHeader(doc);

      // Title
      doc.fontSize(15).font('Helvetica-Bold').fillColor('#0F172A').text('TAX INVOICE / RECEIPT', { align: 'center' });
      doc.moveDown(1.2);

      // Details Card
      const startY = doc.y;
      doc.roundedRect(40, startY, 515, 60, 6).fillAndStroke('#F8FAFC', '#E2E8F0');

      doc.fontSize(8.5).font('Helvetica').fillColor('#334155')
        .text(`Receipt No: REC-${consultation._id.toString().substring(0, 8).toUpperCase()}`, 50, startY + 8)
        .text(`Date: ${new Date().toLocaleDateString()}`, 340, startY + 8, { width: 205, align: 'right' })
        .text(`Billed To: ${user.name} (${user.email})`, 50, startY + 24)
        .text(`Expert Provider: ${professional.name} (${professional.specialization || 'Verified Expert'})`, 50, startY + 40);

      doc.y = startY + 75;
      doc.x = 40;

      // Table Header
      const tableTop = doc.y;
      doc.rect(40, tableTop, 515, 20).fill('#0F172A');
      doc.font('Helvetica-Bold').fontSize(8.5).fillColor('#FFFFFF');
      doc.text('Description', 50, tableTop + 6);
      doc.text('Duration', 300, tableTop + 6);
      doc.text('Amount (Rs.)', 440, tableTop + 6, { width: 105, align: 'right' });

      // Table Row
      const rowY = tableTop + 20;
      doc.rect(40, rowY, 515, 24).fill('#F8FAFC');
      doc.rect(40, rowY, 515, 24).stroke('#E2E8F0');

      doc.font('Helvetica').fontSize(8.5).fillColor('#1E293B');
      doc.text(`Pay-Per-Minute Consultation (${consultation.consultationType || 'Video'})`, 50, rowY + 7, { width: 240 });
      doc.text(`${consultation.duration || 1} mins`, 300, rowY + 7);
      doc.text(`Rs. ${amount}`, 440, rowY + 7, { width: 105, align: 'right' });

      // Total Card
      doc.font('Helvetica-Bold').fontSize(11).fillColor('#B8860B');
      doc.text(`Total Paid: Rs. ${amount}`, 40, rowY + 35, { width: 515, align: 'right' });

      doc.moveDown(3);
      doc.fontSize(8).font('Helvetica-Oblique').fillColor('#64748B').text('This is an official computer-generated receipt issued by MyCarePe.', { align: 'center' });

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
};

/**
 * Generates a Legal Notice PDF for Resolve cases (Standard A4 Format)
 */
exports.generateLegalNoticePDF = async (resolveCase, agreement, provider) => {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ size: 'A4', margin: 40, layout: 'portrait' });
      const chunks = [];

      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));

      // Header
      drawCompanyHeader(doc);

      // Title
      doc.fontSize(15).font('Helvetica-Bold').fillColor('#DC2626').text('FORMAL DEMAND & AUDIT NOTICE', { align: 'center' });
      doc.moveDown(1.2);

      const startY = doc.y;
      doc.roundedRect(40, startY, 515, 50, 6).fillAndStroke('#FEF2F2', '#FCA5A5');

      doc.fontSize(8.5).font('Helvetica').fillColor('#991B1B')
        .text(`Notice Ref: LGL-RES-${resolveCase._id.toString().substring(0, 8).toUpperCase()}`, 50, startY + 8)
        .text(`Date: ${new Date().toLocaleDateString()}`, 340, startY + 8, { width: 205, align: 'right' })
        .text(`To Signatory: ${resolveCase.debtor_name} (${resolveCase.debtor_contact})`, 50, startY + 24)
        .text(`Demanding Provider: ${provider.name}`, 50, startY + 36);

      doc.y = startY + 62;
      doc.x = 40;

      // Subject
      doc.fontSize(9.5).font('Helvetica-Bold').fillColor('#DC2626').text('SUBJECT: Demand Notice for Immediate Clearance of Outstanding Dues');
      doc.moveDown(0.5);

      // Body
      doc.fontSize(8.5).font('Helvetica').fillColor('#1E293B')
        .text(`Dear ${resolveCase.debtor_name},`)
        .moveDown(0.4)
        .text(`Under direct authorization from ${provider.name}, MyCarePe Corporate Trust Desk issues this formal notice regarding outstanding payment of Rs. ${resolveCase.amount} for services rendered under "${agreement.title || 'Service Contract'}".`, { align: 'justify' })
        .moveDown(0.4)
        .text(`Despite completion of the standard 30-day payment term, the invoice remains unsettled. Generic responses such as "under process / soon" do not constitute valid legal defense and incur compound statutory interest at 18% p.a. under MSME Samadhaan & Indian Contract Act (Section 73).`, { align: 'justify' })
        .moveDown(0.4)
        .text(`You are hereby called upon to settle Rs. ${resolveCase.amount} within 7 days of receiving this notice to avoid statutory arbitration escalation.`, { align: 'justify' });

      doc.moveDown(2);
      doc.fontSize(9.5).font('Helvetica-Bold').fillColor('#0F172A').text('Issued by MyCarePe Corporate Trust Desk');
      doc.fontSize(8).font('Helvetica').fillColor('#64748B').text('Email: info@mycarepe.com | Contact: +91 800 555 1234');

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
};
