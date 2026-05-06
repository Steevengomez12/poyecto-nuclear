const express = require('express');
const { chatHandler, evalHandler } = require('../controllers/chatController');

const router = express.Router();

router.post('/chat', chatHandler);
router.post('/evaluar', evalHandler);

module.exports = router;
