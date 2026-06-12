const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const User = require('../models/User');
const Student = require('../models/Student');
const Faculty = require('../models/Faculty');
const Department = require('../models/Department');
const Subject = require('../models/Subject');
const Timetable = require('../models/Timetable');
const Attendance = require('../models/Attendance');
const AttendanceSession = require('../models/AttendanceSession');
const Notification = require('../models/Notification');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/attendx';

const departments = [
  { name: 'Computer Engineering', code: 'CE', description: 'Computer Engineering Department', hodName: 'Dr. Rajesh Kumar' },
  { name: 'Information Technology', code: 'IT', description: 'Information Technology Department', hodName: 'Dr. Priya Sharma' },
  { name: 'Mechanical Engineering', code: 'ME', description: 'Mechanical Engineering Department', hodName: 'Dr. Anil Mehta' },
  { name: 'Civil Engineering', code: 'CIVIL', description: 'Civil Engineering Department', hodName: 'Dr. Suresh Patel' },
  { name: 'Electrical Engineering', code: 'EE', description: 'Electrical Engineering Department', hodName: 'Dr. Meena Joshi' },
];

const seed = async () => {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('✅ Connected to MongoDB');

    // Clear existing data
    await Promise.all([
      User.deleteMany({}),
      Student.deleteMany({}),
      Faculty.deleteMany({}),
      Department.deleteMany({}),
      Subject.deleteMany({}),
      Timetable.deleteMany({}),
      Attendance.deleteMany({}),
      AttendanceSession.deleteMany({}),
      Notification.deleteMany({}),
    ]);
    console.log('🗑️  Cleared existing data');

    // Create Departments
    const depts = await Department.insertMany(departments);
    console.log(`✅ Created ${depts.length} departments`);

    // Create Admin
    const adminUser = await User.create({
      name: 'System Administrator',
      email: 'admin@attendx.com',
      password: 'Admin@123',
      role: 'admin',
    });

    // Create Faculty
    const facultyData = [
      { name: 'Dr. Anita Desai', email: 'anita.desai@attendx.com', password: 'Faculty@123', dept: 'Computer Engineering', facultyId: 'FAC001', designation: 'Associate Professor' },
      { name: 'Prof. Rahul Nair', email: 'rahul.nair@attendx.com', password: 'Faculty@123', dept: 'Computer Engineering', facultyId: 'FAC002', designation: 'Assistant Professor' },
      { name: 'Dr. Sunita Menon', email: 'sunita.menon@attendx.com', password: 'Faculty@123', dept: 'Information Technology', facultyId: 'FAC003', designation: 'Associate Professor' },
      { name: 'Prof. Vikram Shah', email: 'vikram.shah@attendx.com', password: 'Faculty@123', dept: 'Information Technology', facultyId: 'FAC004', designation: 'Lecturer' },
    ];

    const facultyProfiles = [];
    for (const f of facultyData) {
      const user = await User.create({ name: f.name, email: f.email, password: f.password, role: 'faculty' });
      const faculty = await Faculty.create({
        userId: user._id,
        facultyId: f.facultyId,
        department: f.dept,
        designation: f.designation,
        phone: '9876543210',
      });
      facultyProfiles.push({ ...faculty.toObject(), user });
    }
    console.log(`✅ Created ${facultyProfiles.length} faculty members`);

    // Also create a demo faculty login
    const demoFacultyUser = await User.findOne({ email: 'anita.desai@attendx.com' });
    const demoFaculty = await Faculty.findOne({ userId: demoFacultyUser._id });

    // Create Subjects
    const subjectsData = [
      { subjectName: 'Data Structures & Algorithms', subjectCode: 'CE301', department: 'Computer Engineering', faculty: demoFaculty._id, semester: 3, credits: 4 },
      { subjectName: 'Object Oriented Programming', subjectCode: 'CE302', department: 'Computer Engineering', faculty: demoFaculty._id, semester: 3, credits: 4 },
      { subjectName: 'Database Management Systems', subjectCode: 'CE401', department: 'Computer Engineering', faculty: facultyProfiles[1]._id, semester: 4, credits: 4 },
      { subjectName: 'Computer Networks', subjectCode: 'CE402', department: 'Computer Engineering', faculty: facultyProfiles[1]._id, semester: 4, credits: 3 },
      { subjectName: 'Web Technologies', subjectCode: 'IT301', department: 'Information Technology', faculty: facultyProfiles[2]._id, semester: 3, credits: 4 },
      { subjectName: 'Software Engineering', subjectCode: 'IT401', department: 'Information Technology', faculty: facultyProfiles[3]._id, semester: 4, credits: 4 },
      { subjectName: 'Machine Learning', subjectCode: 'CE501', department: 'Computer Engineering', faculty: demoFaculty._id, semester: 5, credits: 4 },
      { subjectName: 'Cloud Computing', subjectCode: 'CE502', department: 'Computer Engineering', faculty: facultyProfiles[1]._id, semester: 5, credits: 3 },
    ];

    const subjects = await Subject.insertMany(subjectsData);
    console.log(`✅ Created ${subjects.length} subjects`);

    // Create Timetables
    const timetableData = [
      { day: 'Monday', subject: subjects[0]._id, faculty: demoFaculty._id, department: 'Computer Engineering', semester: 3, startTime: '09:00', endTime: '10:00', classroom: 'CS-101', latitude: 19.076, longitude: 72.8777 },
      { day: 'Monday', subject: subjects[1]._id, faculty: demoFaculty._id, department: 'Computer Engineering', semester: 3, startTime: '10:00', endTime: '11:00', classroom: 'CS-102', latitude: 19.076, longitude: 72.8777 },
      { day: 'Tuesday', subject: subjects[2]._id, faculty: facultyProfiles[1]._id, department: 'Computer Engineering', semester: 4, startTime: '09:00', endTime: '10:00', classroom: 'CS-201', latitude: 19.076, longitude: 72.8777 },
      { day: 'Wednesday', subject: subjects[4]._id, faculty: facultyProfiles[2]._id, department: 'Information Technology', semester: 3, startTime: '11:00', endTime: '12:00', classroom: 'IT-101', latitude: 19.076, longitude: 72.8777 },
      { day: 'Thursday', subject: subjects[6]._id, faculty: demoFaculty._id, department: 'Computer Engineering', semester: 5, startTime: '14:00', endTime: '15:00', classroom: 'CS-301', latitude: 19.076, longitude: 72.8777 },
      { day: 'Friday', subject: subjects[3]._id, faculty: facultyProfiles[1]._id, department: 'Computer Engineering', semester: 4, startTime: '10:00', endTime: '11:00', classroom: 'CS-202', latitude: 19.076, longitude: 72.8777 },
    ];

    const timetables = await Timetable.insertMany(timetableData);
    console.log(`✅ Created ${timetables.length} timetable entries`);

    // Create Students
    const studentData = [
      { name: 'Arjun Sharma', email: 'arjun.sharma@student.attendx.com', enrollmentNo: 'CE2021001', dept: 'Computer Engineering', sem: 3 },
      { name: 'Priya Patel', email: 'priya.patel@student.attendx.com', enrollmentNo: 'CE2021002', dept: 'Computer Engineering', sem: 3 },
      { name: 'Rohan Mehta', email: 'rohan.mehta@student.attendx.com', enrollmentNo: 'CE2021003', dept: 'Computer Engineering', sem: 3 },
      { name: 'Sneha Gupta', email: 'sneha.gupta@student.attendx.com', enrollmentNo: 'CE2021004', dept: 'Computer Engineering', sem: 3 },
      { name: 'Karan Singh', email: 'karan.singh@student.attendx.com', enrollmentNo: 'CE2021005', dept: 'Computer Engineering', sem: 3 },
      { name: 'Divya Nair', email: 'divya.nair@student.attendx.com', enrollmentNo: 'IT2021001', dept: 'Information Technology', sem: 3 },
      { name: 'Amit Kumar', email: 'amit.kumar@student.attendx.com', enrollmentNo: 'CE2020001', dept: 'Computer Engineering', sem: 4 },
      { name: 'Neha Joshi', email: 'neha.joshi@student.attendx.com', enrollmentNo: 'CE2020002', dept: 'Computer Engineering', sem: 4 },
      { name: 'Raj Verma', email: 'raj.verma@student.attendx.com', enrollmentNo: 'CE2019001', dept: 'Computer Engineering', sem: 5 },
      { name: 'Pooja Reddy', email: 'pooja.reddy@student.attendx.com', enrollmentNo: 'CE2019002', dept: 'Computer Engineering', sem: 5 },
    ];

    const studentProfiles = [];
    for (const s of studentData) {
      const user = await User.create({ name: s.name, email: s.email, password: 'Student@123', role: 'student' });
      const student = await Student.create({
        userId: user._id,
        enrollmentNo: s.enrollmentNo,
        department: s.dept,
        semester: s.sem,
        phone: '9876500000',
      });
      studentProfiles.push({ ...student.toObject(), user });
    }

    // Create a demo student with easy login
    const demoStudentUser = await User.create({
      name: 'Demo Student',
      email: 'student@attendx.com',
      password: 'Student@123',
      role: 'student',
    });
    const demoStudent = await Student.create({
      userId: demoStudentUser._id,
      enrollmentNo: 'CE2021000',
      department: 'Computer Engineering',
      semester: 3,
      phone: '9876543200',
    });
    studentProfiles.push({ ...demoStudent.toObject(), user: demoStudentUser });

    console.log(`✅ Created ${studentProfiles.length} students`);

    // Create demo faculty login
    const demoFacultyLogin = await User.create({
      name: 'Demo Faculty',
      email: 'faculty@attendx.com',
      password: 'Faculty@123',
      role: 'faculty',
    });
    await Faculty.create({
      userId: demoFacultyLogin._id,
      facultyId: 'FAC000',
      department: 'Computer Engineering',
      designation: 'Assistant Professor',
      phone: '9876543100',
    });

    // Generate historical attendance data for the last 30 days
    console.log('📊 Generating historical attendance data...');
    const ceStudents = studentProfiles.filter((s) => s.department === 'Computer Engineering' && s.semester === 3);
    const relevantSubjects = subjects.filter((s) => s.department === 'Computer Engineering' && s.semester === 3);

    for (let d = 29; d >= 0; d--) {
      const date = new Date();
      date.setDate(date.getDate() - d);
      const dayName = date.toLocaleDateString('en-US', { weekday: 'long' });

      if (['Saturday', 'Sunday'].includes(dayName)) continue;

      const dateStr = date.toISOString().split('T')[0];

      for (const subject of relevantSubjects.slice(0, 2)) {
        const session = await AttendanceSession.create({
          faculty: demoFaculty._id,
          subject: subject._id,
          department: 'Computer Engineering',
          semester: 3,
          classroom: 'CS-101',
          latitude: 19.076,
          longitude: 72.8777,
          active: false,
          endedAt: date,
          date: dateStr,
        });

        for (const student of ceStudents) {
          const rand = Math.random();
          const status = rand < 0.78 ? 'present' : 'absent';

          if (status === 'present') {
            await Attendance.create({
              student: student._id,
              subject: subject._id,
              session: session._id,
              faculty: demoFaculty._id,
              status: 'present',
              date: dateStr,
              gpsVerified: true,
              markedAt: new Date(date.setHours(9, Math.floor(Math.random() * 30))),
            });
          }
        }
      }
    }
    console.log('✅ Historical attendance generated');

    // Create welcome notifications for demo accounts
    await Notification.create([
      {
        user: adminUser._id,
        title: 'Welcome to AttendX',
        message: 'System is ready. All modules have been initialized successfully.',
        type: 'general',
      },
      {
        user: demoFacultyLogin._id,
        title: 'Welcome, Demo Faculty!',
        message: 'Your faculty account is ready. You can start creating attendance sessions.',
        type: 'general',
      },
      {
        user: demoStudentUser._id,
        title: 'Welcome, Demo Student!',
        message: 'Your student account is ready. You can scan QR codes to mark your attendance.',
        type: 'general',
      },
    ]);

    console.log('\n✅ ======= SEED COMPLETE =======');
    console.log('📋 Login Credentials:');
    console.log('   Admin:   admin@attendx.com    / Admin@123');
    console.log('   Faculty: faculty@attendx.com  / Faculty@123');
    console.log('   Student: student@attendx.com  / Student@123');
    console.log('================================\n');

    process.exit(0);
  } catch (error) {
    console.error('❌ Seed failed:', error.message);
    console.error(error);
    process.exit(1);
  }
};

seed();
