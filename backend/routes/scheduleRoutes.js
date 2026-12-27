
const express = require('express');
const router = express.Router();

const {
    addDoctorSchedule,
    getDoctorSchedules,
    deactivateSchedule,
    deleteSchedule,
    getAvailableDoctorSchedules
} = require('../controllers/scheduleController');

const {
    protect,
    authorizeRoles
} = require('../middleware/authMiddleware');

const asyncHandler = require('../middleware/asyncHandler');

// DOCTOR: Add availability
router.post(
    '/doctor/schedules',
    protect,
    authorizeRoles('doctor'),
    asyncHandler(addDoctorSchedule)
);

// DOCTOR: Get own schedules
router.get(
    '/doctor/schedules',
    protect,
    authorizeRoles('doctor'),
    asyncHandler(getDoctorSchedules)
);

// DOCTOR: Deactivate schedule
router.patch(
    '/doctor/schedules/:id',
    protect,
    authorizeRoles('doctor'),
    asyncHandler(deactivateSchedule)
);

// DOCTOR: Delete schedule
router.delete(
    '/doctor/schedules/:id',
    protect,
    authorizeRoles('doctor'),
    asyncHandler(deleteSchedule)
);

// PUBLIC: Get available schedules for a doctor
router.get(
    '/doctors/:doctorId/schedules',
    asyncHandler(getAvailableDoctorSchedules)
);

module.exports = router;
