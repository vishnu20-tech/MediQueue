
require('dotenv').config();

const http = require('http');
const app = require('./app');

const connectDB = require('./config/db');
const initializeSocket = require('./socket/socket');

const migrateQueueData = require('./utils/migrateQueueData');
const createInitialAdmin = require('./utils/createInitialAdmin');

const PORT = process.env.PORT || 3000;

// START SERVER
const startServer = async () => {
    try {
        // 1. Connect to MongoDB
        await connectDB();

        // 2. Migrate existing queue data
        await migrateQueueData();

        // 3. Create initial admin if it doesn't exist
        await createInitialAdmin();

        // 4. Create HTTP server
        const server = http.createServer(app);

        // 5. Initialize Socket.IO
        const io = initializeSocket(server);

        // Make Socket.IO accessible inside controllers/routes
        app.set('io', io);

        // 6. Start server
        server.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
        });

    } catch (error) {
        console.error('Server startup failed:', error.message);
        process.exit(1);
    }
};

startServer();
