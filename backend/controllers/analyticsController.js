const Attendance = require('../models/Attendance');
const Student = require('../models/Student');
const Subject = require('../models/Subject');
const Faculty = require('../models/Faculty');
const AttendanceSession = require('../models/AttendanceSession');

/**
 * @route   GET /api/analytics/overview
 */
const getOverview = async (req, res, next) => {
  try {
    const totalSessions = await AttendanceSession.countDocuments();
    const totalRecords = await Attendance.countDocuments();
    const presentRecords = await Attendance.countDocuments({ status: 'present' });
    const overallPercent = totalRecords ? Math.round((presentRecords / totalRecords) * 100) : 0;

    res.status(200).json({
      success: true,
      data: { totalSessions, totalRecords, presentRecords, overallPercent },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/analytics/subject-wise
 */
const getSubjectWise = async (req, res, next) => {
  try {
    const stats = await Attendance.aggregate([
      {
        $group: {
          _id: '$subject',
          total: { $sum: 1 },
          present: { $sum: { $cond: [{ $eq: ['$status', 'present'] }, 1, 0] } },
        },
      },
      {
        $lookup: { from: 'subjects', localField: '_id', foreignField: '_id', as: 'subject' },
      },
      { $unwind: '$subject' },
      {
        $project: {
          subjectName: '$subject.subjectName',
          subjectCode: '$subject.subjectCode',
          department: '$subject.department',
          total: 1,
          present: 1,
          percentage: {
            $round: [{ $multiply: [{ $divide: ['$present', '$total'] }, 100] }, 0],
          },
        },
      },
      { $sort: { percentage: -1 } },
    ]);

    res.status(200).json({ success: true, data: stats });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/analytics/student-wise
 */
const getStudentWise = async (req, res, next) => {
  try {
    const { department, semester } = req.query;
    let studentFilter = {};
    if (department) studentFilter.department = department;
    if (semester) studentFilter.semester = parseInt(semester);

    const students = await Student.find(studentFilter).populate('userId', 'name email');

    const result = await Promise.all(
      students.map(async (s) => {
        const records = await Attendance.find({ student: s._id });
        const present = records.filter((r) => r.status === 'present').length;
        const total = records.length;
        const percentage = total ? Math.round((present / total) * 100) : 0;
        const riskLevel = percentage < 65 ? 'critical' : percentage < 75 ? 'warning' : 'safe';

        return {
          student: s,
          present,
          absent: total - present,
          total,
          percentage,
          riskLevel,
        };
      })
    );

    result.sort((a, b) => a.percentage - b.percentage);
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/analytics/faculty-wise
 */
const getFacultyWise = async (req, res, next) => {
  try {
    const facultyList = await Faculty.find().populate('userId', 'name email');

    const result = await Promise.all(
      facultyList.map(async (f) => {
        const sessions = await AttendanceSession.countDocuments({ faculty: f._id });
        const records = await Attendance.find({ faculty: f._id });
        const present = records.filter((r) => r.status === 'present').length;
        const total = records.length;
        const avgAttendance = total ? Math.round((present / total) * 100) : 0;

        return {
          faculty: f,
          sessionsConducted: sessions,
          totalRecords: total,
          avgAttendance,
        };
      })
    );

    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/analytics/heatmap
 * @desc    Attendance heatmap data (daily attendance for last 90 days)
 */
const getHeatmap = async (req, res, next) => {
  try {
    const ninetyDaysAgo = new Date();
    ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);

    const data = await Attendance.aggregate([
      { $match: { createdAt: { $gte: ninetyDaysAgo } } },
      {
        $group: {
          _id: '$date',
          total: { $sum: 1 },
          present: { $sum: { $cond: [{ $eq: ['$status', 'present'] }, 1, 0] } },
        },
      },
      {
        $project: {
          date: '$_id',
          total: 1,
          present: 1,
          percentage: {
            $round: [{ $multiply: [{ $divide: ['$present', '$total'] }, 100] }, 0],
          },
        },
      },
      { $sort: { date: 1 } },
    ]);

    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

module.exports = { getOverview, getSubjectWise, getStudentWise, getFacultyWise, getHeatmap };
