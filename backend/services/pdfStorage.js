const fs = require('fs');
const path = require('path');
const { uploadPDFBuffer } = require('./cloudinaryPdf');

const UPLOADS_DIR = path.join(__dirname, '../uploads/agreements');

// Ensure directory exists
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

/**
 * Saves a PDF buffer locally and attempts Cloudinary upload as secondary backup.
 * Returns local accessible API URL.
 */
exports.savePDFLocally = async (agreementId, pdfBuffer) => {
  try {
    const filename = `agreement_${agreementId}.pdf`;
    const filePath = path.join(UPLOADS_DIR, filename);

    // Save to local disk
    fs.writeFileSync(filePath, pdfBuffer);
    console.log(`[PDF Storage] ✅ Saved PDF locally: ${filePath}`);

    // Local API Endpoint URL
    const backendUrl = process.env.BACKEND_PUBLIC_URL || 'http://localhost:5000';
    const localUrl = `${backendUrl}/api/agreements/pdf/${agreementId}`;

    // Async upload to Cloudinary (optional backup)
    uploadPDFBuffer(pdfBuffer)
      .then(cloudUrl => console.log(`[PDF Storage] ☁️ Backup uploaded to Cloudinary: ${cloudUrl}`))
      .catch(err => console.warn(`[PDF Storage] ⚠️ Cloudinary backup skipped: ${err.message}`));

    return localUrl;
  } catch (error) {
    console.error('[PDF Storage] Error saving PDF locally:', error);
    throw error;
  }
};

/**
 * Retrieves local PDF file buffer if exists
 */
exports.getLocalPDFBuffer = (agreementId) => {
  const filename = `agreement_${agreementId}.pdf`;
  const filePath = path.join(UPLOADS_DIR, filename);
  if (fs.existsSync(filePath)) {
    return fs.readFileSync(filePath);
  }
  return null;
};
