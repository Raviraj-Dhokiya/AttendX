const express = require('express');
const router = express.Router();
const { protect } = require('../middlewares/auth');
const { downloadCSV, downloadExcel, downloadPDF } = require('../controllers/reportsController');

router.get('/csv', protect, downloadCSV);
router.get('/excel', protect, downloadExcel);
router.get('/pdf', protect, downloadPDF);

module.exports = router;
