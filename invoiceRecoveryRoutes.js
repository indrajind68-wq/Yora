const express = require('express');
const router = express.Router();
const recoveryController = require('../controllers/invoiceRecoveryController');
const { protect } = require('../middleware/auth');

// Protected Vendor Routes
router.post('/invoices', protect, recoveryController.createInvoice);
router.get('/invoices', protect, recoveryController.getVendorInvoices);
router.post('/invoices/:id/activate', protect, recoveryController.activateRecovery);

// Public Client Ombudsman Portal Routes
router.get('/public/:id', recoveryController.getPublicPortalInvoice);
router.post('/public/:id/respond', recoveryController.respondClientPortal);
router.post('/public/:id/pay', recoveryController.payInvoicePortal);

module.exports = router;
