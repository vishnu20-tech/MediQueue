const Notification = require('../models/notification');

// CREATE AND SEND NOTIFICATION
const sendNotification = async ({
    recipient,
    title,
    message,
    type = 'System',
    relatedAppointment = null
}, io) => {
    try {
        // Save notification in MongoDB
        const notification = await Notification.create({
            recipient,
            title,
            message,
            type,
            relatedAppointment
        });

        // Send notification through Socket.IO
        if (io) {
            io.to(`user:${recipient}`).emit(
                'notification:new',
                notification
            );
        }

        return notification;

    } catch (error) {
        console.error('Notification error:', error);

        return null;
    }
};

module.exports = sendNotification;