
const mongoose = require('mongoose');

const Appointment = require('../models/appointment');
const Doctor = require('../models/doctor');
const Schedule = require('../models/schedule');

const sendNotification = require('../utils/sendNotification');


// Helper: Send notification with Socket.IO
const notify = async (req, notificationData) => {
    return sendNotification(
        notificationData,
        req.app.get('io')
    );
};


// ========================================
// PATIENT: BOOK APPOINTMENT
// ========================================

const bookAppointment = async (req, res) => {
    try {
        const { doctorId, scheduleId, reason } = req.body;

        if (
            !mongoose.Types.ObjectId.isValid(doctorId) ||
            !mongoose.Types.ObjectId.isValid(scheduleId)
        ) {
            return res.status(400).json({
                success: false,
                message: 'Invalid doctor or schedule ID'
            });
        }

        const doctor = await Doctor.findById(doctorId);

        if (!doctor) {
            return res.status(404).json({
                success: false,
                message: 'Doctor not found'
            });
        }

        const schedule = await Schedule.findOne({
            _id: scheduleId,
            doctorId,
            isActive: true
        });

        if (!schedule) {
            return res.status(404).json({
                success: false,
                message: 'Available schedule not found'
            });
        }

        const appointmentDate = new Date(schedule.date);

        if (appointmentDate <= new Date()) {
            return res.status(400).json({
                success: false,
                message: 'Cannot book a past schedule'
            });
        }

        // Atomically reserve a slot and issue a token.
        const updatedSchedule = await Schedule.findOneAndUpdate(
            {
                _id: scheduleId,
                doctorId,
                isActive: true,
                $expr: {
                    $lt: ['$bookedCount', '$maxAppointments']
                }
            },
            {
                $inc: {
                    bookedCount: 1,
                    lastIssuedToken: 1
                }
            },
            { new: true }
        );

        if (!updatedSchedule) {
            return res.status(409).json({
                success: false,
                message: 'This schedule is fully booked'
            });
        }

        try {
            const appointment = await Appointment.create({
                patient: req.user._id,
                doctor: doctorId,
                schedule: scheduleId,
                appointmentDate: updatedSchedule.date,
                appointmentTime: updatedSchedule.startTime,
                tokenNumber: updatedSchedule.lastIssuedToken,
                reason,
                status: 'Pending',
                queueStatus: 'Waiting'
            });

            await notify(req, {
                recipient: req.user._id,
                title: 'Appointment Booked Successfully',
                message: `Your appointment with Dr. ${doctor.name} has been booked. Your token number is ${appointment.tokenNumber}.`,
                type: 'Appointment',
                relatedAppointment: appointment._id
            });

            return res.status(201).json({
                success: true,
                message: 'Appointment booked successfully',
                appointment
            });

        } catch (error) {
            // Release capacity if appointment creation fails.
            await Schedule.updateOne(
                { _id: scheduleId },
                { $inc: { bookedCount: -1 } }
            );

            // Never reuse an issued token.
            throw error;
        }

    } catch (error) {
        console.error('Appointment booking error:', error);

        return res.status(500).json({
            success: false,
            message: 'Failed to book appointment'
        });
    }
};


// ========================================
// PATIENT: GET OWN APPOINTMENTS
// ========================================

const getPatientAppointments = async (req, res) => {
    try {
        const appointments = await Appointment.find({
            patient: req.user._id
        })
            .populate('doctor', 'name specialization profileImage')
            .populate('schedule')
            .sort({ createdAt: -1 });

        return res.status(200).json({
            appointments
        });

    } catch (error) {
        console.error('Fetch appointments error:', error);

        return res.status(500).json({
            message: 'Unable to fetch appointments.'
        });
    }
};

// ========================================
// PATIENT: CANCEL OWN APPOINTMENT
// ========================================

const cancelPatientAppointment = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid appointment ID'
            });
        }

        const existingAppointment = await Appointment.findOne({
            _id: id,
            patient: req.user._id,
            status: { $in: ['Pending', 'Confirmed'] }
        }).populate('doctor', 'name');

        if (!existingAppointment) {
            return res.status(404).json({
                success: false,
                message: 'Appointment not found or cannot be cancelled'
            });
        }

        const originalStatus = existingAppointment.status;

        const appointment = await Appointment.findOneAndUpdate(
            {
                _id: id,
                patient: req.user._id,
                status: originalStatus
            },
            {
                $set: {
                    status: 'Cancelled',
                    queueStatus: 'Skipped'
                }
            },
            { new: true }
        ).populate('doctor', 'name');

        if (!appointment) {
            return res.status(409).json({
                success: false,
                message: 'Appointment status has changed. Please refresh.'
            });
        }

        // Release reserved schedule capacity.
        const scheduleUpdate = await Schedule.updateOne(
            {
                _id: appointment.schedule,
                bookedCount: { $gt: 0 }
            },
            {
                $inc: { bookedCount: -1 }
            }
        );

        // Restore appointment if capacity release fails.
        if (scheduleUpdate.modifiedCount !== 1) {
            await Appointment.updateOne(
                {
                    _id: id,
                    patient: req.user._id,
                    status: 'Cancelled'
                },
                {
                    $set: {
                        status: originalStatus,
                        queueStatus: 'Waiting'
                    }
                }
            );

            return res.status(409).json({
                success: false,
                message: 'Unable to release appointment slot'
            });
        }

        await notify(req, {
            recipient: req.user._id,
            title: 'Appointment Cancelled',
            message: `Your appointment with Dr. ${appointment.doctor.name} has been cancelled.`,
            type: 'Cancellation',
            relatedAppointment: appointment._id
        });

        return res.status(200).json({
            success: true,
            message: 'Appointment cancelled successfully',
            appointment
        });

    } catch (error) {
        console.error('Patient cancellation error:', error);

        return res.status(500).json({
            success: false,
            message: 'Unable to cancel appointment'
        });
    }
};


// ========================================
// ADMIN: CANCEL APPOINTMENT
// ========================================

const cancelAdminAppointment = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid appointment ID'
            });
        }

        const existingAppointment = await Appointment.findOne({
            _id: id,
            status: { $in: ['Pending', 'Confirmed'] }
        }).populate('doctor', 'name');

        if (!existingAppointment) {
            return res.status(404).json({
                success: false,
                message: 'Appointment not found or cannot be cancelled'
            });
        }

        const originalStatus = existingAppointment.status;

        const appointment = await Appointment.findOneAndUpdate(
            {
                _id: id,
                status: originalStatus
            },
            {
                $set: {
                    status: 'Cancelled',
                    queueStatus: 'Skipped'
                }
            },
            { new: true }
        ).populate('doctor', 'name');

        if (!appointment) {
            return res.status(409).json({
                success: false,
                message: 'Appointment status has changed. Please refresh.'
            });
        }

        const scheduleUpdate = await Schedule.updateOne(
            {
                _id: appointment.schedule,
                bookedCount: { $gt: 0 }
            },
            {
                $inc: { bookedCount: -1 }
            }
        );

        if (scheduleUpdate.modifiedCount !== 1) {
            await Appointment.updateOne(
                {
                    _id: id,
                    status: 'Cancelled'
                },
                {
                    $set: {
                        status: originalStatus,
                        queueStatus: 'Waiting'
                    }
                }
            );

            return res.status(409).json({
                success: false,
                message: 'Unable to release appointment slot'
            });
        }

        await notify(req, {
            recipient: appointment.patient,
            title: 'Appointment Cancelled',
            message: `Your appointment with Dr. ${appointment.doctor.name} has been cancelled by the hospital.`,
            type: 'Cancellation',
            relatedAppointment: appointment._id
        });

        return res.status(200).json({
            success: true,
            message: 'Appointment cancelled successfully',
            appointment
        });

    } catch (error) {
        console.error('Admin cancellation error:', error);

        return res.status(500).json({
            success: false,
            message: 'Unable to cancel appointment'
        });
    }
};


// ========================================
// ADMIN: GET ALL APPOINTMENTS
// ========================================

const getAllAppointments = async (req, res) => {
    try {
        const { status } = req.query;

        const filter = {};

        if (status && status !== 'All') {
            const allowedStatuses = [
                'Pending',
                'Confirmed',
                'Completed',
                'Cancelled'
            ];

            if (!allowedStatuses.includes(status)) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid appointment status'
                });
            }

            filter.status = status;
        }

        const appointments = await Appointment.find(filter)
            .populate('patient', 'name email')
            .populate('doctor', 'name specialization department')
            .populate('schedule')
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: appointments.length,
            appointments
        });

    } catch (error) {
        console.error('Admin appointments error:', error);

        return res.status(500).json({
            success: false,
            message: 'Unable to fetch appointments'
        });
    }
};


// ========================================
// DOCTOR: GET OWN APPOINTMENTS
// ========================================

const getDoctorAppointments = async (req, res) => {
    try {
        const doctorId = req.user.doctorProfile;

        if (!doctorId) {
            return res.status(400).json({
                message: 'Doctor profile not found.'
            });
        }

        const appointments = await Appointment.find({
            doctor: doctorId
        })
            .populate('patient', 'name email')
            .populate('doctor', 'name specialization')
            .populate('schedule')
            .sort({ appointmentDate: 1, appointmentTime: 1 });

        return res.status(200).json({
            appointments
        });

    } catch (error) {
        console.error('Doctor appointments error:', error);

        return res.status(500).json({
            message: 'Unable to fetch appointments.'
        });
    }
};


// ========================================
// DOCTOR: UPDATE APPOINTMENT STATUS
// ========================================

const updateDoctorAppointmentStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        const allowedStatuses = [
            'Confirmed',
            'Cancelled',
            'Completed'
        ];

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: 'Invalid appointment ID.'
            });
        }

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                message: 'Invalid appointment status.'
            });
        }

        const appointment = await Appointment.findOne({
            _id: id,
            doctor: req.user.doctorProfile
        }).populate('doctor', 'name');

        if (!appointment) {
            return res.status(404).json({
                message: 'Appointment not found.'
            });
        }

        if (
            ['Confirmed', 'Cancelled'].includes(status) &&
            appointment.status !== 'Pending'
        ) {
            return res.status(400).json({
                message: 'Only pending appointments can be confirmed or cancelled.'
            });
        }

        if (
            status === 'Completed' &&
            appointment.status !== 'Confirmed'
        ) {
            return res.status(400).json({
                message: 'Only confirmed appointments can be completed.'
            });
        }

        // DOCTOR CANCELS APPOINTMENT
        if (status === 'Cancelled') {
            const updated = await Appointment.findOneAndUpdate(
                {
                    _id: id,
                    doctor: req.user.doctorProfile,
                    status: 'Pending'
                },
                {
                    $set: {
                        status: 'Cancelled',
                        queueStatus: 'Skipped'
                    }
                },
                { new: true }
            );

            if (!updated) {
                return res.status(409).json({
                    message: 'Appointment status has changed. Refresh and try again.'
                });
            }

            const scheduleUpdate = await Schedule.updateOne(
                {
                    _id: appointment.schedule,
                    bookedCount: { $gt: 0 }
                },
                {
                    $inc: { bookedCount: -1 }
                }
            );

            if (scheduleUpdate.modifiedCount !== 1) {
                await Appointment.updateOne(
                    {
                        _id: id,
                        doctor: req.user.doctorProfile,
                        status: 'Cancelled'
                    },
                    {
                        $set: {
                            status: 'Pending',
                            queueStatus: 'Waiting'
                        }
                    }
                );

                return res.status(409).json({
                    message: 'Unable to release the appointment slot.'
                });
            }

            await notify(req, {
                recipient: appointment.patient,
                title: 'Appointment Cancelled',
                message: `Dr. ${appointment.doctor.name} has cancelled your appointment.`,
                type: 'Cancellation',
                relatedAppointment: appointment._id
            });

            return res.status(200).json({
                message: 'Appointment cancelled successfully.',
                appointment: updated
            });
        }

        // CONFIRM OR COMPLETE APPOINTMENT
        const updateFields = {
            status
        };

        if (status === 'Completed') {
            updateFields.queueStatus = 'Served';
            updateFields.servedAt = new Date();
        }

        const updatedAppointment = await Appointment.findOneAndUpdate(
            {
                _id: id,
                doctor: req.user.doctorProfile,
                status: appointment.status
            },
            {
                $set: updateFields
            },
            { new: true }
        )
            .populate('patient', 'name email')
            .populate('doctor', 'name specialization');

        if (!updatedAppointment) {
            return res.status(409).json({
                message: 'Appointment status has changed. Refresh and try again.'
            });
        }

        if (status === 'Confirmed') {
            await notify(req, {
                recipient: appointment.patient,
                title: 'Appointment Confirmed',
                message: `Your appointment with Dr. ${appointment.doctor.name} has been confirmed.`,
                type: 'Appointment',
                relatedAppointment: appointment._id
            });
        }

        if (status === 'Completed') {
            await notify(req, {
                recipient: appointment.patient,
                title: 'Appointment Completed',
                message: `Your appointment with Dr. ${appointment.doctor.name} has been marked as completed.`,
                type: 'Appointment',
                relatedAppointment: appointment._id
            });
        }

        return res.status(200).json({
            message: `Appointment ${status.toLowerCase()} successfully.`,
            appointment: updatedAppointment
        });

    } catch (error) {
        console.error('Update appointment status error:', error);

        return res.status(500).json({
            message: 'Unable to update appointment status.'
        });
    }
};


module.exports = {
    bookAppointment,
    getPatientAppointments,
    cancelPatientAppointment,
    cancelAdminAppointment,
    getAllAppointments,
    getDoctorAppointments,
    updateDoctorAppointmentStatus
};
