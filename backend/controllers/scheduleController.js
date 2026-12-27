
const mongoose = require('mongoose');
const Schedule = require('../models/schedule');

// 1. Add doctor availability
const addDoctorSchedule = async (req, res) => {
    try {
        const {
            date,
            startTime,
            endTime,
            maxAppointments
        } = req.body;

        const doctorId = req.user.doctorProfile;

        if (!doctorId) {
            return res.status(400).json({
                message: 'Doctor profile not linked to this account'
            });
        }

        if (
    !date ||
    !startTime ||
    !endTime ||
    maxAppointments === undefined ||
    maxAppointments === null ||
    maxAppointments === ''
) {
            return res.status(400).json({
                message: 'All fields are required'
            });
        }

        const selectedDate = new Date(`${date}T00:00:00`);

        if (isNaN(selectedDate.getTime())) {
            return res.status(400).json({
                message: 'Invalid date'
            });
        }

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        if (selectedDate < today) {
            return res.status(400).json({
                message: 'Cannot select a past date'
            });
        }

        if (
            !/^([01]\d|2[0-3]):[0-5]\d$/.test(startTime) ||
            !/^([01]\d|2[0-3]):[0-5]\d$/.test(endTime) ||
            startTime >= endTime
        ) {
            return res.status(400).json({
                message: 'Please provide valid start and end times'
            });
        }

        if (
            !Number.isInteger(Number(maxAppointments)) ||
            Number(maxAppointments) < 1
        ) {
            return res.status(400).json({
                message: 'Invalid maximum appointments'
            });
        }

        const existingSchedule = await Schedule.findOne({
            doctorId,
            date: selectedDate,
            isActive: true,
            startTime: { $lt: endTime },
            endTime: { $gt: startTime }
        });

        if (existingSchedule) {
            return res.status(409).json({
                message: 'Schedule overlaps with existing availability'
            });
        }

        const schedule = await Schedule.create({
            doctorId,
            date: selectedDate,
            startTime,
            endTime,
            maxAppointments: Number(maxAppointments)
        });

        return res.status(201).json({
            message: 'Availability added successfully',
            schedule
        });

    } catch (error) {
        console.error('CREATE SCHEDULE ERROR:', error);

        return res.status(500).json({
            message: error.message
        });
    }
};


// 2. Get doctor's schedules
const getDoctorSchedules = async (req, res) => {
    try {
        const doctorId = req.user.doctorProfile;

        if (!doctorId) {
            return res.status(400).json({
                message: 'Doctor profile not linked'
            });
        }

        const schedules = await Schedule.find({
            doctorId
        }).sort({
            date: 1,
            startTime: 1
        });

        return res.status(200).json({
            success: true,
            schedules
        });

    } catch (error) {
        console.error('GET SCHEDULES ERROR:', error);

        return res.status(500).json({
            message: error.message
        });
    }
};


// 3. Deactivate schedule
const deactivateSchedule = async (req, res) => {
    try {
        const doctorId = req.user.doctorProfile;

        const schedule = await Schedule.findOne({
            _id: req.params.id,
            doctorId
        });

        if (!schedule) {
            return res.status(404).json({
                message: 'Schedule not found'
            });
        }

        if (schedule.bookedCount > 0) {
            return res.status(400).json({
                message: 'Cannot deactivate a schedule with bookings'
            });
        }

        schedule.isActive = false;

        await schedule.save();

        return res.status(200).json({
            message: 'Availability deactivated successfully',
            schedule
        });

    } catch (error) {
        console.error('DEACTIVATE SCHEDULE ERROR:', error);

        return res.status(500).json({
            message: error.message
        });
    }
};


// 4. Delete schedule
const deleteSchedule = async (req, res) => {
    try {
        const doctorId = req.user.doctorProfile;

        const schedule = await Schedule.findOne({
            _id: req.params.id,
            doctorId
        });

        if (!schedule) {
            return res.status(404).json({
                message: 'Schedule not found'
            });
        }

        if (schedule.bookedCount > 0) {
            return res.status(400).json({
                message: 'Cannot delete a schedule with bookings'
            });
        }

        await schedule.deleteOne();

        return res.status(200).json({
            message: 'Schedule deleted successfully'
        });

    } catch (error) {
        console.error('DELETE SCHEDULE ERROR:', error);

        return res.status(500).json({
            message: error.message
        });
    }
};


// 5. Get active schedules for a specific doctor (public)
const getAvailableDoctorSchedules = async (req, res) => {
    try {
        const { doctorId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(doctorId)) {
            return res.status(400).json({
                message: 'Invalid doctor ID'
            });
        }

        const schedules = await Schedule.find({
            doctorId,
            isActive: true
        }).sort({
            date: 1,
            startTime: 1
        });

        return res.status(200).json({
            schedules
        });

    } catch (error) {
        console.error('Fetch doctor schedules error:', error);

        return res.status(500).json({
            message: 'Unable to fetch doctor schedules'
        });
    }
};


module.exports = {
    addDoctorSchedule,
    getDoctorSchedules,
    deactivateSchedule,
    deleteSchedule,
    getAvailableDoctorSchedules
};
