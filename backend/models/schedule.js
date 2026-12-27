
const mongoose = require('mongoose');

const scheduleSchema = new mongoose.Schema({

    doctorId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Doctor',
        required: true
    },

    date: {
        type: Date,
        required: true
    },

    startTime: {
        type: String,
        required: true
    },

    endTime: {
        type: String,
        required: true
    },

    maxAppointments: {
        type: Number,
        required: true,
        min: 1
    },

    bookedCount: {
        type: Number,
        default: 0,
        min: 0
    },

    // Last token issued for this schedule
    lastIssuedToken: {
        type: Number,
        default: 0,
        min: 0
    },

    // Token currently being served
    currentServingToken: {
        type: Number,
        default: 0,
        min: 0
    },

    isActive: {
        type: Boolean,
        default: true
    }

}, { timestamps: true });

// Prevent duplicate schedules
scheduleSchema.index(
    { doctorId: 1, date: 1, startTime: 1, endTime: 1 },
    { unique: true }
);

module.exports = mongoose.model('Schedule', scheduleSchema);
