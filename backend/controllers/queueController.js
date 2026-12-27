
const mongoose = require('mongoose');

const Schedule = require('../models/schedule');
const Appointment = require('../models/appointment');

const sendNotification = require('../utils/sendNotification');


// 1. DOCTOR: Get queue for a schedule
const getDoctorQueue = async (req, res) => {
    try {
        const { scheduleId } = req.params;

        if (!mongoose.isValidObjectId(scheduleId)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid schedule ID'
            });
        }

        const schedule = await Schedule.findOne({
            _id: scheduleId,
            doctorId: req.user.doctorProfile
        });

        if (!schedule) {
            return res.status(404).json({
                success: false,
                message: 'Schedule not found'
            });
        }

        const appointments = await Appointment.find({
            schedule: scheduleId,
            doctor: req.user.doctorProfile,
            status: { $in: ['Pending', 'Confirmed'] },
            queueStatus: { $in: ['Waiting', 'Serving'] }
        })
            .populate('patient', 'name email')
            .sort({ tokenNumber: 1 });

        const currentPatient = appointments.find(
            appointment => appointment.queueStatus === 'Serving'
        ) || null;

        const waitingPatients = appointments.filter(
            appointment => appointment.queueStatus === 'Waiting'
        );

        return res.json({
            success: true,
            schedule,
            currentPatient,
            waitingPatients,
            totalWaiting: waitingPatients.length
        });

    } catch (error) {
        console.error('Get queue error:', error);

        return res.status(500).json({
            success: false,
            message: 'Failed to fetch queue'
        });
    }
};


// 2. DOCTOR: Call next patient
const callNextPatient = async (req, res) => {
    try {
        const { scheduleId } = req.params;

        if (!mongoose.isValidObjectId(scheduleId)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid schedule ID'
            });
        }

        const schedule = await Schedule.findOne({
            _id: scheduleId,
            doctorId: req.user.doctorProfile
        });

        if (!schedule) {
            return res.status(404).json({
                success: false,
                message: 'Schedule not found'
            });
        }

        const currentPatient = await Appointment.findOne({
            schedule: scheduleId,
            queueStatus: 'Serving',
            status: { $in: ['Pending', 'Confirmed'] }
        });

        if (currentPatient) {
            return res.status(409).json({
                success: false,
                message: 'Complete or skip the current patient first'
            });
        }

        const nextPatient = await Appointment.findOneAndUpdate(
            {
                schedule: scheduleId,
                doctor: req.user.doctorProfile,
                status: { $in: ['Pending', 'Confirmed'] },
                queueStatus: 'Waiting'
            },
            {
                $set: {
                    queueStatus: 'Serving',
                    calledAt: new Date()
                }
            },
            {
                new: true,
                sort: { tokenNumber: 1 }
            }
        )
            .populate('patient', 'name email')
            .populate('doctor', 'name specialization');

        if (!nextPatient) {
            return res.status(404).json({
                success: false,
                message: 'No patients are waiting'
            });
        }

        await Schedule.updateOne(
            { _id: scheduleId },
            {
                $set: {
                    currentServingToken: nextPatient.tokenNumber
                }
            }
        );

        // Send notification to patient
        await sendNotification(
            {
                recipient: nextPatient.patient._id,
                title: 'Your Turn Has Arrived',
                message: `Dr. ${nextPatient.doctor.name} is ready to see you. Your token number is ${nextPatient.tokenNumber}. Please proceed to the consultation room.`,
                type: 'Queue',
                relatedAppointment: nextPatient._id
            },
            req.app.get('io')
        );

        // Send live queue update using Socket.IO
        const io = req.app.get('io');

        if (io) {
            io.to(`user:${nextPatient.patient._id}`).emit(
                'queue:update',
                {
                    appointmentId: nextPatient._id,
                    queueStatus: 'Serving',
                    tokenNumber: nextPatient.tokenNumber,
                    currentServingToken: nextPatient.tokenNumber
                }
            );
        }

        return res.json({
            success: true,
            message: 'Next patient called successfully',
            appointment: nextPatient
        });

    } catch (error) {
        console.error('Call next error:', error);

        return res.status(500).json({
            success: false,
            message: 'Failed to call next patient'
        });
    }
};


// 3. DOCTOR: Complete current patient
const completePatient = async (req, res) => {
    try {
        const { appointmentId } = req.params;

        if (!mongoose.isValidObjectId(appointmentId)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid appointment ID'
            });
        }

        const appointment = await Appointment.findOneAndUpdate(
            {
                _id: appointmentId,
                doctor: req.user.doctorProfile,
                status: { $in: ['Pending', 'Confirmed'] },
                queueStatus: 'Serving'
            },
            {
                $set: {
                    status: 'Completed',
                    queueStatus: 'Served',
                    servedAt: new Date()
                }
            },
            { new: true }
        ).populate('patient', 'name email');

        if (!appointment) {
            return res.status(404).json({
                success: false,
                message: 'Currently serving appointment not found'
            });
        }

        return res.json({
            success: true,
            message: 'Patient consultation completed',
            appointment
        });

    } catch (error) {
        console.error('Complete appointment error:', error);

        return res.status(500).json({
            success: false,
            message: 'Failed to complete appointment'
        });
    }
};


// 4. DOCTOR: Skip current patient
const skipPatient = async (req, res) => {
    try {
        const { appointmentId } = req.params;

        if (!mongoose.isValidObjectId(appointmentId)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid appointment ID'
            });
        }

        const appointment = await Appointment.findOne({
            _id: appointmentId,
            doctor: req.user.doctorProfile,
            status: { $in: ['Pending', 'Confirmed'] },
            queueStatus: 'Serving'
        });

        if (!appointment) {
            return res.status(404).json({
                success: false,
                message: 'Currently serving appointment not found'
            });
        }

        const updatedAppointment = await Appointment.findOneAndUpdate(
            {
                _id: appointmentId,
                doctor: req.user.doctorProfile,
                status: appointment.status,
                queueStatus: 'Serving'
            },
            {
                $set: {
                    status: 'Cancelled',
                    queueStatus: 'Skipped'
                }
            },
            { new: true }
        );

        if (!updatedAppointment) {
            return res.status(409).json({
                success: false,
                message: 'Appointment has already changed'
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
                    _id: appointmentId,
                    status: 'Cancelled',
                    queueStatus: 'Skipped'
                },
                {
                    $set: {
                        status: appointment.status,
                        queueStatus: 'Serving'
                    }
                }
            );

            return res.status(409).json({
                success: false,
                message: 'Unable to release appointment slot'
            });
        }

        return res.json({
            success: true,
            message: 'Patient skipped successfully',
            appointment: updatedAppointment
        });

    } catch (error) {
        console.error('Skip appointment error:', error);

        return res.status(500).json({
            success: false,
            message: 'Failed to skip patient'
        });
    }
};


// 5. PATIENT: Check live queue status
const getPatientQueueStatus = async (req, res) => {
    try {
        const { appointmentId } = req.params;

        if (!mongoose.isValidObjectId(appointmentId)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid appointment ID'
            });
        }

        // Find appointment belonging to logged-in patient
        const appointment = await Appointment.findOne({
            _id: appointmentId,
            patient: req.user._id
        }).populate('doctor', 'name specialization');

        if (!appointment) {
            return res.status(404).json({
                success: false,
                message: 'Appointment not found'
            });
        }

        const schedule = await Schedule.findById(
            appointment.schedule
        );

        if (!schedule) {
            return res.status(404).json({
                success: false,
                message: 'Schedule not found'
            });
        }

        // Find the patient currently being served
        const currentPatient = await Appointment.findOne({
            schedule: schedule._id,
            doctor: appointment.doctor._id,
            queueStatus: 'Serving',
            status: { $in: ['Pending', 'Confirmed'] }
        }).select('tokenNumber');

        // Count waiting patients with lower token numbers
        const patientsAhead = await Appointment.countDocuments({
            schedule: schedule._id,
            doctor: appointment.doctor._id,
            queueStatus: 'Waiting',
            status: { $in: ['Pending', 'Confirmed'] },
            tokenNumber: { $lt: appointment.tokenNumber }
        });

        // Approximate waiting time
        const AVERAGE_CONSULTATION_MINUTES = 10;

        let estimatedWaitMinutes = 0;

        if (appointment.queueStatus === 'Waiting') {
            estimatedWaitMinutes =
                (patientsAhead + (currentPatient ? 1 : 0)) *
                AVERAGE_CONSULTATION_MINUTES;
        }

        return res.status(200).json({
            success: true,

            queue: {
                appointmentId: appointment._id,
                doctor: appointment.doctor,
                appointmentDate: appointment.appointmentDate,
                appointmentTime: appointment.appointmentTime,

                tokenNumber: appointment.tokenNumber,

                currentServingToken:
                    currentPatient?.tokenNumber || 0,

                patientsAhead,

                estimatedWaitMinutes,

                queueStatus: appointment.queueStatus,
                appointmentStatus: appointment.status
            }
        });

    } catch (error) {
        console.error('Patient queue error:', error);

        return res.status(500).json({
            success: false,
            message: 'Failed to fetch queue status'
        });
    }
};


module.exports = {
    getDoctorQueue,
    callNextPatient,
    completePatient,
    skipPatient,
    getPatientQueueStatus
};
