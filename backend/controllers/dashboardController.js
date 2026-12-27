
const Doctor = require('../models/doctor');
const User = require('../models/User');
const Appointment = require('../models/appointment');


// 1. PATIENT DASHBOARD
const getPatientDashboard = async (req, res) => {
    return res.json({
        success: true,
        message: 'Welcome to Patient Dashboard'
    });
};


// 2. DOCTOR DASHBOARD
const getDoctorDashboard = async (req, res) => {
    try {
        const doctorId = req.user.doctorProfile;

        if (!doctorId) {
            return res.status(404).json({
                success: false,
                message: 'Doctor profile not linked'
            });
        }

        const doctor = await Doctor.findById(doctorId);

        if (!doctor) {
            return res.status(404).json({
                success: false,
                message: 'Doctor profile not found'
            });
        }

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);

        const [
            totalAppointments,
            pendingAppointments,
            confirmedAppointments,
            completedAppointments,
            cancelledAppointments,
            todayAppointments,
            upcomingAppointments
        ] = await Promise.all([

            Appointment.countDocuments({
                doctor: doctorId
            }),

            Appointment.countDocuments({
                doctor: doctorId,
                status: 'Pending'
            }),

            Appointment.countDocuments({
                doctor: doctorId,
                status: 'Confirmed'
            }),

            Appointment.countDocuments({
                doctor: doctorId,
                status: 'Completed'
            }),

            Appointment.countDocuments({
                doctor: doctorId,
                status: 'Cancelled'
            }),

            Appointment.find({
                doctor: doctorId,
                appointmentDate: {
                    $gte: today,
                    $lt: tomorrow
                }
            })
                .populate('patient', 'name email')
                .sort({ appointmentTime: 1 }),

            Appointment.find({
                doctor: doctorId,
                appointmentDate: { $gte: today },
                status: {
                    $in: ['Pending', 'Confirmed']
                }
            })
                .populate('patient', 'name email')
                .sort({
                    appointmentDate: 1,
                    appointmentTime: 1
                })
                .limit(10)
        ]);

        return res.json({
            success: true,

            doctor: {
                id: doctor._id,
                name: doctor.name,
                specialization: doctor.specialization
            },

            stats: {
                totalAppointments,
                pendingAppointments,
                confirmedAppointments,
                completedAppointments,
                cancelledAppointments
            },

            todayAppointments,
            upcomingAppointments
        });

    } catch (error) {
        console.error('Doctor Dashboard Error:', error);

        return res.status(500).json({
            success: false,
            message: 'Failed to load doctor dashboard'
        });
    }
};


// 3. ADMIN DASHBOARD
const getAdminDashboard = async (req, res) => {
    try {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);

        const [
            totalDoctors,
            totalPatients,
            totalAppointments,
            pendingAppointments,
            confirmedAppointments,
            completedAppointments,
            cancelledAppointments,
            todayAppointments,
            recentAppointments
        ] = await Promise.all([

            Doctor.countDocuments(),

            User.countDocuments({
                role: 'patient'
            }),

            Appointment.countDocuments(),

            Appointment.countDocuments({
                status: 'Pending'
            }),

            Appointment.countDocuments({
                status: 'Confirmed'
            }),

            Appointment.countDocuments({
                status: 'Completed'
            }),

            Appointment.countDocuments({
                status: 'Cancelled'
            }),

            Appointment.countDocuments({
                appointmentDate: {
                    $gte: today,
                    $lt: tomorrow
                }
            }),

            Appointment.find()
                .populate('patient', 'name email')
                .populate('doctor', 'name specialization')
                .sort({ createdAt: -1 })
                .limit(10)
        ]);

        return res.status(200).json({
            success: true,

            stats: {
                totalDoctors,
                totalPatients,
                totalAppointments,
                pendingAppointments,
                confirmedAppointments,
                completedAppointments,
                cancelledAppointments,
                todayAppointments
            },

            recentAppointments
        });

    } catch (error) {
        console.error('Admin Dashboard Error:', error);

        return res.status(500).json({
            success: false,
            message: 'Failed to load admin dashboard'
        });
    }
};


module.exports = {
    getPatientDashboard,
    getDoctorDashboard,
    getAdminDashboard
};
