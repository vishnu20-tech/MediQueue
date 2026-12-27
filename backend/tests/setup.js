
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'mediqueue-test-secret-123456';

const mongoose = require('mongoose');
const os = require('os');
const { MongoMemoryServer } = require('mongodb-memory-server');

let mongoServer;

jest.setTimeout(60000);

beforeAll(async () => {
    console.log('STEP 1: Starting MongoDB');

    mongoServer = await MongoMemoryServer.create();

    console.log('STEP 2: MongoDB started');

    const mongoUri = mongoServer.getUri();

    console.log('STEP 3: Connecting Mongoose');

    await mongoose.connect(mongoUri, {
        runtimeAdapters: { os }
    });

    console.log('STEP 4: Mongoose connected successfully');
}, 60000);

afterAll(async () => {
    if (mongoose.connection.readyState !== 0) {
        await mongoose.disconnect();
    }

    if (mongoServer) {
        await mongoServer.stop();
    }

    console.log('Test database closed');
}, 60000);
