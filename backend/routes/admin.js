const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middlewares/auth');
const {
  getDashboardStats,
  getStudents, createStudent, updateStudent, deleteStudent,
  getFaculty, createFaculty, updateFaculty, deleteFaculty,
  getDepartments, createDepartment, updateDepartment, deleteDepartment,
  getSubjects, createSubject, updateSubject, deleteSubject,
  getTimetables, createTimetable, updateTimetable, deleteTimetable,
} = require('../controllers/adminController');

const auth = [protect, authorize('admin')];

router.get('/dashboard', ...auth, getDashboardStats);

router.route('/students').get(...auth, getStudents).post(...auth, createStudent);
router.route('/students/:id').put(...auth, updateStudent).delete(...auth, deleteStudent);

router.route('/faculty').get(...auth, getFaculty).post(...auth, createFaculty);
router.route('/faculty/:id').put(...auth, updateFaculty).delete(...auth, deleteFaculty);

router.route('/departments').get(protect, getDepartments).post(...auth, createDepartment);
router.route('/departments/:id').put(...auth, updateDepartment).delete(...auth, deleteDepartment);

router.route('/subjects').get(protect, getSubjects).post(...auth, createSubject);
router.route('/subjects/:id').put(...auth, updateSubject).delete(...auth, deleteSubject);

router.route('/timetables').get(protect, getTimetables).post(...auth, createTimetable);
router.route('/timetables/:id').put(...auth, updateTimetable).delete(...auth, deleteTimetable);

module.exports = router;
