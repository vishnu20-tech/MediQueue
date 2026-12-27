const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');

// Routes
const authRoutes = require('./routes/authRoutes');
const doctorRoutes = require('./routes/doctorRoutes');
const appointmentRoutes = require('./routes/appointmentRoutes');
const scheduleRoutes = require('./routes/scheduleRoutes');
const queueRoutes = require('./routes/queueRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');

// Middleware
const errorMiddleware = require('./middleware/errorMiddleware');

const app = express();

// MIDDLEWARE
app.use(cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// AUTHENTICATION ROUTES
app.use('/auth', authRoutes);

// DOCTOR ROUTES
app.use('/', doctorRoutes);

// APPOINTMENT ROUTES
app.use('/', appointmentRoutes);

// SCHEDULE ROUTES
app.use('/', scheduleRoutes);

// QUEUE ROUTES
app.use('/', queueRoutes);

// NOTIFICATION ROUTES
app.use('/notifications', notificationRoutes);

// DASHBOARD ROUTES
app.use('/', dashboardRoutes);

// 404 - ROUTE NOT FOUND
app.use((req, res, next) => {
    const error = new Error(`Route not found: ${req.originalUrl}`);
    error.statusCode = 404;
    next(error);
});

// GLOBAL ERROR HANDLER
app.use(errorMiddleware);

module.exports = app;
