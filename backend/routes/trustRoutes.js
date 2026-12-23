const express = require('express');
const router = express.Router();
const trustController = require('../controllers/trustController');
const { protect } = require('../middleware/auth');

// Public Client Portal Routes (No Auth Required)
router.get('/pdf/:id', trustController.streamPDF);
router.get('/public/:id', trustController.getPublicAgreement);
router.post('/public/:id/send-otp', trustController.sendClientOTP);
router.post('/public/:id/sign', trustController.signAgreementClient);

// Protected Provider Routes
router.use(protect);

router.post('/draft', trustController.createDraft);
router.post('/refine', trustController.refineDraftWithAI);
router.get('/', trustController.getAgreements);
router.get('/:id', trustController.getAgreementDetails);
router.patch('/:id', trustController.updateDraft);
router.post('/:id/send', trustController.sendForSignature);
router.post('/:id/phases/:phaseId/paid', trustController.markPhasePaid);
router.post('/:id/paid', trustController.markPaid);
router.delete('/:id', trustController.deleteAgreement);

module.exports = router;
