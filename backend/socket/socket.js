
const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

// INITIALIZE SOCKET.IO
const initializeSocket = (server) => {

    const io = new Server(server, {
        cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true
}
    });

    // SOCKET.IO AUTHENTICATION
    io.use(async (socket, next) => {
        try {
            const cookieHeader = socket.handshake.headers.cookie || '';

            const tokenCookie = cookieHeader
                .split(';')
                .map(cookie => cookie.trim())
                .find(cookie => cookie.startsWith('token='));

            if (!tokenCookie) {
                return next(new Error('Authentication required'));
            }

            const token = decodeURIComponent(
                tokenCookie.substring('token='.length)
            );

            const decoded = jwt.verify(
                token,
                process.env.JWT_SECRET
            );

            const user = await User.findById(decoded.id);

            if (!user) {
                return next(new Error('User not found'));
            }

            socket.user = user;

            next();

        } catch (error) {
            next(new Error('Socket authentication failed'));
        }
    });

    // SOCKET.IO CONNECTION
    io.on('connection', (socket) => {
        const user = socket.user;

        // Every user joins their personal room
        socket.join(`user:${user._id}`);

        // Doctors join their doctor-specific room
        if (user.role === 'doctor' && user.doctorProfile) {
            socket.join(`doctor:${user.doctorProfile}`);
        }

        console.log(`Socket connected: ${user.name}`);

        socket.on('disconnect', () => {
            console.log(`Socket disconnected: ${user.name}`);
        });
    });

    return io;
};

module.exports = initializeSocket;
