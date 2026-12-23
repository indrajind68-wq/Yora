const express = require('express');
const router = express.Router();
const { getVideoAccess } = require('../controllers/videoController');
const { protect } = require('../middleware/auth');

router.get('/:id/video-access', protect, getVideoAccess);

module.exports = router;
