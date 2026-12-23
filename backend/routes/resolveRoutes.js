const express = require('express');
const router = express.Router();
const resolveController = require('../controllers/resolveController');
const { protect } = require('../middleware/auth');

router.use(protect);

router.route('/')
  .post(resolveController.openCase)
  .get(resolveController.getMyCases);

router.post('/:id/escalate', resolveController.escalateCase);

module.exports = router;
