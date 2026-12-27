
const express = require('express');
const router = express.Router();

const {
    bookAppointment,
    getPatientAppointments,
    cancelPatientAppointment,
    cancelAdminAppointment,
    getAllAppointments,
    getDoctorAppointments,
    updateDoctorAppointmentStatus
} = require('../controllers/appointmentController');

const {
    protect,
    authorizeRoles
} = require('../middleware/authMiddleware');

const asyncHandler = require('../middleware/asyncHandler');


// PATIENT: Book appointment
router.post(
    '/appointments',
    protect,
    authorizeRoles('patient'),
    asyncHandler(bookAppointment)
);


// PATIENT: Get own appointments
router.get(
    '/patient/appointments',
    protect,
    authorizeRoles('patient'),
    asyncHandler(getPatientAppointments)
);


// PATIENT: Cancel appointment
router.patch(
    '/patient/appointments/:id/cancel',
    protect,
    authorizeRoles('patient'),
    asyncHandler(cancelPatientAppointment)
);


// ADMIN: Cancel appointment
router.patch(
    '/admin/appointments/:id/cancel',
    protect,
    authorizeRoles('admin'),
    asyncHandler(cancelAdminAppointment)
);


// ADMIN: Get all appointments
router.get(
    '/admin/appointments',
    protect,
    authorizeRoles('admin'),
    asyncHandler(getAllAppointments)
);


// DOCTOR: Get own appointments
router.get(
    '/doctor/appointments',
    protect,
    authorizeRoles('doctor'),
    asyncHandler(getDoctorAppointments)
);


// DOCTOR: Update appointment status
router.patch(
    '/doctor/appointments/:id/status',
    protect,
    authorizeRoles('doctor'),
    asyncHandler(updateDoctorAppointmentStatus)
);


module.exports = router;
