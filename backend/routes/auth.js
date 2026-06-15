const express = require('express');
const router = express.Router();
const { login, registerStudent, registerFaculty, getMe, changePassword, verifyEmail, resendOTP } = require('../controllers/authController');
const { protect } = require('../middlewares/auth');

router.post('/login', login);
router.post('/register/student', registerStudent);
router.post('/register/faculty', registerFaculty);
router.post('/verify-email', verifyEmail);
router.post('/resend-otp', resendOTP);
router.get('/me', protect, getMe);
router.put('/change-password', protect, changePassword);

module.exports = router;
