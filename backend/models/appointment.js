
const mongoose = require('mongoose');

const appointmentSchema = new mongoose.Schema({

    patient: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },

    doctor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Doctor',
        required: true
    },

    schedule: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Schedule',
        required: true
    },

    appointmentDate: {
        type: Date,
        required: true
    },

    appointmentTime: {
        type: String,
        required: true
    },

    tokenNumber: {
        type: Number,
        default: null
    },

    status: {
        type: String,
        enum: ['Pending', 'Confirmed', 'Completed', 'Cancelled'],
        default: 'Pending'
    },

    // Live queue status
    queueStatus: {
        type: String,
        enum: ['Waiting', 'Serving', 'Served', 'Skipped'],
        default: 'Waiting'
    },

    // Queue tracking timestamps
    calledAt: {
        type: Date,
        default: null
    },

    servedAt: {
        type: Date,
        default: null
    },

    reason: {
        type: String,
        trim: true,
        maxlength: 500
    }

}, {
    timestamps: true
});

appointmentSchema.index({
    schedule: 1,
    queueStatus: 1,
    tokenNumber: 1
});

module.exports = mongoose.model('Appointment', appointmentSchema);
