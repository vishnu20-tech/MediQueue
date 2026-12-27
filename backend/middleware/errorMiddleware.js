// GLOBAL ERROR HANDLER
const errorMiddleware = (error, req, res, next) => {
    console.error(
        `[${req.method}] ${req.originalUrl}:`,
        error
    );

    if (res.headersSent) {
        return next(error);
    }

    let statusCode = error.statusCode || error.status || 500;
    let message = error.message || 'Internal server error.';

    // MongoDB duplicate key error
    if (error.code === 11000) {
        statusCode = 409;
        message = 'A record with this information already exists.';
    }

    // Mongoose validation error
    else if (error.name === 'ValidationError') {
        statusCode = 400;
        message = 'Please provide valid information.';
    }

    // Invalid MongoDB ObjectId
    else if (error.name === 'CastError') {
        statusCode = 400;
        message = 'Invalid resource ID.';
    }

    // Invalid JSON request body
    else if (
        error instanceof SyntaxError &&
        error.status === 400 &&
        'body' in error
    ) {
        statusCode = 400;
        message = 'Invalid JSON request body.';
    }

    // Hide internal server error details
    if (statusCode >= 500) {
        message = 'Internal server error. Please try again later.';
    }

    return res.status(statusCode).json({
        success: false,
        message
    });
};

module.exports = errorMiddleware;