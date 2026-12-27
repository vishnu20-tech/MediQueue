
const User = require('../models/User');
const bcrypt = require('bcryptjs');
const generateToken = require('../utils/generateToken');

// PATIENT REGISTRATION
const register = async (req, res) => {
    const { name, email, password } = req.body;

    if (
        typeof name !== 'string' ||
        typeof email !== 'string' ||
        typeof password !== 'string' ||
        !name.trim() ||
        !email.trim() ||
        !password.trim()
    ) {
        return res.status(400).json({
            success: false,
            message: 'Name, email and password are required.'
        });
    }

    const normalizedName = name.trim();
    const normalizedEmail = email.trim().toLowerCase();

    if (normalizedName.length < 2) {
        return res.status(400).json({
            success: false,
            message: 'Name must contain at least 2 characters.'
        });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(normalizedEmail)) {
        return res.status(400).json({
            success: false,
            message: 'Please provide a valid email address.'
        });
    }

    if (password.length < 8) {
        return res.status(400).json({
            success: false,
            message: 'Password must be at least 8 characters long.'
        });
    }

    const existingUser = await User.findOne({
        email: normalizedEmail
    });

    if (existingUser) {
        return res.status(409).json({
            success: false,
            message: 'Email already registered.'
        });
    }

    const user = await User.create({
        name: normalizedName,
        email: normalizedEmail,
        password,
        role: 'patient'
    });

    const token = generateToken(user._id);

    res.cookie('token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    maxAge: 24 * 60 * 60 * 1000
});

    return res.status(201).json({
        success: true,
        message: 'Registration successful.',
        user: {
            id: user._id,
            name: user.name,
            email: user.email,
            role: user.role
        }
    });
};


// LOGIN - PATIENT / DOCTOR / ADMIN
const login = async (req, res) => {
    const { email, password } = req.body;

    if (
        typeof email !== 'string' ||
        typeof password !== 'string' ||
        !email.trim() ||
        !password.trim()
    ) {
        return res.status(400).json({
            success: false,
            message: 'Email and password are required.'
        });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(normalizedEmail)) {
        return res.status(400).json({
            success: false,
            message: 'Please provide a valid email address.'
        });
    }

    const user = await User.findOne({
        email: normalizedEmail
    }).select('+password');

    if (!user) {
        return res.status(401).json({
            success: false,
            message: 'Invalid email or password.'
        });
    }

    const isMatch = await bcrypt.compare(
        password,
        user.password
    );

    if (!isMatch) {
        return res.status(401).json({
            success: false,
            message: 'Invalid email or password.'
        });
    }

    const token = generateToken(user._id);

   res.cookie('token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    maxAge: 24 * 60 * 60 * 1000,
    path: '/'
});

    return res.status(200).json({
        success: true,
        message: 'Login successful.',
        user: {
            id: user._id,
            name: user.name,
            email: user.email,
            role: user.role
        }
    });
};


// LOGOUT
const logout = (req, res) => {
    res.clearCookie('token', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    path: '/'
});

    return res.status(200).json({
        success: true,
        message: 'Logged out successfully.'
    });
};


// GET CURRENT LOGGED-IN USER
const getMe = (req, res) => {
    return res.status(200).json({
        success: true,
        user: {
            id: req.user._id,
            name: req.user.name,
            email: req.user.email,
            role: req.user.role
        }
    });
};


module.exports = {
    register,
    login,
    logout,
    getMe
};
