const express = require('express');
const router = express.Router();
const { login, registerStudent, registerFaculty, getMe, changePassword } = require('../controllers/authController');
const { protect } = require('../middlewares/auth');

router.post('/login', login);
router.post('/register/student', registerStudent);
router.post('/register/faculty', registerFaculty);
router.get('/me', protect, getMe);
router.put('/change-password', protect, changePassword);

module.exports = router;
