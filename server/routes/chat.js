const express = require('express');
const ctrl = require('../controllers/chatController');
const { requireAuth } = require('../middleware/auth');
const { rateLimit } = require('../middleware/rateLimit');
const { asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();

// 20 questions per user every 10 minutes (each one costs a little to answer).
router.post('/', requireAuth, rateLimit({ windowMs: 10 * 60 * 1000, max: 20 }), asyncHandler(ctrl.chat));

module.exports = router;
