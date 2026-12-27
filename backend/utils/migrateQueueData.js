const Schedule = require('../models/schedule');
const Appointment = require('../models/appointment');

// MIGRATE QUEUE DATA
const migrateQueueData = async () => {
    try {
        const schedules = await Schedule.find();

        for (const schedule of schedules) {
            const result = await Appointment.aggregate([
                {
                    $match: {
                        schedule: schedule._id,
                        tokenNumber: { $ne: null }
                    }
                },
                {
                    $group: {
                        _id: null,
                        maxToken: { $max: '$tokenNumber' }
                    }
                }
            ]);

            const maxToken = result.length > 0
                ? result[0].maxToken
                : 0;

            await Schedule.updateOne(
                { _id: schedule._id },
                {
                    $max: {
                        lastIssuedToken: maxToken
                    }
                }
            );
        }

        await Appointment.updateMany(
            {
                status: { $in: ['Pending', 'Confirmed'] },
                $or: [
                    { queueStatus: { $exists: false } },
                    { queueStatus: null }
                ]
            },
            {
                $set: {
                    queueStatus: 'Waiting'
                }
            }
        );

       await Appointment.updateMany(
    {
        status: 'Completed',
        $or: [
            { queueStatus: { $exists: false } },
            { queueStatus: null }
        ]
    },
    {
        $set: { queueStatus: 'Served' }
    }
);

await Appointment.updateMany(
    {
        status: 'Cancelled',
        $or: [
            { queueStatus: { $exists: false } },
            { queueStatus: null }
        ]
    },
    {
        $set: { queueStatus: 'Skipped' }
    }
);
        console.log('Queue data migration completed');

    } catch (error) {
        console.error('Queue migration error:', error);
        throw error;
    }
};

module.exports = migrateQueueData;