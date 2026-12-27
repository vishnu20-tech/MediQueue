const User = require('../models/User');

// CREATE INITIAL ADMIN
const createInitialAdmin = async () => {
    try {
        const {
            ADMIN_NAME,
            ADMIN_EMAIL,
            ADMIN_PASSWORD
        } = process.env;

        if (!ADMIN_NAME || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
            throw new Error('Admin environment variables are missing');
        }

        if (ADMIN_PASSWORD.length < 12) {
            throw new Error(
                'Initial admin password must be at least 12 characters'
            );
        }

        const email = ADMIN_EMAIL.toLowerCase().trim();

        const existingUser = await User.findOne({ email });

        if (existingUser) {
            if (existingUser.role !== 'admin') {
                throw new Error(
                    'Configured admin email belongs to a non-admin user'
                );
            }

            console.log('Initial admin already exists');
            return;
        }

        await User.create({
            name: ADMIN_NAME,
            email,
            password: ADMIN_PASSWORD,
            role: 'admin'
        });

        console.log('Initial admin created successfully');

    } catch (error) {
        console.error('Admin setup failed:', error.message);
        throw error;
    }
};

module.exports = createInitialAdmin;