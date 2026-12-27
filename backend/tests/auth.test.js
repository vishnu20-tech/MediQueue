
const request = require('supertest');
const app = require('../app');
const User = require('../models/User');

const validUser = {
    name: 'Test Patient',
    email: 'patient@test.com',
    password: 'password123'
};

// Clean database before every test
beforeEach(async () => {
    await User.deleteMany({});
});

describe('Authentication API Tests', () => {

    // 1. Successful registration
    test('Should register a patient successfully', async () => {
        const response = await request(app)
            .post('/auth/register')
            .send(validUser);

        expect(response.statusCode).toBe(201);
        expect(response.body.success).toBe(true);
        expect(response.body.user.email).toBe(validUser.email);

        // Check HTTP-only authentication cookie
        expect(response.headers['set-cookie']).toEqual(
            expect.arrayContaining([
                expect.stringMatching(/token=/)
            ])
        );

        // Verify password is hashed in database
        const user = await User.findOne({
            email: validUser.email
        }).select('+password');

        expect(user).not.toBeNull();
        expect(user.password).not.toBe(validUser.password);
    });


    // 2. Missing registration fields
    test('Should reject registration with missing fields', async () => {
        const response = await request(app)
            .post('/auth/register')
            .send({
                name: 'Test Patient',
                email: 'patient@test.com'
            });

        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
    });


    // 3. Invalid email
    test('Should reject invalid email', async () => {
        const response = await request(app)
            .post('/auth/register')
            .send({
                ...validUser,
                email: 'invalid-email'
            });

        expect(response.statusCode).toBe(400);
    });


    // 4. Short password
    test('Should reject password shorter than 8 characters', async () => {
        const response = await request(app)
            .post('/auth/register')
            .send({
                ...validUser,
                password: '123'
            });

        expect(response.statusCode).toBe(400);
    });


    // 5. Duplicate email
    test('Should reject duplicate email registration', async () => {
        await request(app)
            .post('/auth/register')
            .send(validUser);

        const response = await request(app)
            .post('/auth/register')
            .send(validUser);

        expect(response.statusCode).toBe(409);
        expect(response.body.success).toBe(false);
    });


    // 6. Successful login
    test('Should login with correct credentials', async () => {
        await request(app)
            .post('/auth/register')
            .send(validUser);

        const response = await request(app)
            .post('/auth/login')
            .send({
                email: validUser.email,
                password: validUser.password
            });

        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.user.email).toBe(validUser.email);

        expect(response.headers['set-cookie']).toEqual(
            expect.arrayContaining([
                expect.stringMatching(/token=/)
            ])
        );
    });


    // 7. Incorrect password
    test('Should reject incorrect password', async () => {
        await request(app)
            .post('/auth/register')
            .send(validUser);

        const response = await request(app)
            .post('/auth/login')
            .send({
                email: validUser.email,
                password: 'wrongpassword'
            });

        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
    });


    // 8. Unknown email
    test('Should reject login with unknown email', async () => {
        const response = await request(app)
            .post('/auth/login')
            .send({
                email: 'unknown@test.com',
                password: 'password123'
            });

        expect(response.statusCode).toBe(401);
    });


    // 9. Logout
    test('Should logout successfully', async () => {
        const response = await request(app)
            .post('/auth/logout');

        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
    });


    // 10. Protected route without authentication
    test('Should reject accessing /auth/me without token', async () => {
        const response = await request(app)
            .get('/auth/me');

        expect(response.statusCode).toBe(401);
    });


    // 11. Protected route with authentication
    test('Should return current user when authenticated', async () => {
        const agent = request.agent(app);

        await agent
            .post('/auth/register')
            .send(validUser);

        const response = await agent
            .get('/auth/me');

        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.user.email).toBe(validUser.email);
    });

});
