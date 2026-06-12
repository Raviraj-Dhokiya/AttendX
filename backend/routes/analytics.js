const express = require('express');
const router = express.Router();
const { protect } = require('../middlewares/auth');
const { getOverview, getSubjectWise, getStudentWise, getFacultyWise, getHeatmap } = require('../controllers/analyticsController');

router.get('/overview', protect, getOverview);
router.get('/subject-wise', protect, getSubjectWise);
router.get('/student-wise', protect, getStudentWise);
router.get('/faculty-wise', protect, getFacultyWise);
router.get('/heatmap', protect, getHeatmap);

module.exports = router;
