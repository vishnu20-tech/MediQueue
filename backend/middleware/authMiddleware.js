
const jwt = require('jsonwebtoken');
const User = require('../models/User');

// AUTHENTICATION MIDDLEWARE
const protect = async (req, res, next) => {
    try {
        // Check JWT configuration
        if (!process.env.JWT_SECRET) {
            const error = new Error('JWT_SECRET is not configured');
            error.statusCode = 500;
            throw error;
        }

        // Read token from HTTP-only cookie
        const token = req.cookies?.token;

        if (!token) {
            return res.status(401).json({
                success: false,
                message: 'Authentication required. Please login.'
            });
        }

        // Verify JWT
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        // Find user in database
        const user = await User.findById(decoded.id);

        if (!user) {
            return res.status(401).json({
                success: false,
                message: 'User account no longer exists.'
            });
        }

        // Attach user to request
        req.user = user;

        next();

    } catch (error) {
        console.error('Authentication error:', error.message);

        if (
            error.name === 'JsonWebTokenError' ||
            error.name === 'TokenExpiredError'
        ) {
            return res.status(401).json({
                success: false,
                message: 'Invalid or expired session. Please login again.'
            });
        }

        next(error);
    }
};


// ROLE-BASED AUTHORIZATION MIDDLEWARE
const authorizeRoles = (...roles) => {
    return (req, res, next) => {

        if (!req.user) {
            return res.status(401).json({
                success: false,
                message: 'Authentication required.'
            });
        }

        if (!roles.includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: 'You are not authorized to access this resource.'
            });
        }

        next();
    };
};


module.exports = {
    protect,
    authorizeRoles
};
