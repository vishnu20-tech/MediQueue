
const request = require('supertest');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');

const app = require('../app');

const User = require('../models/User');
const Doctor = require('../models/doctor');
const Schedule = require('../models/schedule');
const Appointment = require('../models/appointment');

jest.mock('../utils/sendNotification', () =>
    jest.fn().mockResolvedValue(null)
);

describe('Queue API Tests', () => {
    let doctor;
    let anotherDoctor;
    let doctorUser;
    let anotherDoctorUser;
    let patient;
    let anotherPatient;

    let doctorToken;
    let anotherDoctorToken;
    let patientToken;
    let anotherPatientToken;

    let schedule;

    const createToken = (user) =>
        jwt.sign(
            { id: user._id },
            process.env.JWT_SECRET,
            { expiresIn: '1h' }
        );

    const createSchedule = async (doctorId, data = {}) => {
        return Schedule.create({
            doctorId,
            date: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
            startTime: '09:00',
            endTime: '12:00',
            maxAppointments: 10,
            bookedCount: 0,
            lastIssuedToken: 0,
            currentServingToken: 0,
            ...data
        });
    };

    const createAppointment = async (
        patientId,
        doctorId,
        scheduleId,
        data = {}
    ) => {
        return Appointment.create({
            patient: patientId,
            doctor: doctorId,
            schedule: scheduleId,
            appointmentDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
            appointmentTime: '09:00',
            tokenNumber: 1,
            status: 'Confirmed',
            queueStatus: 'Waiting',
            ...data
        });
    };

    beforeEach(async () => {
        await Appointment.deleteMany({});
        await Schedule.deleteMany({});
        await User.deleteMany({});
        await Doctor.deleteMany({});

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

        patient = await User.create({
            name: 'Patient One',
            email: 'patient1@test.com',
            password: 'password123',
            role: 'patient'
        });

        anotherPatient = await User.create({
            name: 'Patient Two',
            email: 'patient2@test.com',
            password: 'password123',
            role: 'patient'
        });

        doctorToken = createToken(doctorUser);
        anotherDoctorToken = createToken(anotherDoctorUser);
        patientToken = createToken(patient);
        anotherPatientToken = createToken(anotherPatient);

        schedule = await createSchedule(doctor._id);
    });

    // =====================================
    // GET DOCTOR QUEUE
    // =====================================

    describe('GET /doctor/queue/:scheduleId', () => {
        test('Should return doctor queue with waiting and serving patients', async () => {
            const serving = await createAppointment(
                patient._id,
                doctor._id,
                schedule._id,
                {
                    tokenNumber: 1,
                    queueStatus: 'Serving'
                }
            );

            await createAppointment(
                anotherPatient._id,
                doctor._id,
                schedule._id,
                {
                    tokenNumber: 2,
                    queueStatus: 'Waiting'
                }
            );

            const response = await request(app)
                .get(`/doctor/queue/${schedule._id}`)
                .set('Cookie', `token=${doctorToken}`);

            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            expect(response.body.currentPatient._id).toBe(
                serving._id.toString()
            );
            expect(response.body.waitingPatients).toHaveLength(1);
            expect(response.body.totalWaiting).toBe(1);
        });

        test('Should sort waiting patients by token number', async () => {
            await createAppointment(
                patient._id,
                doctor._id,
                schedule._id,
                { tokenNumber: 3 }
            );

            await createAppointment(
                anotherPatient._id,
                doctor._id,
                schedule._id,
                { tokenNumber: 1 }
            );

            const response = await request(app)
                .get(`/doctor/queue/${schedule._id}`)
                .set('Cookie', `token=${doctorToken}`);

            expect(response.status).toBe(200);
            expect(response.body.waitingPatients[0].tokenNumber).toBe(1);
            expect(response.body.waitingPatients[1].tokenNumber).toBe(3);
        });

        test('Should reject invalid schedule ID', async () => {
            const response = await request(app)
                .get('/doctor/queue/invalid-id')
                .set('Cookie', `token=${doctorToken}`);

            expect(response.status).toBe(400);
            expect(response.body.message).toBe('Invalid schedule ID');
        });

        test('Should reject another doctor schedule', async () => {
            const response = await request(app)
                .get(`/doctor/queue/${schedule._id}`)
                .set('Cookie', `token=${anotherDoctorToken}`);

            expect(response.status).toBe(404);
        });

        test('Should reject patient access', async () => {
            const response = await request(app)
                .get(`/doctor/queue/${schedule._id}`)
                .set('Cookie', `token=${patientToken}`);

            expect(response.status).toBe(403);
        });

        test('Should reject unauthenticated request', async () => {
            const response = await request(app)
                .get(`/doctor/queue/${schedule._id}`);

            expect(response.status).toBe(401);
        });
    });

    // =====================================
    // CALL NEXT PATIENT
    // =====================================

    describe('POST /doctor/queue/:scheduleId/next', () => {
        test('Should call the first waiting patient', async () => {
            const firstPatient = await createAppointment(
                patient._id,
                doctor._id,
                schedule._id,
                { tokenNumber: 1 }
            );

            await createAppointment(
                anotherPatient._id,
                doctor._id,
                schedule._id,
                { tokenNumber: 2 }
            );

            const response = await request(app)
                .post(`/doctor/queue/${schedule._id}/next`)
                .set('Cookie', `token=${doctorToken}`);

            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            expect(response.body.message).toBe(
                'Next patient called successfully'
            );

            expect(response.body.appointment._id).toBe(
                firstPatient._id.toString()
            );

            expect(response.body.appointment.queueStatus).toBe('Serving');

            const updated = await Appointment.findById(firstPatient._id);
            expect(updated.queueStatus).toBe('Serving');
            expect(updated.calledAt).not.toBeNull();

            const updatedSchedule = await Schedule.findById(schedule._id);
            expect(updatedSchedule.currentServingToken).toBe(1);
        });

        test('Should reject invalid schedule ID', async () => {
            const response = await request(app)
                .post('/doctor/queue/invalid-id/next')
                .set('Cookie', `token=${doctorToken}`);

            expect(response.status).toBe(400);
        });

        test('Should reject another doctor schedule', async () => {
            const response = await request(app)
                .post(`/doctor/queue/${schedule._id}/next`)
                .set('Cookie', `token=${anotherDoctorToken}`);

            expect(response.status).toBe(404);
        });

        test('Should reject when another patient is already serving', async () => {
            await createAppointment(
                patient._id,
                doctor._id,
                schedule._id,
                { queueStatus: 'Serving' }
            );

            const response = await request(app)
                .post(`/doctor/queue/${schedule._id}/next`)
                .set('Cookie', `token=${doctorToken}`);

            expect(response.status).toBe(409);
            expect(response.body.message).toBe(
                'Complete or skip the current patient first'
            );
        });

        test('Should return 404 when no patients are waiting', async () => {
            const response = await request(app)
                .post(`/doctor/queue/${schedule._id}/next`)
                .set('Cookie', `token=${doctorToken}`);

            expect(response.status).toBe(404);
            expect(response.body.message).toBe('No patients are waiting');
        });

        test('Should reject patient access', async () => {
            const response = await request(app)
                .post(`/doctor/queue/${schedule._id}/next`)
                .set('Cookie', `token=${patientToken}`);

            expect(response.status).toBe(403);
        });
    });

    // =====================================
    // COMPLETE PATIENT
    // =====================================

    describe('PATCH /doctor/queue/:appointmentId/complete', () => {
        let servingAppointment;

        beforeEach(async () => {
            servingAppointment = await createAppointment(
                patient._id,
                doctor._id,
                schedule._id,
                { queueStatus: 'Serving' }
            );
        });

        test('Should complete current patient successfully', async () => {
            const response = await request(app)
                .patch(
                    `/doctor/queue/${servingAppointment._id}/complete`
                )
                .set('Cookie', `token=${doctorToken}`);

            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            expect(response.body.appointment.status).toBe('Completed');
            expect(response.body.appointment.queueStatus).toBe('Served');

            const updated = await Appointment.findById(
                servingAppointment._id
            );

            expect(updated.status).toBe('Completed');
            expect(updated.queueStatus).toBe('Served');
            expect(updated.servedAt).not.toBeNull();
        });

        test('Should reject invalid appointment ID', async () => {
            const response = await request(app)
                .patch('/doctor/queue/invalid-id/complete')
                .set('Cookie', `token=${doctorToken}`);

            expect(response.status).toBe(400);
        });

        test('Should reject another doctor appointment', async () => {
            const response = await request(app)
                .patch(
                    `/doctor/queue/${servingAppointment._id}/complete`
                )
                .set('Cookie', `token=${anotherDoctorToken}`);

            expect(response.status).toBe(404);
        });

        test('Should reject appointment that is not serving', async () => {
            servingAppointment.queueStatus = 'Waiting';
            await servingAppointment.save();

            const response = await request(app)
                .patch(
                    `/doctor/queue/${servingAppointment._id}/complete`
                )
                .set('Cookie', `token=${doctorToken}`);

            expect(response.status).toBe(404);
        });

        test('Should reject patient access', async () => {
            const response = await request(app)
                .patch(
                    `/doctor/queue/${servingAppointment._id}/complete`
                )
                .set('Cookie', `token=${patientToken}`);

            expect(response.status).toBe(403);
        });
    });

    // =====================================
    // SKIP PATIENT
    // =====================================

    describe('PATCH /doctor/queue/:appointmentId/skip', () => {
        let servingAppointment;

        beforeEach(async () => {
            schedule.bookedCount = 1;
            await schedule.save();

            servingAppointment = await createAppointment(
                patient._id,
                doctor._id,
                schedule._id,
                { queueStatus: 'Serving' }
            );
        });

        test('Should skip patient and release schedule capacity', async () => {
            const response = await request(app)
                .patch(`/doctor/queue/${servingAppointment._id}/skip`)
                .set('Cookie', `token=${doctorToken}`);

            expect(response.status).toBe(200);
            expect(response.body.appointment.status).toBe('Cancelled');
            expect(response.body.appointment.queueStatus).toBe('Skipped');

            const updated = await Appointment.findById(
                servingAppointment._id
            );

            expect(updated.status).toBe('Cancelled');
            expect(updated.queueStatus).toBe('Skipped');

            const updatedSchedule = await Schedule.findById(schedule._id);
            expect(updatedSchedule.bookedCount).toBe(0);
        });

        test('Should reject invalid appointment ID', async () => {
            const response = await request(app)
                .patch('/doctor/queue/invalid-id/skip')
                .set('Cookie', `token=${doctorToken}`);

            expect(response.status).toBe(400);
        });

        test('Should reject another doctor appointment', async () => {
            const response = await request(app)
                .patch(`/doctor/queue/${servingAppointment._id}/skip`)
                .set('Cookie', `token=${anotherDoctorToken}`);

            expect(response.status).toBe(404);
        });

        test('Should reject appointment that is not serving', async () => {
            servingAppointment.queueStatus = 'Waiting';
            await servingAppointment.save();

            const response = await request(app)
                .patch(`/doctor/queue/${servingAppointment._id}/skip`)
                .set('Cookie', `token=${doctorToken}`);

            expect(response.status).toBe(404);
        });

        test('Should reject when schedule capacity cannot be released', async () => {
            schedule.bookedCount = 0;
            await schedule.save();

            const response = await request(app)
                .patch(`/doctor/queue/${servingAppointment._id}/skip`)
                .set('Cookie', `token=${doctorToken}`);

            expect(response.status).toBe(409);

            const updated = await Appointment.findById(
                servingAppointment._id
            );

            expect(updated.status).toBe('Confirmed');
            expect(updated.queueStatus).toBe('Serving');
        });
    });

    // =====================================
    // PATIENT QUEUE STATUS
    // =====================================

    describe('GET /patient/queue/:appointmentId', () => {
        let patientAppointment;

        beforeEach(async () => {
            patientAppointment = await createAppointment(
                patient._id,
                doctor._id,
                schedule._id,
                { tokenNumber: 3 }
            );

            await createAppointment(
                anotherPatient._id,
                doctor._id,
                schedule._id,
                {
                    tokenNumber: 1,
                    queueStatus: 'Waiting'
                }
            );

            await createAppointment(
                anotherPatient._id,
                doctor._id,
                schedule._id,
                {
                    tokenNumber: 2,
                    queueStatus: 'Serving'
                }
            );
        });

        test('Should return patient queue status and estimated waiting time', async () => {
            const response = await request(app)
                .get(`/patient/queue/${patientAppointment._id}`)
                .set('Cookie', `token=${patientToken}`);

            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);

            expect(response.body.queue.tokenNumber).toBe(3);
            expect(response.body.queue.currentServingToken).toBe(2);
            expect(response.body.queue.patientsAhead).toBe(1);
            expect(response.body.queue.estimatedWaitMinutes).toBe(20);
            expect(response.body.queue.queueStatus).toBe('Waiting');
        });

        test('Should reject another patient appointment', async () => {
            const response = await request(app)
                .get(`/patient/queue/${patientAppointment._id}`)
                .set('Cookie', `token=${anotherPatientToken}`);

            expect(response.status).toBe(404);
        });

        test('Should reject invalid appointment ID', async () => {
            const response = await request(app)
                .get('/patient/queue/invalid-id')
                .set('Cookie', `token=${patientToken}`);

            expect(response.status).toBe(400);
        });

        test('Should reject doctor access', async () => {
            const response = await request(app)
                .get(`/patient/queue/${patientAppointment._id}`)
                .set('Cookie', `token=${doctorToken}`);

            expect(response.status).toBe(403);
        });

        test('Should reject unauthenticated request', async () => {
            const response = await request(app)
                .get(`/patient/queue/${patientAppointment._id}`);

            expect(response.status).toBe(401);
        });

        test('Should return zero waiting time for serving patient', async () => {
            patientAppointment.queueStatus = 'Serving';
            await patientAppointment.save();

            const response = await request(app)
                .get(`/patient/queue/${patientAppointment._id}`)
                .set('Cookie', `token=${patientToken}`);

            expect(response.status).toBe(200);
            expect(response.body.queue.estimatedWaitMinutes).toBe(0);
            expect(response.body.queue.queueStatus).toBe('Serving');
        });
    });
});
