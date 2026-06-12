const Faculty = require('../models/Faculty');
const AttendanceSession = require('../models/AttendanceSession');
const Attendance = require('../models/Attendance');
const Student = require('../models/Student');
const Subject = require('../models/Subject');
const { generateQRCodeImage, rotateSessionQR } = require('../services/qrService');
const { createNotification } = require('../services/notificationService');
const { v4: uuidv4 } = require('uuid');

/**
 * @route   GET /api/faculty/dashboard
 */
const getFacultyDashboard = async (req, res, next) => {
  try {
    const faculty = await Faculty.findOne({ userId: req.user._id });
    if (!faculty) return res.status(404).json({ success: false, message: 'Faculty profile not found.' });

    const today = new Date().toISOString().split('T')[0];

    const subjects = await Subject.find({ faculty: faculty._id });
    const subjectIds = subjects.map((s) => s._id);

    const [todaySessions, totalStudents] = await Promise.all([
      AttendanceSession.countDocuments({ faculty: faculty._id, date: today }),
      Student.countDocuments({ department: faculty.department }),
    ]);

    const todayAttendance = await Attendance.find({ faculty: faculty._id, date: today });
    const attendancePct =
      todayAttendance.length > 0
        ? Math.round(
            (todayAttendance.filter((a) => a.status === 'present').length / todayAttendance.length) * 100
          )
        : 0;

    res.status(200).json({
      success: true,
      data: {
        faculty,
        stats: {
          todayLectures: todaySessions,
          attendanceTakenToday: todayAttendance.length,
          totalStudents,
          attendancePercentage: attendancePct,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   POST /api/faculty/sessions
 * @desc    Create attendance session and generate first QR
 */
const createSession = async (req, res, next) => {
  try {
    const io = req.app.get('io');
    const faculty = await Faculty.findOne({ userId: req.user._id });
    if (!faculty) return res.status(404).json({ success: false, message: 'Faculty profile not found.' });

    const { subjectId, classroom, latitude, longitude, semester, department } = req.body;

    // Check if active session already exists for this faculty/subject today
    const existing = await AttendanceSession.findOne({
      faculty: faculty._id,
      subject: subjectId,
      date: new Date().toISOString().split('T')[0],
      active: true,
    });

    if (existing) {
      return res.status(400).json({
        success: false,
        message: 'An active session already exists for this subject today.',
      });
    }

    const lat = latitude || parseFloat(process.env.DEFAULT_LAT);
    const lng = longitude || parseFloat(process.env.DEFAULT_LNG);
    const qrToken = uuidv4();
    const qrExpiresAt = new Date(Date.now() + 60 * 1000);

    const session = await AttendanceSession.create({
      faculty: faculty._id,
      subject: subjectId,
      department: department || faculty.department,
      semester: semester || 1,
      classroom: classroom || 'Main Hall',
      latitude: lat,
      longitude: lng,
      currentQRToken: qrToken,
      qrExpiresAt,
    });

    const qrImage = await generateQRCodeImage(session.sessionId, qrToken);

    // Emit session start to faculty's room
    if (io) {
      io.to(`faculty_${faculty._id}`).emit('session_started', {
        sessionId: session.sessionId,
        qrImage,
        expiresAt: qrExpiresAt,
      });
    }

    res.status(201).json({
      success: true,
      message: 'Attendance session started.',
      data: { session, qrImage, qrExpiresAt },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   POST /api/faculty/sessions/:sessionId/refresh-qr
 * @desc    Refresh/rotate QR code for active session
 */
const refreshQR = async (req, res, next) => {
  try {
    const io = req.app.get('io');
    const faculty = await Faculty.findOne({ userId: req.user._id });

    const result = await rotateSessionQR(req.params.sessionId);
    if (!result) {
      return res.status(404).json({ success: false, message: 'Session not found or already closed.' });
    }

    // Emit new QR to faculty room
    if (io) {
      io.to(`faculty_${faculty._id}`).emit('qr_refreshed', {
        qrImage: result.qrImage,
        expiresAt: result.expiresAt,
      });
    }

    res.status(200).json({
      success: true,
      data: { qrImage: result.qrImage, expiresAt: result.expiresAt },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   PUT /api/faculty/sessions/:sessionId/end
 * @desc    End an active session
 */
const endSession = async (req, res, next) => {
  try {
    const session = await AttendanceSession.findOneAndUpdate(
      { sessionId: req.params.sessionId, active: true },
      { active: false, endedAt: new Date() },
      { new: true }
    );

    if (!session) return res.status(404).json({ success: false, message: 'Session not found.' });

    res.status(200).json({ success: true, message: 'Session ended.', data: session });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/faculty/sessions/:sessionId/attendance
 * @desc    Get real-time attendance list for a session
 */
const getSessionAttendance = async (req, res, next) => {
  try {
    const session = await AttendanceSession.findOne({ sessionId: req.params.sessionId })
      .populate('subject', 'subjectName subjectCode');

    if (!session) return res.status(404).json({ success: false, message: 'Session not found.' });

    const attendance = await Attendance.find({ session: session._id })
      .populate({ path: 'student', populate: { path: 'userId', select: 'name email' } })
      .sort({ markedAt: -1 });

    // Get total students in dept/semester
    const totalStudents = await Student.countDocuments({
      department: session.department,
      semester: session.semester,
    });

    res.status(200).json({
      success: true,
      data: {
        session,
        attendance,
        stats: {
          present: attendance.filter((a) => a.status === 'present').length,
          total: totalStudents,
          percentage: totalStudents
            ? Math.round((attendance.filter((a) => a.status === 'present').length / totalStudents) * 100)
            : 0,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/faculty/sessions
 * @desc    Get faculty's past sessions
 */
const getMySessions = async (req, res, next) => {
  try {
    const faculty = await Faculty.findOne({ userId: req.user._id });
    const { page = 1, limit = 10 } = req.query;

    const sessions = await AttendanceSession.find({ faculty: faculty._id })
      .populate('subject', 'subjectName subjectCode')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    const total = await AttendanceSession.countDocuments({ faculty: faculty._id });

    res.status(200).json({
      success: true,
      data: sessions,
      pagination: { page: parseInt(page), limit: parseInt(limit), total },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/faculty/active-session
 * @desc    Get faculty's current active session (if any)
 */
const getActiveSession = async (req, res, next) => {
  try {
    const faculty = await Faculty.findOne({ userId: req.user._id });
    const today = new Date().toISOString().split('T')[0];

    const session = await AttendanceSession.findOne({
      faculty: faculty._id,
      active: true,
      date: today,
    }).populate('subject', 'subjectName subjectCode');

    if (!session) {
      return res.status(200).json({ success: true, data: null });
    }

    const qrImage = await generateQRCodeImage(session.sessionId, session.currentQRToken);

    res.status(200).json({
      success: true,
      data: { session, qrImage, qrExpiresAt: session.qrExpiresAt },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getFacultyDashboard,
  createSession,
  refreshQR,
  endSession,
  getSessionAttendance,
  getMySessions,
  getActiveSession,
};
