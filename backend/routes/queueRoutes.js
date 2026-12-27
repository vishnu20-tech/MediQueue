
const express = require('express');
const router = express.Router();

const {
    getDoctorQueue,
    callNextPatient,
    completePatient,
    skipPatient,
    getPatientQueueStatus
} = require('../controllers/queueController');

const {
    protect,
    authorizeRoles
} = require('../middleware/authMiddleware');

const asyncHandler = require('../middleware/asyncHandler');

// DOCTOR: Get queue for a schedule
router.get(
    '/doctor/queue/:scheduleId',
    protect,
    authorizeRoles('doctor'),
    asyncHandler(getDoctorQueue)
);

// DOCTOR: Call next patient
router.post(
    '/doctor/queue/:scheduleId/next',
    protect,
    authorizeRoles('doctor'),
    asyncHandler(callNextPatient)
);

// DOCTOR: Complete current patient
router.patch(
    '/doctor/queue/:appointmentId/complete',
    protect,
    authorizeRoles('doctor'),
    asyncHandler(completePatient)
);

// DOCTOR: Skip current patient
router.patch(
    '/doctor/queue/:appointmentId/skip',
    protect,
    authorizeRoles('doctor'),
    asyncHandler(skipPatient)
);

// PATIENT: Check live queue status
router.get(
    '/patient/queue/:appointmentId',
    protect,
    authorizeRoles('patient'),
    asyncHandler(getPatientQueueStatus)
);

module.exports = router;
