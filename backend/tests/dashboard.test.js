
const request = require('supertest');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');

const app = require('../app');

const User = require('../models/User');
const Doctor = require('../models/doctor');
const Appointment = require('../models/appointment');
const Schedule = require('../models/schedule');

describe('Dashboard API Tests', () => {

    let patient;
    let anotherPatient;
    let doctor;
    let doctorUser;
    let admin;

    let patientToken;
    let doctorToken;
    let adminToken;

    let schedule;

    // ========================================
    // SETUP
    // ========================================

    beforeEach(async () => {
        await Appointment.deleteMany({});
        await Schedule.deleteMany({});
        await User.deleteMany({});
        await Doctor.deleteMany({});

        doctor = await Doctor.create({
            name: 'Dr. Test',
            specialization: 'Cardiology',
            department: 'Heart',
            experience: 10,
            consultationFee: 500
        });

        patient = await User.create({
            name: 'Test Patient',
            email: 'patient@test.com',
            password: 'password123',
            role: 'patient'
        });

        anotherPatient = await User.create({
            name: 'Another Patient',
            email: 'another@test.com',
            password: 'password123',
            role: 'patient'
        });

        doctorUser = await User.create({
            name: 'Doctor Account',
            email: 'doctor@test.com',
            password: 'password123',
            role: 'doctor',
            doctorProfile: doctor._id
        });

        admin = await User.create({
            name: 'Admin User',
            email: 'admin@test.com',
            password: 'password123',
            role: 'admin'
        });

        patientToken = jwt.sign(
            { id: patient._id },
            process.env.JWT_SECRET
        );

        doctorToken = jwt.sign(
            { id: doctorUser._id },
            process.env.JWT_SECRET
        );

        adminToken = jwt.sign(
            { id: admin._id },
            process.env.JWT_SECRET
        );

        schedule = await Schedule.create({
            doctorId: doctor._id,
            date: new Date(Date.now() + 86400000),
            startTime: '09:00',
            endTime: '12:00',
            maxAppointments: 30
        });
    });


    // ========================================
    // HELPER: CREATE APPOINTMENT
    // ========================================

    const createAppointment = async (data = {}) => {
        return await Appointment.create({
            patient: data.patient || patient._id,
            doctor: data.doctor || doctor._id,
            schedule: data.schedule || schedule._id,
            appointmentDate: data.appointmentDate || new Date(
                Date.now() + 86400000
            ),
            appointmentTime: data.appointmentTime || '10:00',
            status: data.status || 'Pending',
            tokenNumber: data.tokenNumber || 1,
            ...data
        });
    };


    // ========================================
    // PATIENT DASHBOARD
    // ========================================

    describe('GET /patient/dashboard', () => {

        test('Should access patient dashboard successfully', async () => {
            const res = await request(app)
                .get('/patient/dashboard')
                .set('Cookie', `token=${patientToken}`);

            expect(res.statusCode).toBe(200);
            expect(res.body.success).toBe(true);
            expect(res.body.message)
                .toBe('Welcome to Patient Dashboard');
        });


        test('Should reject unauthenticated request', async () => {
            const res = await request(app)
                .get('/patient/dashboard');

            expect(res.statusCode).toBe(401);
        });


        test('Should reject doctor accessing patient dashboard', async () => {
            const res = await request(app)
                .get('/patient/dashboard')
                .set('Cookie', `token=${doctorToken}`);

            expect(res.statusCode).toBe(403);
        });


        test('Should reject admin accessing patient dashboard', async () => {
            const res = await request(app)
                .get('/patient/dashboard')
                .set('Cookie', `token=${adminToken}`);

            expect(res.statusCode).toBe(403);
        });

    });


    // ========================================
    // DOCTOR DASHBOARD
    // ========================================

    describe('GET /doctor/dashboard', () => {

        test('Should return doctor details and appointment statistics', async () => {
            await createAppointment({ status: 'Pending' });
            await createAppointment({ status: 'Confirmed' });
            await createAppointment({ status: 'Completed' });
            await createAppointment({ status: 'Cancelled' });

            const res = await request(app)
                .get('/doctor/dashboard')
                .set('Cookie', `token=${doctorToken}`);

            expect(res.statusCode).toBe(200);
            expect(res.body.success).toBe(true);

            expect(res.body.doctor.name).toBe('Dr. Test');
            expect(res.body.doctor.specialization).toBe('Cardiology');

            expect(res.body.stats).toEqual({
                totalAppointments: 4,
                pendingAppointments: 1,
                confirmedAppointments: 1,
                completedAppointments: 1,
                cancelledAppointments: 1
            });
        });


        test('Should return only appointments belonging to logged-in doctor', async () => {
            const anotherDoctor = await Doctor.create({
                name: 'Dr. Another',
                specialization: 'Neurology',
                department: 'Brain',
                experience: 8,
                consultationFee: 700
            });

            await createAppointment({ status: 'Pending' });

            await createAppointment({
                doctor: anotherDoctor._id,
                status: 'Pending'
            });

            const res = await request(app)
                .get('/doctor/dashboard')
                .set('Cookie', `token=${doctorToken}`);

            expect(res.statusCode).toBe(200);
            expect(res.body.stats.totalAppointments).toBe(1);
        });


        test('Should return today appointments sorted by appointment time', async () => {
            const today = new Date();
            today.setHours(0, 0, 0, 0);

            await createAppointment({
                appointmentDate: today,
                appointmentTime: '11:00'
            });

            await createAppointment({
                appointmentDate: today,
                appointmentTime: '09:00'
            });

            await createAppointment({
                appointmentDate: today,
                appointmentTime: '10:00'
            });

            const res = await request(app)
                .get('/doctor/dashboard')
                .set('Cookie', `token=${doctorToken}`);

            expect(res.statusCode).toBe(200);
            expect(res.body.todayAppointments).toHaveLength(3);

            expect(
                res.body.todayAppointments.map(item => item.appointmentTime)
            ).toEqual(['09:00', '10:00', '11:00']);
        });


        test('Should populate patient details in appointments', async () => {
            const today = new Date();

            await createAppointment({
                appointmentDate: today
            });

            const res = await request(app)
                .get('/doctor/dashboard')
                .set('Cookie', `token=${doctorToken}`);

            expect(res.statusCode).toBe(200);

            const appointment = res.body.todayAppointments[0];

            expect(appointment.patient.name).toBe('Test Patient');
            expect(appointment.patient.email).toBe('patient@test.com');
        });


        test('Should return only pending and confirmed upcoming appointments', async () => {
            await createAppointment({ status: 'Pending' });
            await createAppointment({ status: 'Confirmed' });
            await createAppointment({ status: 'Completed' });
            await createAppointment({ status: 'Cancelled' });

            const res = await request(app)
                .get('/doctor/dashboard')
                .set('Cookie', `token=${doctorToken}`);

            expect(res.statusCode).toBe(200);
            expect(res.body.upcomingAppointments).toHaveLength(2);

            const statuses = res.body.upcomingAppointments.map(
                item => item.status
            );

            expect(statuses).toEqual(
                expect.arrayContaining(['Pending', 'Confirmed'])
            );
        });


        test('Should limit upcoming appointments to 10', async () => {
            for (let i = 0; i < 12; i++) {
                await createAppointment({
                    appointmentDate: new Date(
                        Date.now() + (i + 1) * 86400000
                    ),
                    appointmentTime: '10:00'
                });
            }

            const res = await request(app)
                .get('/doctor/dashboard')
                .set('Cookie', `token=${doctorToken}`);

            expect(res.statusCode).toBe(200);
            expect(res.body.upcomingAppointments).toHaveLength(10);
        });


        test('Should return 404 when doctor profile does not exist', async () => {
            const fakeDoctorUser = await User.create({
                name: 'Missing Doctor',
                email: 'missingdoctor@test.com',
                password: 'password123',
                role: 'doctor',
                doctorProfile: new mongoose.Types.ObjectId()
            });

            const fakeToken = jwt.sign(
                { id: fakeDoctorUser._id },
                process.env.JWT_SECRET
            );

            const res = await request(app)
                .get('/doctor/dashboard')
                .set('Cookie', `token=${fakeToken}`);

            expect(res.statusCode).toBe(404);
            expect(res.body.message).toBe('Doctor profile not found');
        });


        test('Should reject patient accessing doctor dashboard', async () => {
            const res = await request(app)
                .get('/doctor/dashboard')
                .set('Cookie', `token=${patientToken}`);

            expect(res.statusCode).toBe(403);
        });


        test('Should reject unauthenticated request', async () => {
            const res = await request(app)
                .get('/doctor/dashboard');

            expect(res.statusCode).toBe(401);
        });

    });


    // ========================================
    // ADMIN DASHBOARD
    // ========================================

    describe('GET /admin/dashboard', () => {

        test('Should return admin dashboard statistics', async () => {
            await createAppointment({ status: 'Pending' });
            await createAppointment({ status: 'Confirmed' });
            await createAppointment({ status: 'Completed' });
            await createAppointment({ status: 'Cancelled' });

            const res = await request(app)
                .get('/admin/dashboard')
                .set('Cookie', `token=${adminToken}`);

            expect(res.statusCode).toBe(200);
            expect(res.body.success).toBe(true);

            expect(res.body.stats.totalDoctors).toBe(1);
            expect(res.body.stats.totalPatients).toBe(2);
            expect(res.body.stats.totalAppointments).toBe(4);

            expect(res.body.stats.pendingAppointments).toBe(1);
            expect(res.body.stats.confirmedAppointments).toBe(1);
            expect(res.body.stats.completedAppointments).toBe(1);
            expect(res.body.stats.cancelledAppointments).toBe(1);
        });


        test('Should return appointments created today count', async () => {
            const today = new Date();

            await createAppointment({
                appointmentDate: today
            });

            await createAppointment({
                appointmentDate: today
            });

            await createAppointment({
                appointmentDate: new Date(Date.now() + 86400000)
            });

            const res = await request(app)
                .get('/admin/dashboard')
                .set('Cookie', `token=${adminToken}`);

            expect(res.statusCode).toBe(200);
            expect(res.body.stats.todayAppointments).toBe(2);
        });


        test('Should return recent appointments with populated patient and doctor details', async () => {
            await createAppointment();

            const res = await request(app)
                .get('/admin/dashboard')
                .set('Cookie', `token=${adminToken}`);

            expect(res.statusCode).toBe(200);
            expect(res.body.recentAppointments).toHaveLength(1);

            const appointment = res.body.recentAppointments[0];

            expect(appointment.patient.name).toBe('Test Patient');
            expect(appointment.patient.email).toBe('patient@test.com');

            expect(appointment.doctor.name).toBe('Dr. Test');
            expect(appointment.doctor.specialization).toBe('Cardiology');
        });


        test('Should limit recent appointments to 10', async () => {
            for (let i = 0; i < 12; i++) {
                await createAppointment({
                    appointmentTime: `${String(8 + i).padStart(2, '0')}:00`
                });
            }

            const res = await request(app)
                .get('/admin/dashboard')
                .set('Cookie', `token=${adminToken}`);

            expect(res.statusCode).toBe(200);
            expect(res.body.recentAppointments).toHaveLength(10);
        });


        test('Should return zero statistics when no appointments exist', async () => {
            const res = await request(app)
                .get('/admin/dashboard')
                .set('Cookie', `token=${adminToken}`);

            expect(res.statusCode).toBe(200);

            expect(res.body.stats.totalDoctors).toBe(1);
            expect(res.body.stats.totalPatients).toBe(2);
            expect(res.body.stats.totalAppointments).toBe(0);

            expect(res.body.stats.pendingAppointments).toBe(0);
            expect(res.body.stats.confirmedAppointments).toBe(0);
            expect(res.body.stats.completedAppointments).toBe(0);
            expect(res.body.stats.cancelledAppointments).toBe(0);
            expect(res.body.stats.todayAppointments).toBe(0);

            expect(res.body.recentAppointments).toEqual([]);
        });


        test('Should reject patient accessing admin dashboard', async () => {
            const res = await request(app)
                .get('/admin/dashboard')
                .set('Cookie', `token=${patientToken}`);

            expect(res.statusCode).toBe(403);
        });


        test('Should reject doctor accessing admin dashboard', async () => {
            const res = await request(app)
                .get('/admin/dashboard')
                .set('Cookie', `token=${doctorToken}`);

            expect(res.statusCode).toBe(403);
        });


        test('Should reject unauthenticated request', async () => {
            const res = await request(app)
                .get('/admin/dashboard');

            expect(res.statusCode).toBe(401);
        });

    });

});
