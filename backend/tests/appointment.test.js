
const request = require('supertest');
const jwt = require('jsonwebtoken');

// Mock notifications so tests don't depend on Socket.IO
jest.mock('../utils/sendNotification', () =>
    jest.fn().mockResolvedValue(null)
);

const app = require('../app');

const User = require('../models/User');
const Doctor = require('../models/doctor');
const Schedule = require('../models/schedule');
const Appointment = require('../models/appointment');

let patientToken;
let adminToken;
let doctorToken;

let patient;
let admin;
let doctor;
let schedule;

const createFutureDate = () => {
    const date = new Date();
    date.setDate(date.getDate() + 2);
    date.setHours(12, 0, 0, 0);
    return date;
};

// Create test data before every test
beforeEach(async () => {
    await Promise.all([
        User.deleteMany({}),
        Doctor.deleteMany({}),
        Schedule.deleteMany({}),
        Appointment.deleteMany({})
    ]);

    doctor = await Doctor.create({
        name: 'Dr. John Smith',
        specialization: 'Cardiology',
        department: 'Heart Care',
        experience: 10,
        consultationFee: 500
    });

    patient = await User.create({
        name: 'Test Patient',
        email: 'patient@test.com',
        password: 'password123',
        role: 'patient'
    });

    admin = await User.create({
        name: 'Test Admin',
        email: 'admin@test.com',
        password: 'password123',
        role: 'admin'
    });

    const doctorUser = await User.create({
        name: doctor.name,
        email: 'doctor@test.com',
        password: 'password123',
        role: 'doctor',
        doctorProfile: doctor._id
    });

    patientToken = jwt.sign(
        { id: patient._id },
        process.env.JWT_SECRET
    );

    adminToken = jwt.sign(
        { id: admin._id },
        process.env.JWT_SECRET
    );

    doctorToken = jwt.sign(
        { id: doctorUser._id },
        process.env.JWT_SECRET
    );

    schedule = await Schedule.create({
        doctorId: doctor._id,
        date: createFutureDate(),
        startTime: '10:00 AM',
        endTime: '11:00 AM',
        maxAppointments: 3
    });
});

describe('Appointment API Tests', () => {

    // 1. Successful appointment booking
    test('Should book an appointment successfully', async () => {
        const response = await request(app)
            .post('/appointments')
            .set('Cookie', `token=${patientToken}`)
            .send({
                doctorId: doctor._id,
                scheduleId: schedule._id,
                reason: 'Regular checkup'
            });

        expect(response.statusCode).toBe(201);
        expect(response.body.success).toBe(true);
        expect(response.body.appointment.status).toBe('Pending');
        expect(response.body.appointment.queueStatus).toBe('Waiting');
        expect(response.body.appointment.tokenNumber).toBe(1);

        const updatedSchedule = await Schedule.findById(schedule._id);

        expect(updatedSchedule.bookedCount).toBe(1);
        expect(updatedSchedule.lastIssuedToken).toBe(1);
    });


    // 2. Reject booking without authentication
    test('Should reject booking without authentication', async () => {
        const response = await request(app)
            .post('/appointments')
            .send({
                doctorId: doctor._id,
                scheduleId: schedule._id
            });

        expect(response.statusCode).toBe(401);
    });


    // 3. Reject booking by admin
    test('Should reject appointment booking by admin', async () => {
        const response = await request(app)
            .post('/appointments')
            .set('Cookie', `token=${adminToken}`)
            .send({
                doctorId: doctor._id,
                scheduleId: schedule._id
            });

        expect(response.statusCode).toBe(403);
    });


    // 4. Invalid doctor ID
    test('Should reject booking with invalid doctor ID', async () => {
        const response = await request(app)
            .post('/appointments')
            .set('Cookie', `token=${patientToken}`)
            .send({
                doctorId: 'invalid-id',
                scheduleId: schedule._id
            });

        expect(response.statusCode).toBe(400);
    });


    // 5. Doctor not found
    test('Should reject booking when doctor does not exist', async () => {
        const response = await request(app)
            .post('/appointments')
            .set('Cookie', `token=${patientToken}`)
            .send({
                doctorId: '507f1f77bcf86cd799439011',
                scheduleId: schedule._id
            });

        expect(response.statusCode).toBe(404);
    });


    // 6. Schedule not found
    test('Should reject booking when schedule does not exist', async () => {
        const response = await request(app)
            .post('/appointments')
            .set('Cookie', `token=${patientToken}`)
            .send({
                doctorId: doctor._id,
                scheduleId: '507f1f77bcf86cd799439011'
            });

        expect(response.statusCode).toBe(404);
    });


    // 7. Reject inactive schedule
    test('Should reject booking on inactive schedule', async () => {
        schedule.isActive = false;
        await schedule.save();

        const response = await request(app)
            .post('/appointments')
            .set('Cookie', `token=${patientToken}`)
            .send({
                doctorId: doctor._id,
                scheduleId: schedule._id
            });

        expect(response.statusCode).toBe(404);
    });


    // 8. Prevent overbooking
    test('Should reject booking when schedule is fully booked', async () => {
        schedule.maxAppointments = 1;
        await schedule.save();

        await request(app)
            .post('/appointments')
            .set('Cookie', `token=${patientToken}`)
            .send({
                doctorId: doctor._id,
                scheduleId: schedule._id
            });

        const secondPatient = await User.create({
            name: 'Second Patient',
            email: 'second@test.com',
            password: 'password123',
            role: 'patient'
        });

        const secondToken = jwt.sign(
            { id: secondPatient._id },
            process.env.JWT_SECRET
        );

        const response = await request(app)
            .post('/appointments')
            .set('Cookie', `token=${secondToken}`)
            .send({
                doctorId: doctor._id,
                scheduleId: schedule._id
            });

        expect(response.statusCode).toBe(409);
        expect(response.body.success).toBe(false);

        const updatedSchedule = await Schedule.findById(schedule._id);

        expect(updatedSchedule.bookedCount).toBe(1);
    });


    // 9. Generate different tokens
    test('Should generate sequential token numbers', async () => {
        const first = await request(app)
            .post('/appointments')
            .set('Cookie', `token=${patientToken}`)
            .send({
                doctorId: doctor._id,
                scheduleId: schedule._id
            });

        const secondPatient = await User.create({
            name: 'Second Patient',
            email: 'second@test.com',
            password: 'password123',
            role: 'patient'
        });

        const secondToken = jwt.sign(
            { id: secondPatient._id },
            process.env.JWT_SECRET
        );

        const second = await request(app)
            .post('/appointments')
            .set('Cookie', `token=${secondToken}`)
            .send({
                doctorId: doctor._id,
                scheduleId: schedule._id
            });

        expect(first.body.appointment.tokenNumber).toBe(1);
        expect(second.body.appointment.tokenNumber).toBe(2);
    });


    // 10. Patient can view own appointments
    test('Should return patient appointments', async () => {
        await request(app)
            .post('/appointments')
            .set('Cookie', `token=${patientToken}`)
            .send({
                doctorId: doctor._id,
                scheduleId: schedule._id
            });

        const response = await request(app)
            .get('/patient/appointments')
            .set('Cookie', `token=${patientToken}`);

        expect(response.statusCode).toBe(200);
        expect(response.body.appointments.length).toBe(1);
    });


    // 11. Patient cancellation
    test('Should allow patient to cancel own appointment', async () => {
        const booking = await request(app)
            .post('/appointments')
            .set('Cookie', `token=${patientToken}`)
            .send({
                doctorId: doctor._id,
                scheduleId: schedule._id
            });

        const appointmentId = booking.body.appointment._id;

        const response = await request(app)
            .patch(`/patient/appointments/${appointmentId}/cancel`)
            .set('Cookie', `token=${patientToken}`);

        expect(response.statusCode).toBe(200);
        expect(response.body.appointment.status).toBe('Cancelled');
        expect(response.body.appointment.queueStatus).toBe('Skipped');

        const updatedSchedule = await Schedule.findById(schedule._id);

        expect(updatedSchedule.bookedCount).toBe(0);
    });


    // 12. Patient cannot cancel another patient's appointment
    test('Should prevent patient from cancelling another patient appointment', async () => {
        const booking = await request(app)
            .post('/appointments')
            .set('Cookie', `token=${patientToken}`)
            .send({
                doctorId: doctor._id,
                scheduleId: schedule._id
            });

        const secondPatient = await User.create({
            name: 'Second Patient',
            email: 'second@test.com',
            password: 'password123',
            role: 'patient'
        });

        const secondToken = jwt.sign(
            { id: secondPatient._id },
            process.env.JWT_SECRET
        );

        const response = await request(app)
            .patch(`/patient/appointments/${booking.body.appointment._id}/cancel`)
            .set('Cookie', `token=${secondToken}`);

        expect(response.statusCode).toBe(404);
    });


    // 13. Admin can view all appointments
    test('Should allow admin to view all appointments', async () => {
        const response = await request(app)
            .get('/admin/appointments')
            .set('Cookie', `token=${adminToken}`);

        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
    });


    // 14. Patient cannot view all appointments
    test('Should prevent patient from viewing all appointments', async () => {
        const response = await request(app)
            .get('/admin/appointments')
            .set('Cookie', `token=${patientToken}`);

        expect(response.statusCode).toBe(403);
    });


    // 15. Invalid appointment status filter
    test('Should reject invalid appointment status filter', async () => {
        const response = await request(app)
            .get('/admin/appointments')
            .set('Cookie', `token=${adminToken}`)
            .query({ status: 'Unknown' });

        expect(response.statusCode).toBe(400);
    });


    // 16. Doctor can view own appointments
    test('Should allow doctor to view own appointments', async () => {
        const response = await request(app)
            .get('/doctor/appointments')
            .set('Cookie', `token=${doctorToken}`);

        expect(response.statusCode).toBe(200);
        expect(response.body.appointments).toBeDefined();
    });


    // 17. Doctor can confirm appointment
    test('Should allow doctor to confirm appointment', async () => {
        const booking = await request(app)
            .post('/appointments')
            .set('Cookie', `token=${patientToken}`)
            .send({
                doctorId: doctor._id,
                scheduleId: schedule._id
            });

        const response = await request(app)
            .patch(`/doctor/appointments/${booking.body.appointment._id}/status`)
            .set('Cookie', `token=${doctorToken}`)
            .send({ status: 'Confirmed' });

        expect(response.statusCode).toBe(200);
        expect(response.body.appointment.status).toBe('Confirmed');
    });


    // 18. Doctor can complete confirmed appointment
    test('Should allow doctor to complete confirmed appointment', async () => {
        const booking = await request(app)
            .post('/appointments')
            .set('Cookie', `token=${patientToken}`)
            .send({
                doctorId: doctor._id,
                scheduleId: schedule._id
            });

        const appointmentId = booking.body.appointment._id;

        await request(app)
            .patch(`/doctor/appointments/${appointmentId}/status`)
            .set('Cookie', `token=${doctorToken}`)
            .send({ status: 'Confirmed' });

        const response = await request(app)
            .patch(`/doctor/appointments/${appointmentId}/status`)
            .set('Cookie', `token=${doctorToken}`)
            .send({ status: 'Completed' });

        expect(response.statusCode).toBe(200);
        expect(response.body.appointment.status).toBe('Completed');
        expect(response.body.appointment.queueStatus).toBe('Served');
    });


    // 19. Reject invalid doctor appointment status
    test('Should reject invalid appointment status update', async () => {
        const response = await request(app)
            .patch('/doctor/appointments/507f1f77bcf86cd799439011/status')
            .set('Cookie', `token=${doctorToken}`)
            .send({ status: 'Unknown' });

        expect(response.statusCode).toBe(400);
    });


    // 20. Patient cannot update appointment status
    test('Should prevent patient from updating appointment status', async () => {
        const response = await request(app)
            .patch('/doctor/appointments/507f1f77bcf86cd799439011/status')
            .set('Cookie', `token=${patientToken}`)
            .send({ status: 'Confirmed' });

        expect(response.statusCode).toBe(403);
    });


    // 21. Admin can cancel appointment
    test('Should allow admin to cancel appointment', async () => {
        const booking = await request(app)
            .post('/appointments')
            .set('Cookie', `token=${patientToken}`)
            .send({
                doctorId: doctor._id,
                scheduleId: schedule._id
            });

        const response = await request(app)
            .patch(`/admin/appointments/${booking.body.appointment._id}/cancel`)
            .set('Cookie', `token=${adminToken}`);

        expect(response.statusCode).toBe(200);
        expect(response.body.appointment.status).toBe('Cancelled');

        const updatedSchedule = await Schedule.findById(schedule._id);

        expect(updatedSchedule.bookedCount).toBe(0);
    });


    // 22. Reject invalid cancellation ID
    test('Should reject invalid appointment cancellation ID', async () => {
        const response = await request(app)
            .patch('/patient/appointments/invalid-id/cancel')
            .set('Cookie', `token=${patientToken}`);

        expect(response.statusCode).toBe(400);
    });

});
