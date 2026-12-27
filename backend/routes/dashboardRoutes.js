
const express = require('express');
const router = express.Router();

const {
    getPatientDashboard,
    getDoctorDashboard,
    getAdminDashboard
} = require('../controllers/dashboardController');

const {
    protect,
    authorizeRoles
} = require('../middleware/authMiddleware');

const asyncHandler = require('../middleware/asyncHandler');

// PATIENT DASHBOARD
router.get(
    '/patient/dashboard',
    protect,
    authorizeRoles('patient'),
    asyncHandler(getPatientDashboard)
);

// DOCTOR DASHBOARD
router.get(
    '/doctor/dashboard',
    protect,
    authorizeRoles('doctor'),
    asyncHandler(getDoctorDashboard)
);

// ADMIN DASHBOARD
router.get(
    '/admin/dashboard',
    protect,
    authorizeRoles('admin'),
    asyncHandler(getAdminDashboard)
);

module.exports = router;
