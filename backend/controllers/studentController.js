const Student = require('../models/Student');
const Attendance = require('../models/Attendance');
const AttendanceSession = require('../models/AttendanceSession');
const Subject = require('../models/Subject');
const Leave = require('../models/Leave');
const Notification = require('../models/Notification');
const { validateQRToken } = require('../services/qrService');
const { verifyGPSLocation } = require('../utils/gps');
const { createNotification } = require('../services/notificationService');
const Faculty = require('../models/Faculty');

/**
 * @route   GET /api/student/dashboard
 */
const getStudentDashboard = async (req, res, next) => {
  try {
    const student = await Student.findOne({ userId: req.user._id });
    if (!student) return res.status(404).json({ success: false, message: 'Student profile not found.' });

    const allAttendance = await Attendance.find({ student: student._id });
    const present = allAttendance.filter((a) => a.status === 'present').length;
    const total = allAttendance.length;
    const percentage = total > 0 ? Math.round((present / total) * 100) : 0;

    // Subject-wise attendance
    const subjectStats = await Attendance.aggregate([
      { $match: { student: student._id } },
      {
        $group: {
          _id: '$subject',
          total: { $sum: 1 },
          present: { $sum: { $cond: [{ $eq: ['$status', 'present'] }, 1, 0] } },
        },
      },
      {
        $lookup: {
          from: 'subjects',
          localField: '_id',
          foreignField: '_id',
          as: 'subjectInfo',
        },
      },
      { $unwind: { path: '$subjectInfo', preserveNullAndEmptyArrays: true } },
    ]);

    // Monthly trend (last 6 months)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const monthlyTrend = await Attendance.aggregate([
      { $match: { student: student._id, createdAt: { $gte: sixMonthsAgo } } },
      {
        $group: {
          _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
          total: { $sum: 1 },
          present: { $sum: { $cond: [{ $eq: ['$status', 'present'] }, 1, 0] } },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]);

    const isAtRisk = percentage < 75;

    res.status(200).json({
      success: true,
      data: {
        student,
        stats: { present, absent: total - present, total, percentage, isAtRisk },
        subjectStats,
        monthlyTrend,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   POST /api/student/mark-attendance
 * @desc    Student marks attendance by submitting scanned QR data + GPS
 */
const markAttendance = async (req, res, next) => {
  try {
    const io = req.app.get('io');
    const student = await Student.findOne({ userId: req.user._id });
    if (!student) return res.status(404).json({ success: false, message: 'Student profile not found. Please contact admin.' });

    const { sessionId, token, latitude, longitude, accuracy } = req.body;

    if (!sessionId || !token) {
      return res.status(400).json({ success: false, message: 'Invalid QR data. Please scan a valid attendance QR code.' });
    }

    // 1. Validate QR token
    const qrResult = await validateQRToken(sessionId, token);
    if (!qrResult.valid) {
      return res.status(400).json({ success: false, message: qrResult.message });
    }

    const session = qrResult.session;

    // 2. Check student department/semester matches session
    if (student.department !== session.department || student.semester !== session.semester) {
      return res.status(403).json({
        success: false,
        message: `You are not enrolled in this class. Your department: ${student.department} (Sem ${student.semester}), Session: ${session.department} (Sem ${session.semester}).`,
      });
    }

    // 3. Check duplicate attendance
    const existing = await Attendance.findOne({ student: student._id, session: session._id });
    if (existing) {
      return res.status(409).json({ success: false, message: 'Attendance already marked for this session.' });
    }

    // 4. GPS Verification
    let gpsResult = { valid: true, distance: 0 };
    try {
      gpsResult = verifyGPSLocation(session.latitude, session.longitude, latitude, longitude, session.radius);
    } catch (gpsErr) {
      console.error('GPS verification error:', gpsErr);
      // If GPS check is skipped in dev, allow through
      if (process.env.SKIP_GPS_CHECK !== 'true') {
        return res.status(400).json({ success: false, message: 'GPS verification failed. Please enable location services.' });
      }
      gpsResult = { valid: true, distance: 0, message: 'GPS check bypassed' };
    }

    if (!gpsResult.valid) {
      return res.status(400).json({ success: false, message: gpsResult.message });
    }

    // 5. Record attendance
    const attendance = await Attendance.create({
      student: student._id,
      subject: session.subject,
      session: session._id,
      faculty: session.faculty,
      status: 'present',
      date: session.date,
      location: { latitude, longitude, accuracy, distance: gpsResult.distance },
      gpsVerified: gpsResult.valid,
      ipAddress: req.ip,
      deviceInfo: req.headers['user-agent'],
    });

    const populated = await Attendance.findById(attendance._id)
      .populate({ path: 'student', populate: { path: 'userId', select: 'name' } })
      .populate('subject', 'subjectName');

    // 6. Emit real-time update to faculty
    if (io) {
      io.to(`session_${session.sessionId}`).emit('student_marked', {
        student: { name: req.user.name, enrollmentNo: student.enrollmentNo },
        markedAt: attendance.markedAt,
        sessionId: session.sessionId,
      });
    }

    res.status(201).json({
      success: true,
      message: 'Attendance marked successfully!',
      data: attendance,
    });
  } catch (error) {
    console.error('markAttendance error:', error);
    next(error);
  }
};


/**
 * @route   GET /api/student/attendance
 * @desc    Get student attendance history with filters
 */
const getAttendanceHistory = async (req, res, next) => {
  try {
    const student = await Student.findOne({ userId: req.user._id });
    const { subject, month, year, startDate, endDate, page = 1, limit = 20 } = req.query;

    let filter = { student: student._id };

    if (subject) filter.subject = subject;
    if (startDate && endDate) {
      filter.date = { $gte: startDate, $lte: endDate };
    } else if (month && year) {
      const monthStr = month.toString().padStart(2, '0');
      filter.date = { $gte: `${year}-${monthStr}-01`, $lte: `${year}-${monthStr}-31` };
    }

    const attendance = await Attendance.find(filter)
      .populate('subject', 'subjectName subjectCode')
      .populate({ path: 'faculty', populate: { path: 'userId', select: 'name' } })
      .sort({ date: -1, markedAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    const total = await Attendance.countDocuments(filter);

    res.status(200).json({
      success: true,
      data: attendance,
      pagination: { page: parseInt(page), total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/student/subjects
 * @desc    Get subjects for student's dept/semester
 */
const getMySubjects = async (req, res, next) => {
  try {
    const student = await Student.findOne({ userId: req.user._id });
    const subjects = await Subject.find({
      department: student.department,
      semester: student.semester,
    }).populate({ path: 'faculty', populate: { path: 'userId', select: 'name' } });

    res.status(200).json({ success: true, data: subjects });
  } catch (error) {
    next(error);
  }
};

// ========= LEAVES =========

const applyLeave = async (req, res, next) => {
  try {
    const io = req.app.get('io');
    const student = await Student.findOne({ userId: req.user._id });
    const { fromDate, toDate, reason, leaveType } = req.body;

    const leave = await Leave.create({
      student: student._id,
      fromDate,
      toDate,
      reason,
      leaveType: leaveType || 'personal',
    });

    // Notify all faculty in student's dept
    const facultyList = await Faculty.find({ department: student.department });
    for (const f of facultyList) {
      const fUser = await require('../models/User').findById(f.userId);
      if (fUser) {
        await createNotification(
          io,
          f.userId,
          'Leave Request',
          `${req.user.name} has applied for leave from ${new Date(fromDate).toDateString()} to ${new Date(toDate).toDateString()}.`,
          'leave_request'
        );
      }
    }

    res.status(201).json({ success: true, message: 'Leave application submitted.', data: leave });
  } catch (error) {
    next(error);
  }
};

const getMyLeaves = async (req, res, next) => {
  try {
    const student = await Student.findOne({ userId: req.user._id });
    const leaves = await Leave.find({ student: student._id })
      .populate('reviewedBy', 'name')
      .sort({ createdAt: -1 });
    res.status(200).json({ success: true, data: leaves });
  } catch (error) {
    next(error);
  }
};

const reviewLeave = async (req, res, next) => {
  try {
    const io = req.app.get('io');
    const { status, remarks } = req.body;

    const leave = await Leave.findByIdAndUpdate(
      req.params.id,
      { status, remarks, reviewedBy: req.user._id, reviewedAt: new Date() },
      { new: true }
    ).populate('student');

    if (!leave) return res.status(404).json({ success: false, message: 'Leave not found.' });

    // Notify student
    const studentUser = await Student.findById(leave.student._id);
    if (studentUser) {
      await createNotification(
        io,
        studentUser.userId,
        `Leave ${status.charAt(0).toUpperCase() + status.slice(1)}`,
        `Your leave request has been ${status}.${remarks ? ` Remarks: ${remarks}` : ''}`,
        status === 'approved' ? 'leave_approved' : 'leave_rejected'
      );
    }

    res.status(200).json({ success: true, message: `Leave ${status}.`, data: leave });
  } catch (error) {
    next(error);
  }
};

const getAllLeaves = async (req, res, next) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    let filter = {};
    if (status) filter.status = status;

    const leaves = await Leave.find(filter)
      .populate({ path: 'student', populate: { path: 'userId', select: 'name email' } })
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    const total = await Leave.countDocuments(filter);
    res.status(200).json({ success: true, data: leaves, pagination: { page: parseInt(page), total } });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getStudentDashboard,
  markAttendance,
  getAttendanceHistory,
  getMySubjects,
  applyLeave,
  getMyLeaves,
  reviewLeave,
  getAllLeaves,
};
