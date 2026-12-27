
const request = require('supertest');
const jwt = require('jsonwebtoken');

const app = require('../app');

const User = require('../models/User');
const Notification = require('../models/notification');

describe('Notification API Tests', () => {

    let user;
    let anotherUser;
    let token;
    let anotherToken;

    // CREATE TEST USERS AND AUTHENTICATION TOKENS
    beforeEach(async () => {
        await User.deleteMany({});
        await Notification.deleteMany({});

        user = await User.create({
            name: 'Test Patient',
            email: 'patient@test.com',
            password: 'password123',
            role: 'patient'
        });

        anotherUser = await User.create({
            name: 'Another Patient',
            email: 'another@test.com',
            password: 'password123',
            role: 'patient'
        });

        token = jwt.sign(
            { id: user._id },
            process.env.JWT_SECRET
        );

        anotherToken = jwt.sign(
            { id: anotherUser._id },
            process.env.JWT_SECRET
        );
    });


    // HELPER: CREATE NOTIFICATION
    const createNotification = async (recipient, data = {}) => {
        return await Notification.create({
            recipient,
            title: data.title || 'Appointment Update',
            message: data.message || 'Your appointment has been updated',
            type: data.type || 'System',
            isRead: data.isRead ?? false
        });
    };


    // ========================================
    // GET USER NOTIFICATIONS
    // ========================================

    describe('GET /notifications', () => {

        test('Should fetch notifications belonging to logged-in user', async () => {
            await createNotification(user._id);
            await createNotification(user._id);
            await createNotification(anotherUser._id);

            const res = await request(app)
                .get('/notifications')
                .set('Cookie', `token=${token}`);

            expect(res.statusCode).toBe(200);
            expect(res.body.success).toBe(true);
            expect(res.body.notifications).toHaveLength(2);

            res.body.notifications.forEach(notification => {
                expect(notification.recipient.toString())
                    .toBe(user._id.toString());
            });
        });


        test('Should return notifications in newest-first order', async () => {
            const first = await createNotification(user._id);
            const second = await createNotification(user._id);
            const third = await createNotification(user._id);

            // Set different creation dates
            await Notification.updateOne(
                { _id: first._id },
                { $set: { createdAt: new Date('2026-01-01') } }
            );

            await Notification.updateOne(
                { _id: second._id },
                { $set: { createdAt: new Date('2026-01-02') } }
            );

            await Notification.updateOne(
                { _id: third._id },
                { $set: { createdAt: new Date('2026-01-03') } }
            );

            const res = await request(app)
                .get('/notifications')
                .set('Cookie', `token=${token}`);

            expect(res.statusCode).toBe(200);

            expect(res.body.notifications[0]._id)
                .toBe(third._id.toString());

            expect(res.body.notifications[1]._id)
                .toBe(second._id.toString());

            expect(res.body.notifications[2]._id)
                .toBe(first._id.toString());
        });


        test('Should return maximum 50 notifications', async () => {
            const notifications = Array.from(
                { length: 55 },
                (_, index) => ({
                    recipient: user._id,
                    title: `Notification ${index}`,
                    message: `Message ${index}`
                })
            );

            await Notification.insertMany(notifications);

            const res = await request(app)
                .get('/notifications')
                .set('Cookie', `token=${token}`);

            expect(res.statusCode).toBe(200);
            expect(res.body.notifications).toHaveLength(50);
        });


        test('Should return empty array when user has no notifications', async () => {
            const res = await request(app)
                .get('/notifications')
                .set('Cookie', `token=${token}`);

            expect(res.statusCode).toBe(200);
            expect(res.body.notifications).toEqual([]);
        });


        test('Should reject request without authentication', async () => {
            const res = await request(app)
                .get('/notifications');

            expect(res.statusCode).toBe(401);
        });

    });


    // ========================================
    // GET UNREAD NOTIFICATION COUNT
    // ========================================

    describe('GET /notifications/unread-count', () => {

        test('Should return correct unread notification count', async () => {
            await createNotification(user._id);
            await createNotification(user._id);
            await createNotification(user._id, { isRead: true });

            await createNotification(anotherUser._id);

            const res = await request(app)
                .get('/notifications/unread-count')
                .set('Cookie', `token=${token}`);

            expect(res.statusCode).toBe(200);
            expect(res.body.success).toBe(true);
            expect(res.body.count).toBe(2);
        });


        test('Should return zero when there are no unread notifications', async () => {
            await createNotification(user._id, { isRead: true });

            const res = await request(app)
                .get('/notifications/unread-count')
                .set('Cookie', `token=${token}`);

            expect(res.statusCode).toBe(200);
            expect(res.body.count).toBe(0);
        });


        test('Should reject request without authentication', async () => {
            const res = await request(app)
                .get('/notifications/unread-count');

            expect(res.statusCode).toBe(401);
        });

    });


    // ========================================
    // MARK ONE NOTIFICATION AS READ
    // ========================================

    describe('PATCH /notifications/:id/read', () => {

        test('Should mark notification as read successfully', async () => {
            const notification = await createNotification(user._id);

            const res = await request(app)
                .patch(`/notifications/${notification._id}/read`)
                .set('Cookie', `token=${token}`);

            expect(res.statusCode).toBe(200);
            expect(res.body.success).toBe(true);
            expect(res.body.notification.isRead).toBe(true);

            const updatedNotification = await Notification.findById(
                notification._id
            );

            expect(updatedNotification.isRead).toBe(true);
        });


        test('Should reject invalid notification ID', async () => {
            const res = await request(app)
                .patch('/notifications/invalid-id/read')
                .set('Cookie', `token=${token}`);

            expect(res.statusCode).toBe(400);
            expect(res.body.message).toBe('Invalid notification ID');
        });


        test('Should return 404 when notification does not exist', async () => {
            const fakeId = '507f1f77bcf86cd799439011';

            const res = await request(app)
                .patch(`/notifications/${fakeId}/read`)
                .set('Cookie', `token=${token}`);

            expect(res.statusCode).toBe(404);
            expect(res.body.message).toBe('Notification not found');
        });


        test('Should not allow user to mark another user notification as read', async () => {
            const notification = await createNotification(
                anotherUser._id
            );

            const res = await request(app)
                .patch(`/notifications/${notification._id}/read`)
                .set('Cookie', `token=${token}`);

            expect(res.statusCode).toBe(404);

            const unchangedNotification = await Notification.findById(
                notification._id
            );

            expect(unchangedNotification.isRead).toBe(false);
        });


        test('Should reject request without authentication', async () => {
            const notification = await createNotification(user._id);

            const res = await request(app)
                .patch(`/notifications/${notification._id}/read`);

            expect(res.statusCode).toBe(401);
        });

    });


    // ========================================
    // MARK ALL NOTIFICATIONS AS READ
    // ========================================

    describe('PATCH /notifications/read-all', () => {

        test('Should mark all logged-in user notifications as read', async () => {
            await createNotification(user._id);
            await createNotification(user._id);
            await createNotification(user._id, { isRead: true });

            const res = await request(app)
                .patch('/notifications/read-all')
                .set('Cookie', `token=${token}`);

            expect(res.statusCode).toBe(200);
            expect(res.body.success).toBe(true);
            expect(res.body.message)
                .toBe('All notifications marked as read');

            const notifications = await Notification.find({
                recipient: user._id
            });

            notifications.forEach(notification => {
                expect(notification.isRead).toBe(true);
            });
        });


        test('Should not modify another user notifications', async () => {
            const notification = await createNotification(
                anotherUser._id
            );

            const res = await request(app)
                .patch('/notifications/read-all')
                .set('Cookie', `token=${token}`);

            expect(res.statusCode).toBe(200);

            const unchangedNotification = await Notification.findById(
                notification._id
            );

            expect(unchangedNotification.isRead).toBe(false);
        });


        test('Should successfully handle when user has no notifications', async () => {
            const res = await request(app)
                .patch('/notifications/read-all')
                .set('Cookie', `token=${token}`);

            expect(res.statusCode).toBe(200);
            expect(res.body.success).toBe(true);
        });


        test('Should reject request without authentication', async () => {
            const res = await request(app)
                .patch('/notifications/read-all');

            expect(res.statusCode).toBe(401);
        });

    });

});
