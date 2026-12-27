
const mongoose = require('mongoose');

const DoctorSchema = new mongoose.Schema({

    name: {
        type: String,
        required: true
    },

    specialization: {
        type: String,
        required: true
    },

    department: {
        type: String,
        required: true
    },

    experience: {
        type: Number,
        required: true
    },

    consultationFee: {
        type: Number,
        required: true
    },

    profileImage: {
        type: String,
        default: ''
    }

});

module.exports = mongoose.model('Doctor', DoctorSchema);
