
const express = require('express');
const router = express.Router();

const {
    createDoctorAccount,
    searchDoctors,
    getAllDoctors,
    getDoctorById,
    updateDoctor,
    deleteDoctor,
    uploadDoctorImage
} = require('../controllers/doctorController');
const upload = require('../middleware/uploadMiddleware');
const {
    protect,
    authorizeRoles
} = require('../middleware/authMiddleware');

const asyncHandler = require('../middleware/asyncHandler');


// ADMIN: Create doctor login account
router.post(
    '/admin/doctors/:doctorId/account',
    protect,
    authorizeRoles('admin'),
    asyncHandler(createDoctorAccount)
);


// Search doctors
router.get('/', asyncHandler(searchDoctors));


// Get all doctors
router.get('/doctors', asyncHandler(getAllDoctors));


// Get doctor by ID
router.get('/doctors/:id', asyncHandler(getDoctorById));


// Admin: Update doctor
router.put(
    '/doctors/:id',
    protect,
    authorizeRoles('admin'),
    asyncHandler(updateDoctor)
);

// ADMIN: UPLOAD DOCTOR PROFILE IMAGE
router.patch(
    '/admin/doctors/:id/image',
    protect,
    authorizeRoles('admin'),
    upload.single('image'),
    asyncHandler(uploadDoctorImage)
);


// Admin: Delete doctor
router.delete(
    '/admin/doctors/:id',
    protect,
    authorizeRoles('admin'),
    asyncHandler(deleteDoctor)
);


module.exports = router;
