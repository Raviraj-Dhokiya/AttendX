const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middlewares/auth');
const {
  getStudentDashboard,
  markAttendance,
  getAttendanceHistory,
  getMySubjects,
  applyLeave,
  getMyLeaves,
  reviewLeave,
  getAllLeaves,
} = require('../controllers/studentController');

// Student-only routes
router.get('/dashboard', protect, authorize('student'), getStudentDashboard);
router.post('/mark-attendance', protect, authorize('student'), markAttendance);
router.get('/attendance', protect, authorize('student'), getAttendanceHistory);
router.get('/subjects', protect, authorize('student'), getMySubjects);
router.post('/leaves', protect, authorize('student'), applyLeave);
router.get('/leaves', protect, authorize('student'), getMyLeaves);

// Faculty/Admin can review leaves
router.get('/all-leaves', protect, authorize('faculty', 'admin'), getAllLeaves);
router.put('/leaves/:id/review', protect, authorize('faculty', 'admin'), reviewLeave);

module.exports = router;
