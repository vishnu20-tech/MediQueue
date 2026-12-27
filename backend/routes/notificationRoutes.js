
const express = require('express');
const router = express.Router();

const {
    getUserNotifications,
    getUnreadNotificationCount,
    markNotificationAsRead,
    markAllNotificationsAsRead
} = require('../controllers/notificationController');

const { protect } = require('../middleware/authMiddleware');
const asyncHandler = require('../middleware/asyncHandler');

// GET USER NOTIFICATIONS
router.get(
    '/',
    protect,
    asyncHandler(getUserNotifications)
);

// GET UNREAD NOTIFICATION COUNT
router.get(
    '/unread-count',
    protect,
    asyncHandler(getUnreadNotificationCount)
);

// MARK ONE NOTIFICATION AS READ
router.patch(
    '/:id/read',
    protect,
    asyncHandler(markNotificationAsRead)
);

// MARK ALL NOTIFICATIONS AS READ
router.patch(
    '/read-all',
    protect,
    asyncHandler(markAllNotificationsAsRead)
);

module.exports = router;
