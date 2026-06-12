const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middlewares/auth');
const {
  getFacultyDashboard,
  createSession,
  refreshQR,
  endSession,
  getSessionAttendance,
  getMySessions,
  getActiveSession,
} = require('../controllers/facultyController');

const auth = [protect, authorize('faculty', 'admin')];

router.get('/dashboard', ...auth, getFacultyDashboard);
router.get('/sessions', ...auth, getMySessions);
router.get('/active-session', ...auth, getActiveSession);
router.post('/sessions', ...auth, createSession);
router.post('/sessions/:sessionId/refresh-qr', ...auth, refreshQR);
router.put('/sessions/:sessionId/end', ...auth, endSession);
router.get('/sessions/:sessionId/attendance', protect, getSessionAttendance);

module.exports = router;
