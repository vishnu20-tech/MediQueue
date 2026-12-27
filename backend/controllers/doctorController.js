
const mongoose = require('mongoose');
const cloudinary = require('../config/cloudinary');
const Doctor = require('../models/doctor');
const User = require('../models/User');
const Appointment = require('../models/appointment');
const Schedule = require('../models/schedule');



// ADMIN: CREATE DOCTOR LOGIN ACCOUNT
const createDoctorAccount = async (req, res) => {
    try {
        const { doctorId } = req.params;
        const { email, password } = req.body;

        if (!mongoose.isValidObjectId(doctorId)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid doctor ID.'
            });
        }

        if (
            typeof email !== 'string' ||
            typeof password !== 'string' ||
            !email.trim() ||
            !password.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: 'Valid email and password are required.'
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailRegex.test(normalizedEmail)) {
            return res.status(400).json({
                success: false,
                message: 'Please provide a valid email address.'
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                success: false,
                message: 'Password must contain at least 8 characters.'
            });
        }

        const doctor = await Doctor.findById(doctorId);

        if (!doctor) {
            return res.status(404).json({
                success: false,
                message: 'Doctor profile not found.'
            });
        }

        const existingUser = await User.findOne({
            email: normalizedEmail
        });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: 'Email is already registered.'
            });
        }

        const existingDoctorAccount = await User.findOne({
            doctorProfile: doctorId
        });

        if (existingDoctorAccount) {
            return res.status(409).json({
                success: false,
                message: 'This doctor already has a login account.'
            });
        }

        const user = await User.create({
            name: doctor.name,
            email: normalizedEmail,
            password,
            role: 'doctor',
            doctorProfile: doctor._id
        });

        return res.status(201).json({
            success: true,
            message: 'Doctor account created successfully.',
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                doctorProfile: user.doctorProfile
            }
        });

    } catch (error) {
        console.error('Doctor account creation error:', error);

        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: 'Email or doctor account already exists.'
            });
        }

        if (error.name === 'ValidationError') {
            return res.status(400).json({
                success: false,
                message: 'Invalid account details.',
                errors: Object.values(error.errors).map(
                    item => item.message
                )
            });
        }

        return res.status(500).json({
            success: false,
            message: 'Failed to create doctor account.'
        });
    }
};


// GET DOCTORS WITH SEARCH AND SPECIALIZATION FILTER
const searchDoctors = async (req, res) => {
    try {
        const { search, specialization } = req.query;

        const query = {};

        if (search) {
            query.name = {
                $regex: search,
                $options: 'i'
            };
        }

        if (specialization && specialization !== 'All') {
            query.specialization = specialization;
        }

        const doctors = await Doctor.find(query);

        return res.status(200).json({
            success: true,
            count: doctors.length,
            doctors
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: 'Failed to fetch doctors',
            error: error.message
        });
    }
};


// GET ALL DOCTORS
const getAllDoctors = async (req, res) => {
    try {
        const doctors = await Doctor.find();

        return res.status(200).json({
            success: true,
            doctors
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: 'Failed to fetch doctors',
            error: error.message
        });
    }
};


// GET DOCTOR BY ID
const getDoctorById = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid doctor ID'
            });
        }

        const doctor = await Doctor.findById(id);

        if (!doctor) {
            return res.status(404).json({
                success: false,
                message: 'Doctor not found'
            });
        }

        return res.status(200).json({
            success: true,
            doctor
        });

    } catch (error) {
        console.error('Get doctor error:', error);

        return res.status(500).json({
            success: false,
            message: 'Failed to fetch doctor'
        });
    }
};


// ADMIN: UPDATE DOCTOR
const updateDoctor = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid doctor ID.'
            });
        }

        const allowedFields = [
            'name',
            'specialization',
            'department',
            'experience',
            'consultationFee'
        ];

        const updates = {};

        for (const field of allowedFields) {
            if (req.body[field] !== undefined) {
                updates[field] = req.body[field];
            }
        }

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                success: false,
                message: 'No valid fields provided for update.'
            });
        }

        if (updates.experience !== undefined) {
            const experience = Number(updates.experience);

            if (
                !Number.isFinite(experience) ||
                experience < 0
            ) {
                return res.status(400).json({
                    success: false,
                    message: 'Experience must be a valid non-negative number.'
                });
            }

            updates.experience = experience;
        }

        if (updates.consultationFee !== undefined) {
            const consultationFee = Number(
                updates.consultationFee
            );

            if (
                !Number.isFinite(consultationFee) ||
                consultationFee < 0
            ) {
                return res.status(400).json({
                    success: false,
                    message: 'Consultation fee must be a valid non-negative number.'
                });
            }

            updates.consultationFee = consultationFee;
        }

        const doctor = await Doctor.findByIdAndUpdate(
            id,
            updates,
            {
                returnDocument: 'after',
                runValidators: true
            }
        );

        if (!doctor) {
            return res.status(404).json({
                success: false,
                message: 'Doctor not found.'
            });
        }

        return res.status(200).json({
            success: true,
            message: 'Doctor updated successfully.',
            doctor
        });

    } catch (error) {
        console.error('Update doctor error:', error);

        return res.status(500).json({
            success: false,
            message: 'Failed to update doctor.'
        });
    }
};

// ADMIN: UPLOAD DOCTOR PROFILE IMAGE
const uploadDoctorImage = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid doctor ID.'
            });
        }

        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: 'Please select an image.'
            });
        }

        const doctor = await Doctor.findById(id);

        if (!doctor) {
            return res.status(404).json({
                success: false,
                message: 'Doctor not found.'
            });
        }

        const result = await new Promise((resolve, reject) => {
            const stream = cloudinary.uploader.upload_stream(
                {
                    folder: 'medique/doctors',
                    resource_type: 'image'
                },
                (error, result) => {
                    if (error) {
                        return reject(error);
                    }

                    resolve(result);
                }
            );

            stream.end(req.file.buffer);
        });

        doctor.profileImage = result.secure_url;

        await doctor.save();

        return res.status(200).json({
            success: true,
            message: 'Doctor profile image uploaded successfully.',
            doctor
        });

    } catch (error) {
        console.error('Doctor image upload error:', error);

        return res.status(500).json({
            success: false,
            message: 'Failed to upload doctor profile image.'
        });
    }
};


// ADMIN: DELETE DOCTOR
const deleteDoctor = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid doctor ID'
            });
        }

        const doctor = await Doctor.findById(id);

        if (!doctor) {
            return res.status(404).json({
                success: false,
                message: 'Doctor not found'
            });
        }

        const appointments = await Appointment.countDocuments({
            doctor: id
        });

        if (appointments > 0) {
            return res.status(400).json({
                success: false,
                message: 'Cannot delete doctor with existing appointments.'
            });
        }

        await User.deleteOne({
            doctorProfile: id,
            role: 'doctor'
        });

        await Schedule.deleteMany({
            doctorId: id
        });

        await Doctor.findByIdAndDelete(id);

        return res.status(200).json({
            success: true,
            message: 'Doctor and associated account deleted successfully'
        });

    } catch (error) {
        console.error('Delete doctor error:', error);

        return res.status(500).json({
            success: false,
            message: 'Failed to delete doctor'
        });
    }
};


module.exports = {
    createDoctorAccount,
    searchDoctors,
    getAllDoctors,
    getDoctorById,
    updateDoctor,
    deleteDoctor,
    uploadDoctorImage
};
