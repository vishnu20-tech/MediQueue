
const express = require('express');
const router = express.Router();

const {
    register,
    login,
    logout,
    getMe
} = require('../controllers/authController');

const {
    protect
} = require('../middleware/authMiddleware');

const asyncHandler = require('../middleware/asyncHandler');

// Authentication routes
router.post('/register', asyncHandler(register));
router.post('/login', asyncHandler(login));
router.post('/logout', asyncHandler(logout));
router.get('/me', protect, asyncHandler(getMe));

module.exports = router;
