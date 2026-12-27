
const request = require('supertest');
const jwt = require('jsonwebtoken');

const app = require('../app');

const Doctor = require('../models/doctor');
const User = require('../models/User');
const Appointment = require('../models/appointment');
const Schedule = require('../models/schedule');

let adminToken;
let patientToken;

let admin;
let patient;
let doctor;

const validDoctor = {
    name: 'Dr. John Smith',
    specialization: 'Cardiology',
    department: 'Heart Care',
    experience: 10,
    consultationFee: 500
};

// Create test users and authentication tokens
beforeEach(async () => {
    await Promise.all([
        Doctor.deleteMany({}),
        User.deleteMany({}),
        Appointment.deleteMany({}),
        Schedule.deleteMany({})
    ]);

    doctor = await Doctor.create(validDoctor);

    admin = await User.create({
        name: 'Test Admin',
        email: 'admin@test.com',
        password: 'password123',
        role: 'admin'
    });

    patient = await User.create({
        name: 'Test Patient',
        email: 'patient@test.com',
        password: 'password123',
        role: 'patient'
    });

    adminToken = jwt.sign(
        { id: admin._id },
        process.env.JWT_SECRET
    );

    patientToken = jwt.sign(
        { id: patient._id },
        process.env.JWT_SECRET
    );
});

describe('Doctor API Tests', () => {

    // 1. Get all doctors
    test('Should return all doctors', async () => {
        const response = await request(app)
            .get('/doctors');

        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.doctors.length).toBe(1);
    });


    // 2. Search doctors
    test('Should search doctors by name', async () => {
        const response = await request(app)
            .get('/')
            .query({ search: 'John' });

        expect(response.statusCode).toBe(200);
        expect(response.body.count).toBe(1);
    });


    // 3. Search by specialization
    test('Should filter doctors by specialization', async () => {
        const response = await request(app)
            .get('/')
            .query({ specialization: 'Cardiology' });

        expect(response.statusCode).toBe(200);
        expect(response.body.count).toBe(1);
    });


    // 4. Get doctor by ID
    test('Should return doctor by valid ID', async () => {
        const response = await request(app)
            .get(`/doctors/${doctor._id}`);

        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.doctor.name).toBe(validDoctor.name);
    });


    // 5. Invalid doctor ID
    test('Should reject invalid doctor ID', async () => {
        const response = await request(app)
            .get('/doctors/invalid-id');

        expect(response.statusCode).toBe(400);
    });


    // 6. Doctor not found
    test('Should return 404 when doctor does not exist', async () => {
        const response = await request(app)
            .get('/doctors/507f1f77bcf86cd799439011');

        expect(response.statusCode).toBe(404);
    });


    // 7. Update doctor without authentication
    test('Should reject doctor update without authentication', async () => {
        const response = await request(app)
            .put(`/doctors/${doctor._id}`)
            .send({ name: 'Updated Doctor' });

        expect(response.statusCode).toBe(401);
    });


    // 8. Patient cannot update doctor
    test('Should reject doctor update by patient', async () => {
        const response = await request(app)
            .put(`/doctors/${doctor._id}`)
            .set('Cookie', `token=${patientToken}`)
            .send({ name: 'Updated Doctor' });

        expect(response.statusCode).toBe(403);
    });


    // 9. Admin can update doctor
    test('Should allow admin to update doctor', async () => {
        const response = await request(app)
            .put(`/doctors/${doctor._id}`)
            .set('Cookie', `token=${adminToken}`)
            .send({ name: 'Dr. Updated Smith' });

        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.doctor.name).toBe('Dr. Updated Smith');
    });


    // 10. Reject empty update
    test('Should reject update without valid fields', async () => {
        const response = await request(app)
            .put(`/doctors/${doctor._id}`)
            .set('Cookie', `token=${adminToken}`)
            .send({});

        expect(response.statusCode).toBe(400);
    });


    // 11. Reject negative experience
    test('Should reject negative doctor experience', async () => {
        const response = await request(app)
            .put(`/doctors/${doctor._id}`)
            .set('Cookie', `token=${adminToken}`)
            .send({ experience: -5 });

        expect(response.statusCode).toBe(400);
    });


    // 12. Create doctor account
    test('Should allow admin to create doctor account', async () => {
        const response = await request(app)
            .post(`/admin/doctors/${doctor._id}/account`)
            .set('Cookie', `token=${adminToken}`)
            .send({
                email: 'doctor@test.com',
                password: 'password123'
            });

        expect(response.statusCode).toBe(201);
        expect(response.body.success).toBe(true);
        expect(response.body.user.role).toBe('doctor');
    });


    // 13. Reject doctor account creation by patient
    test('Should reject doctor account creation by patient', async () => {
        const response = await request(app)
            .post(`/admin/doctors/${doctor._id}/account`)
            .set('Cookie', `token=${patientToken}`)
            .send({
                email: 'doctor@test.com',
                password: 'password123'
            });

        expect(response.statusCode).toBe(403);
    });


    // 14. Reject invalid doctor account email
    test('Should reject invalid email when creating doctor account', async () => {
        const response = await request(app)
            .post(`/admin/doctors/${doctor._id}/account`)
            .set('Cookie', `token=${adminToken}`)
            .send({
                email: 'invalid-email',
                password: 'password123'
            });

        expect(response.statusCode).toBe(400);
    });


    // 15. Reject short doctor account password
    test('Should reject short password when creating doctor account', async () => {
        const response = await request(app)
            .post(`/admin/doctors/${doctor._id}/account`)
            .set('Cookie', `token=${adminToken}`)
            .send({
                email: 'doctor@test.com',
                password: '123'
            });

        expect(response.statusCode).toBe(400);
    });


    // 16. Delete doctor without authentication
    test('Should reject doctor deletion without authentication', async () => {
        const response = await request(app)
            .delete(`/admin/doctors/${doctor._id}`);

        expect(response.statusCode).toBe(401);
    });


    // 17. Admin can delete doctor
    test('Should allow admin to delete doctor', async () => {
        const response = await request(app)
            .delete(`/admin/doctors/${doctor._id}`)
            .set('Cookie', `token=${adminToken}`);

        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);

        const deletedDoctor = await Doctor.findById(doctor._id);

        expect(deletedDoctor).toBeNull();
    });


    // 18. Reject image upload without image
    test('Should reject doctor image upload without image', async () => {
        const response = await request(app)
            .patch(`/admin/doctors/${doctor._id}/image`)
            .set('Cookie', `token=${adminToken}`);

        expect(response.statusCode).toBe(400);
    });

});
