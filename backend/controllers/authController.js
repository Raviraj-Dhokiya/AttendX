const User = require('../models/User');
const Student = require('../models/Student');
const Faculty = require('../models/Faculty');
const { generateToken } = require('../middlewares/auth');

/**
 * @route   POST /api/auth/login
 * @desc    Login user and return JWT
 * @access  Public
 */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Please provide email and password.' });
    }

    // Find user and include password for comparison
    const user = await User.findOne({ email }).select('+password');

    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    if (!user.isActive) {
      return res.status(401).json({ success: false, message: 'Account is deactivated. Contact admin.' });
    }

    // Update last login
    user.lastLogin = new Date();
    await user.save({ validateBeforeSave: false });

    // Fetch role-specific profile
    let profile = null;
    if (user.role === 'student') {
      profile = await Student.findOne({ userId: user._id });
    } else if (user.role === 'faculty') {
      profile = await Faculty.findOne({ userId: user._id });
    }

    const token = generateToken(user._id);

    res.status(200).json({
      success: true,
      message: 'Login successful',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        profile,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   POST /api/auth/register/student
 * @desc    Register a new student account
 * @access  Public
 */
const registerStudent = async (req, res, next) => {
  try {
    const { name, email, password, enrollmentNo, department, semester, phone } = req.body;

    // Validate required fields
    if (!name || !email || !password || !enrollmentNo || !department || !semester) {
      return res.status(400).json({
        success: false,
        message: 'Please fill all required fields: Name, Email, Password, Enrollment No, Department, and Semester.',
      });
    }

    if (password.length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters long.' });
    }

    // Check duplicate email
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(400).json({ success: false, message: 'This email is already registered. Please use a different email or login.' });
    }

    // Check duplicate enrollment
    const existingEnrollment = await Student.findOne({ enrollmentNo });
    if (existingEnrollment) {
      return res.status(400).json({ success: false, message: 'This enrollment number is already registered.' });
    }

    // Create user account
    const user = await User.create({ name, email, password, role: 'student' });

    // Create student profile
    const student = await Student.create({
      userId: user._id,
      enrollmentNo,
      department,
      semester: parseInt(semester, 10),
      phone: phone || undefined,
    });

    const token = generateToken(user._id);
    const profile = await Student.findById(student._id);

    res.status(201).json({
      success: true,
      message: 'Student registered successfully! You can now login.',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        profile,
      },
    });
  } catch (error) {
    console.error('registerStudent error:', error);
    next(error);
  }
};

/**
 * @route   POST /api/auth/register/faculty
 * @desc    Register a new faculty account
 * @access  Public
 */
const registerFaculty = async (req, res, next) => {
  try {
    const { name, email, password, facultyId, department, designation, phone } = req.body;

    // Validate required fields
    if (!name || !email || !password || !facultyId || !department || !designation) {
      return res.status(400).json({
        success: false,
        message: 'Please fill all required fields: Name, Email, Password, Faculty ID, Department, and Designation.',
      });
    }

    if (password.length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters long.' });
    }

    // Check duplicate email
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(400).json({ success: false, message: 'This email is already registered. Please use a different email or login.' });
    }

    // Check duplicate faculty ID
    const existingFaculty = await Faculty.findOne({ facultyId });
    if (existingFaculty) {
      return res.status(400).json({ success: false, message: 'This Faculty ID is already in use.' });
    }

    // Create user account
    const user = await User.create({ name, email, password, role: 'faculty' });

    // Create faculty profile
    const faculty = await Faculty.create({
      userId: user._id,
      facultyId,
      department,
      designation,
      phone: phone || undefined,
    });

    const token = generateToken(user._id);
    const profile = await Faculty.findById(faculty._id);

    res.status(201).json({
      success: true,
      message: 'Faculty registered successfully! You can now login.',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        profile,
      },
    });
  } catch (error) {
    console.error('registerFaculty error:', error);
    next(error);
  }
};

/**
 * @route   GET /api/auth/me
 * @desc    Get current logged-in user
 * @access  Private
 */
const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);

    let profile = null;
    if (user.role === 'student') {
      profile = await Student.findOne({ userId: user._id });
    } else if (user.role === 'faculty') {
      profile = await Faculty.findOne({ userId: user._id });
    }

    res.status(200).json({
      success: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        lastLogin: user.lastLogin,
        profile,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   PUT /api/auth/change-password
 * @desc    Change user password
 * @access  Private
 */
const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    const user = await User.findById(req.user._id).select('+password');

    if (!(await user.comparePassword(currentPassword))) {
      return res.status(400).json({ success: false, message: 'Current password is incorrect.' });
    }

    user.password = newPassword;
    await user.save();

    res.status(200).json({ success: true, message: 'Password changed successfully.' });
  } catch (error) {
    next(error);
  }
};

module.exports = { login, registerStudent, registerFaculty, getMe, changePassword };
