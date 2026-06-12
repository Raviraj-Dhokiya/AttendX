const User = require('../models/User');
const Student = require('../models/Student');
const Faculty = require('../models/Faculty');
const Department = require('../models/Department');
const Subject = require('../models/Subject');
const Timetable = require('../models/Timetable');
const Attendance = require('../models/Attendance');
const AttendanceSession = require('../models/AttendanceSession');

// ========= DASHBOARD =========

const getDashboardStats = async (req, res, next) => {
  try {
    const today = new Date().toISOString().split('T')[0];

    const [totalStudents, totalFaculty, totalDepartments, totalSubjects] = await Promise.all([
      Student.countDocuments(),
      Faculty.countDocuments(),
      Department.countDocuments(),
      Subject.countDocuments(),
    ]);

    // Today's attendance
    const todaySessions = await AttendanceSession.find({ date: today });
    const todayAttendance = await Attendance.find({ date: today });

    // Monthly attendance trend (last 6 months)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const monthlyTrend = await Attendance.aggregate([
      { $match: { createdAt: { $gte: sixMonthsAgo } } },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
          },
          total: { $sum: 1 },
          present: { $sum: { $cond: [{ $eq: ['$status', 'present'] }, 1, 0] } },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]);

    // Department-wise attendance
    const deptAttendance = await Attendance.aggregate([
      {
        $lookup: {
          from: 'subjects',
          localField: 'subject',
          foreignField: '_id',
          as: 'subjectData',
        },
      },
      { $unwind: '$subjectData' },
      {
        $group: {
          _id: '$subjectData.department',
          total: { $sum: 1 },
          present: { $sum: { $cond: [{ $eq: ['$status', 'present'] }, 1, 0] } },
        },
      },
    ]);

    const todayAttendancePercent =
      todayAttendance.length > 0
        ? Math.round(
          (todayAttendance.filter((a) => a.status === 'present').length /
            todayAttendance.length) *
          100
        )
        : 0;

    res.status(200).json({
      success: true,
      data: {
        stats: { totalStudents, totalFaculty, totalDepartments, totalSubjects, todayAttendancePercent },
        monthlyTrend,
        deptAttendance,
        todaySessionsCount: todaySessions.length,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ========= STUDENTS =========

const getStudents = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, department, semester, search } = req.query;
    const skip = (page - 1) * limit;

    let userFilter = { role: 'student' };
    let studentFilter = {};

    if (department) studentFilter.department = department;
    if (semester) studentFilter.semester = parseInt(semester);

    const students = await Student.find(studentFilter)
      .populate('userId', 'name email isActive createdAt')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    // Apply search filter
    let filtered = students;
    if (search) {
      const q = search.toLowerCase();
      filtered = students.filter(
        (s) =>
          s.userId?.name?.toLowerCase().includes(q) ||
          s.userId?.email?.toLowerCase().includes(q) ||
          s.enrollmentNo?.toLowerCase().includes(q)
      );
    }

    const total = await Student.countDocuments(studentFilter);

    res.status(200).json({
      success: true,
      data: filtered,
      pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    next(error);
  }
};

const createStudent = async (req, res, next) => {
  try {
    const { name, email, password, enrollmentNo, department, semester, phone } = req.body;

    // Validate required fields
    if (!name || !email || !password || !enrollmentNo || !department || !semester) {
      return res.status(400).json({ success: false, message: 'All required fields must be filled: name, email, password, enrollment number, department, and semester.' });
    }

    // Check for duplicate email
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(400).json({ success: false, message: `Email "${email}" is already registered. Please use a different email.` });
    }

    // Check for duplicate enrollment number
    const existingEnrollment = await Student.findOne({ enrollmentNo });
    if (existingEnrollment) {
      return res.status(400).json({ success: false, message: `Enrollment number "${enrollmentNo}" is already in use.` });
    }

    // Create user account
    const user = await User.create({ name, email, password, role: 'student' });

    // Create student profile (parse semester to number)
    const student = await Student.create({
      userId: user._id,
      enrollmentNo,
      department,
      semester: parseInt(semester, 10),
      phone: phone || undefined,
    });

    const populated = await Student.findById(student._id).populate('userId', 'name email');

    res.status(201).json({ success: true, message: 'Student created successfully.', data: populated });
  } catch (error) {
    console.error('createStudent error:', error);
    next(error);
  }
};


const updateStudent = async (req, res, next) => {
  try {
    const { name, email, enrollmentNo, department, semester, phone } = req.body;
    const student = await Student.findById(req.params.id);

    if (!student) return res.status(404).json({ success: false, message: 'Student not found.' });

    // Update user
    await User.findByIdAndUpdate(student.userId, { name, email });

    // Update student profile
    const updated = await Student.findByIdAndUpdate(
      req.params.id,
      { enrollmentNo, department, semester: parseInt(semester, 10), phone: phone || undefined },
      { new: true, runValidators: true }
    ).populate('userId', 'name email');

    res.status(200).json({ success: true, message: 'Student updated successfully.', data: updated });
  } catch (error) {
    next(error);
  }
};

const deleteStudent = async (req, res, next) => {
  try {
    const student = await Student.findById(req.params.id);
    if (!student) return res.status(404).json({ success: false, message: 'Student not found.' });

    await User.findByIdAndDelete(student.userId);
    await Student.findByIdAndDelete(req.params.id);

    res.status(200).json({ success: true, message: 'Student deleted successfully.' });
  } catch (error) {
    next(error);
  }
};

// ========= FACULTY =========

const getFaculty = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, department, search } = req.query;
    const skip = (page - 1) * limit;
    let filter = {};
    if (department) filter.department = department;

    let faculty = await Faculty.find(filter)
      .populate('userId', 'name email isActive')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    if (search) {
      const q = search.toLowerCase();
      faculty = faculty.filter(
        (f) =>
          f.userId?.name?.toLowerCase().includes(q) ||
          f.facultyId?.toLowerCase().includes(q) ||
          f.department?.toLowerCase().includes(q)
      );
    }

    const total = await Faculty.countDocuments(filter);
    res.status(200).json({
      success: true,
      data: faculty,
      pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    next(error);
  }
};

const createFaculty = async (req, res, next) => {
  try {
    const { name, email, password, facultyId, department, designation, phone } = req.body;

    // Validate required fields
    if (!name || !email || !password || !facultyId || !department || !designation) {
      return res.status(400).json({ success: false, message: 'All required fields must be filled: name, email, password, faculty ID, department, and designation.' });
    }

    // Check for duplicate email
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(400).json({ success: false, message: `Email "${email}" is already registered. Please use a different email.` });
    }

    // Check for duplicate faculty ID
    const existingFaculty = await Faculty.findOne({ facultyId });
    if (existingFaculty) {
      return res.status(400).json({ success: false, message: `Faculty ID "${facultyId}" is already in use.` });
    }

    const user = await User.create({ name, email, password, role: 'faculty' });
    const faculty = await Faculty.create({ userId: user._id, facultyId, department, designation, phone: phone || undefined });
    const populated = await Faculty.findById(faculty._id).populate('userId', 'name email');
    res.status(201).json({ success: true, message: 'Faculty created successfully.', data: populated });
  } catch (error) {
    console.error('createFaculty error:', error);
    next(error);
  }
};


const updateFaculty = async (req, res, next) => {
  try {
    const { name, email, facultyId, department, designation, phone } = req.body;
    const faculty = await Faculty.findById(req.params.id);
    if (!faculty) return res.status(404).json({ success: false, message: 'Faculty not found.' });

    await User.findByIdAndUpdate(faculty.userId, { name, email });
    const updated = await Faculty.findByIdAndUpdate(
      req.params.id,
      { facultyId, department, designation, phone },
      { new: true, runValidators: true }
    ).populate('userId', 'name email');

    res.status(200).json({ success: true, message: 'Faculty updated successfully.', data: updated });
  } catch (error) {
    next(error);
  }
};

const deleteFaculty = async (req, res, next) => {
  try {
    const faculty = await Faculty.findById(req.params.id);
    if (!faculty) return res.status(404).json({ success: false, message: 'Faculty not found.' });
    await User.findByIdAndDelete(faculty.userId);
    await Faculty.findByIdAndDelete(req.params.id);
    res.status(200).json({ success: true, message: 'Faculty deleted successfully.' });
  } catch (error) {
    next(error);
  }
};

// ========= DEPARTMENTS =========

const getDepartments = async (req, res, next) => {
  try {
    const departments = await Department.find().sort({ name: 1 });
    res.status(200).json({ success: true, data: departments });
  } catch (error) {
    next(error);
  }
};

const createDepartment = async (req, res, next) => {
  try {
    const dept = await Department.create(req.body);
    res.status(201).json({ success: true, message: 'Department created.', data: dept });
  } catch (error) {
    next(error);
  }
};

const updateDepartment = async (req, res, next) => {
  try {
    const dept = await Department.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!dept) return res.status(404).json({ success: false, message: 'Department not found.' });
    res.status(200).json({ success: true, data: dept });
  } catch (error) {
    next(error);
  }
};

const deleteDepartment = async (req, res, next) => {
  try {
    await Department.findByIdAndDelete(req.params.id);
    res.status(200).json({ success: true, message: 'Department deleted.' });
  } catch (error) {
    next(error);
  }
};

// ========= SUBJECTS =========

const getSubjects = async (req, res, next) => {
  try {
    const { department, semester } = req.query;
    let filter = {};
    if (department) filter.department = department;
    if (semester) filter.semester = parseInt(semester);

    const subjects = await Subject.find(filter)
      .populate({ path: 'faculty', populate: { path: 'userId', select: 'name' } })
      .sort({ subjectName: 1 });

    res.status(200).json({ success: true, data: subjects });
  } catch (error) {
    next(error);
  }
};

const createSubject = async (req, res, next) => {
  try {
    const subject = await Subject.create(req.body);
    const populated = await Subject.findById(subject._id).populate({
      path: 'faculty',
      populate: { path: 'userId', select: 'name' },
    });
    res.status(201).json({ success: true, message: 'Subject created.', data: populated });
  } catch (error) {
    next(error);
  }
};

const updateSubject = async (req, res, next) => {
  try {
    const subject = await Subject.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true }).populate({
      path: 'faculty',
      populate: { path: 'userId', select: 'name' },
    });
    if (!subject) return res.status(404).json({ success: false, message: 'Subject not found.' });
    res.status(200).json({ success: true, data: subject });
  } catch (error) {
    next(error);
  }
};

const deleteSubject = async (req, res, next) => {
  try {
    await Subject.findByIdAndDelete(req.params.id);
    res.status(200).json({ success: true, message: 'Subject deleted.' });
  } catch (error) {
    next(error);
  }
};

// ========= TIMETABLES =========

const getTimetables = async (req, res, next) => {
  try {
    const { department, semester, day } = req.query;
    let filter = {};
    if (department) filter.department = department;
    if (semester) filter.semester = parseInt(semester);
    if (day) filter.day = day;

    const timetables = await Timetable.find(filter)
      .populate({ path: 'subject', select: 'subjectName subjectCode' })
      .populate({ path: 'faculty', populate: { path: 'userId', select: 'name' } })
      .sort({ day: 1, startTime: 1 });

    res.status(200).json({ success: true, data: timetables });
  } catch (error) {
    next(error);
  }
};

const createTimetable = async (req, res, next) => {
  try {
    const timetable = await Timetable.create(req.body);
    const populated = await Timetable.findById(timetable._id)
      .populate('subject', 'subjectName subjectCode')
      .populate({ path: 'faculty', populate: { path: 'userId', select: 'name' } });
    res.status(201).json({ success: true, message: 'Timetable entry created.', data: populated });
  } catch (error) {
    next(error);
  }
};

const updateTimetable = async (req, res, next) => {
  try {
    const timetable = await Timetable.findByIdAndUpdate(req.params.id, req.body, { new: true })
      .populate('subject', 'subjectName subjectCode')
      .populate({ path: 'faculty', populate: { path: 'userId', select: 'name' } });
    if (!timetable) return res.status(404).json({ success: false, message: 'Timetable not found.' });
    res.status(200).json({ success: true, data: timetable });
  } catch (error) {
    next(error);
  }
};

const deleteTimetable = async (req, res, next) => {
  try {
    await Timetable.findByIdAndDelete(req.params.id);
    res.status(200).json({ success: true, message: 'Timetable entry deleted.' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDashboardStats,
  getStudents, createStudent, updateStudent, deleteStudent,
  getFaculty, createFaculty, updateFaculty, deleteFaculty,
  getDepartments, createDepartment, updateDepartment, deleteDepartment,
  getSubjects, createSubject, updateSubject, deleteSubject,
  getTimetables, createTimetable, updateTimetable, deleteTimetable,
};
