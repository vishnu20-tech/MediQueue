
const request = require('supertest');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');

const app = require('../app');

const User = require('../models/User');
const Doctor = require('../models/doctor');
const Schedule = require('../models/schedule');

describe('Schedule API Tests', () => {
    let doctor;
    let anotherDoctor;
    let doctorUser;
    let anotherDoctorUser;
    let patientUser;

    let doctorToken;
    let anotherDoctorToken;
    let patientToken;

    let schedule;

    const futureDate = () => {
        const date = new Date();
        date.setDate(date.getDate() + 10);
        return date.toISOString().split('T')[0];
    };

    const createToken = (user) => {
        return jwt.sign(
            { id: user._id },
            process.env.JWT_SECRET,
            { expiresIn: '1h' }
        );
    };

    const createSchedule = async (doctorId, data = {}) => {
        return Schedule.create({
            doctorId,
            date: new Date(futureDate() + 'T00:00:00'),
            startTime: '09:00',
            endTime: '10:00',
            maxAppointments: 10,
            ...data
        });
    };

    beforeEach(async () => {
        await User.deleteMany({});
        await Doctor.deleteMany({});
        await Schedule.deleteMany({});

        doctor = await Doctor.create({
            name: 'Doctor One',
            specialization: 'Cardiology',
            department: 'Heart',
            experience: 5,
            consultationFee: 500
        });

        anotherDoctor = await Doctor.create({
            name: 'Doctor Two',
            specialization: 'Neurology',
            department: 'Brain',
            experience: 8,
            consultationFee: 700
        });

        doctorUser = await User.create({
            name: 'Doctor One',
            email: 'doctor1@test.com',
            password: 'password123',
            role: 'doctor',
            doctorProfile: doctor._id
        });

        anotherDoctorUser = await User.create({
            name: 'Doctor Two',
            email: 'doctor2@test.com',
            password: 'password123',
            role: 'doctor',
            doctorProfile: anotherDoctor._id
        });

        patientUser = await User.create({
            name: 'Patient One',
            email: 'patient@test.com',
            password: 'password123',
            role: 'patient'
        });

        doctorToken = createToken(doctorUser);
        anotherDoctorToken = createToken(anotherDoctorUser);
        patientToken = createToken(patientUser);

        schedule = null;
    });

    // =====================================
    // ADD DOCTOR SCHEDULE
    // =====================================

    describe('POST /doctor/schedules', () => {

        const validSchedule = () => ({
            date: futureDate(),
            startTime: '09:00',
            endTime: '10:00',
            maxAppointments: 10
        });

        test('Should create doctor availability successfully', async () => {
            const response = await request(app)
                .post('/doctor/schedules')
                .set('Cookie', `token=${doctorToken}`)
                .send(validSchedule());

            expect(response.status).toBe(201);
            expect(response.body.message).toBe(
                'Availability added successfully'
            );
            expect(response.body.schedule.doctorId).toBe(
                doctor._id.toString()
            );

            const savedSchedule = await Schedule.findById(
                response.body.schedule._id
            );

            expect(savedSchedule).not.toBeNull();
            expect(savedSchedule.maxAppointments).toBe(10);
            expect(savedSchedule.bookedCount).toBe(0);
            expect(savedSchedule.isActive).toBe(true);
        });

        test('Should reject request without authentication', async () => {
            const response = await request(app)
                .post('/doctor/schedules')
                .send(validSchedule());

            expect(response.status).toBe(401);
        });

        test('Should reject patient access', async () => {
            const response = await request(app)
                .post('/doctor/schedules')
                .set('Cookie', `token=${patientToken}`)
                .send(validSchedule());

            expect(response.status).toBe(403);
        });

        test('Should reject missing fields', async () => {
            const response = await request(app)
                .post('/doctor/schedules')
                .set('Cookie', `token=${doctorToken}`)
                .send({
                    date: futureDate(),
                    startTime: '09:00'
                });

            expect(response.status).toBe(400);
            expect(response.body.message).toBe('All fields are required');
        });

        test('Should reject invalid date', async () => {
            const response = await request(app)
                .post('/doctor/schedules')
                .set('Cookie', `token=${doctorToken}`)
                .send({
                    ...validSchedule(),
                    date: 'invalid-date'
                });

            expect(response.status).toBe(400);
            expect(response.body.message).toBe('Invalid date');
        });

        test('Should reject past date', async () => {
            const pastDate = new Date();
            pastDate.setDate(pastDate.getDate() - 2);

            const response = await request(app)
                .post('/doctor/schedules')
                .set('Cookie', `token=${doctorToken}`)
                .send({
                    ...validSchedule(),
                    date: pastDate.toISOString().split('T')[0]
                });

            expect(response.status).toBe(400);
            expect(response.body.message).toBe(
                'Cannot select a past date'
            );
        });

        test('Should reject invalid time format', async () => {
            const response = await request(app)
                .post('/doctor/schedules')
                .set('Cookie', `token=${doctorToken}`)
                .send({
                    ...validSchedule(),
                    startTime: '25:00'
                });

            expect(response.status).toBe(400);
            expect(response.body.message).toBe(
                'Please provide valid start and end times'
            );
        });

        test('Should reject start time greater than end time', async () => {
            const response = await request(app)
                .post('/doctor/schedules')
                .set('Cookie', `token=${doctorToken}`)
                .send({
                    ...validSchedule(),
                    startTime: '11:00',
                    endTime: '10:00'
                });

            expect(response.status).toBe(400);
        });

        test('Should reject invalid maximum appointments', async () => {
            const response = await request(app)
                .post('/doctor/schedules')
                .set('Cookie', `token=${doctorToken}`)
                .send({
                    ...validSchedule(),
                    maxAppointments: 0
                });

            expect(response.status).toBe(400);
            expect(response.body.message).toBe(
                'Invalid maximum appointments'
            );
        });

        test('Should reject overlapping schedules', async () => {
            await createSchedule(doctor._id);

            const response = await request(app)
                .post('/doctor/schedules')
                .set('Cookie', `token=${doctorToken}`)
                .send({
                    ...validSchedule(),
                    startTime: '09:30',
                    endTime: '10:30'
                });

            expect(response.status).toBe(409);
            expect(response.body.message).toBe(
                'Schedule overlaps with existing availability'
            );
        });

        test('Should allow non-overlapping schedules', async () => {
            await createSchedule(doctor._id);

            const response = await request(app)
                .post('/doctor/schedules')
                .set('Cookie', `token=${doctorToken}`)
                .send({
                    ...validSchedule(),
                    startTime: '10:00',
                    endTime: '11:00'
                });

            expect(response.status).toBe(201);
        });

        test('Should allow another doctor to create the same time slot', async () => {
            await createSchedule(doctor._id);

            const response = await request(app)
                .post('/doctor/schedules')
                .set('Cookie', `token=${anotherDoctorToken}`)
                .send(validSchedule());

            expect(response.status).toBe(201);
        });
    });

    // =====================================
    // GET DOCTOR SCHEDULES
    // =====================================

    describe('GET /doctor/schedules', () => {

        test('Should return logged-in doctor schedules', async () => {
            await createSchedule(doctor._id);
            await createSchedule(doctor._id, {
                startTime: '11:00',
                endTime: '12:00'
            });

            await createSchedule(anotherDoctor._id);

            const response = await request(app)
                .get('/doctor/schedules')
                .set('Cookie', `token=${doctorToken}`);

            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            expect(response.body.schedules).toHaveLength(2);

            response.body.schedules.forEach(item => {
                expect(item.doctorId).toBe(doctor._id.toString());
            });
        });

        test('Should reject unauthenticated request', async () => {
            const response = await request(app)
                .get('/doctor/schedules');

            expect(response.status).toBe(401);
        });

        test('Should reject patient access', async () => {
            const response = await request(app)
                .get('/doctor/schedules')
                .set('Cookie', `token=${patientToken}`);

            expect(response.status).toBe(403);
        });
    });

    // =====================================
    // DEACTIVATE SCHEDULE
    // =====================================

    describe('PATCH /doctor/schedules/:id', () => {

        beforeEach(async () => {
            schedule = await createSchedule(doctor._id);
        });

        test('Should deactivate schedule successfully', async () => {
            const response = await request(app)
                .patch(`/doctor/schedules/${schedule._id}`)
                .set('Cookie', `token=${doctorToken}`);

            expect(response.status).toBe(200);
            expect(response.body.message).toBe(
                'Availability deactivated successfully'
            );
            expect(response.body.schedule.isActive).toBe(false);
        });

        test('Should reject schedule with bookings', async () => {
            schedule.bookedCount = 2;
            await schedule.save();

            const response = await request(app)
                .patch(`/doctor/schedules/${schedule._id}`)
                .set('Cookie', `token=${doctorToken}`);

            expect(response.status).toBe(400);
            expect(response.body.message).toBe(
                'Cannot deactivate a schedule with bookings'
            );
        });

        test('Should reject another doctor schedule', async () => {
            const response = await request(app)
                .patch(`/doctor/schedules/${schedule._id}`)
                .set('Cookie', `token=${anotherDoctorToken}`);

            expect(response.status).toBe(404);
        });

        test('Should return 404 for nonexistent schedule', async () => {
            const fakeId = new mongoose.Types.ObjectId();

            const response = await request(app)
                .patch(`/doctor/schedules/${fakeId}`)
                .set('Cookie', `token=${doctorToken}`);

            expect(response.status).toBe(404);
        });
    });

    // =====================================
    // DELETE SCHEDULE
    // =====================================

    describe('DELETE /doctor/schedules/:id', () => {

        beforeEach(async () => {
            schedule = await createSchedule(doctor._id);
        });

        test('Should delete schedule successfully', async () => {
            const response = await request(app)
                .delete(`/doctor/schedules/${schedule._id}`)
                .set('Cookie', `token=${doctorToken}`);

            expect(response.status).toBe(200);
            expect(response.body.message).toBe(
                'Schedule deleted successfully'
            );

            const deletedSchedule = await Schedule.findById(schedule._id);
            expect(deletedSchedule).toBeNull();
        });

        test('Should reject deleting schedule with bookings', async () => {
            schedule.bookedCount = 1;
            await schedule.save();

            const response = await request(app)
                .delete(`/doctor/schedules/${schedule._id}`)
                .set('Cookie', `token=${doctorToken}`);

            expect(response.status).toBe(400);
            expect(response.body.message).toBe(
                'Cannot delete a schedule with bookings'
            );
        });

        test('Should reject deleting another doctor schedule', async () => {
            const response = await request(app)
                .delete(`/doctor/schedules/${schedule._id}`)
                .set('Cookie', `token=${anotherDoctorToken}`);

            expect(response.status).toBe(404);
        });

        test('Should reject unauthenticated request', async () => {
            const response = await request(app)
                .delete(`/doctor/schedules/${schedule._id}`);

            expect(response.status).toBe(401);
        });
    });

    // =====================================
    // PUBLIC DOCTOR SCHEDULES
    // =====================================

    describe('GET /doctors/:doctorId/schedules', () => {

        test('Should return active schedules for a doctor', async () => {
            await createSchedule(doctor._id);
            await createSchedule(doctor._id, {
                startTime: '11:00',
                endTime: '12:00',
                isActive: false
            });

            const response = await request(app)
                .get(`/doctors/${doctor._id}/schedules`);

            expect(response.status).toBe(200);
            expect(response.body.schedules).toHaveLength(1);
            expect(response.body.schedules[0].isActive).toBe(true);
        });

        test('Should reject invalid doctor ID', async () => {
            const response = await request(app)
                .get('/doctors/invalid-id/schedules');

            expect(response.status).toBe(400);
            expect(response.body.message).toBe('Invalid doctor ID');
        });

        test('Should return empty array when doctor has no schedules', async () => {
            const response = await request(app)
                .get(`/doctors/${anotherDoctor._id}/schedules`);

            expect(response.status).toBe(200);
            expect(response.body.schedules).toEqual([]);
        });
    });
});
