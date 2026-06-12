const Attendance = require('../models/Attendance');
const Student = require('../models/Student');
const AttendanceSession = require('../models/AttendanceSession');
const PDFDocument = require('pdfkit');
const { Parser } = require('json2csv');
const ExcelJS = require('exceljs');

const getAttendanceData = async (type, filters = {}) => {
  let query = {};
  if (filters.subjectId) query.subject = filters.subjectId;
  if (filters.studentId) query.student = filters.studentId;
  if (filters.date) query.date = filters.date;
  if (filters.startDate && filters.endDate) {
    query.date = { $gte: filters.startDate, $lte: filters.endDate };
  }

  const records = await Attendance.find(query)
    .populate({ path: 'student', populate: { path: 'userId', select: 'name email' } })
    .populate('subject', 'subjectName subjectCode')
    .populate({ path: 'faculty', populate: { path: 'userId', select: 'name' } })
    .sort({ date: -1, markedAt: -1 });

  return records.map((r) => ({
    Date: r.date,
    'Enrollment No': r.student?.enrollmentNo || '',
    'Student Name': r.student?.userId?.name || '',
    'Student Email': r.student?.userId?.email || '',
    Subject: r.subject?.subjectName || '',
    'Subject Code': r.subject?.subjectCode || '',
    Faculty: r.faculty?.userId?.name || '',
    Status: r.status,
    'Marked At': r.markedAt ? new Date(r.markedAt).toLocaleTimeString() : '',
    'GPS Verified': r.gpsVerified ? 'Yes' : 'No',
  }));
};

/**
 * @route   GET /api/reports/csv
 */
const downloadCSV = async (req, res, next) => {
  try {
    const data = await getAttendanceData('all', req.query);
    const parser = new Parser();
    const csv = parser.parse(data);

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="attendance_report.csv"');
    res.send(csv);
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/reports/excel
 */
const downloadExcel = async (req, res, next) => {
  try {
    const data = await getAttendanceData('all', req.query);
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Attendance Report');

    if (data.length === 0) {
      sheet.addRow(['No data found for the selected filters.']);
    } else {
      sheet.columns = Object.keys(data[0]).map((key) => ({
        header: key,
        key,
        width: Math.max(key.length + 4, 15),
      }));

      // Style header row
      sheet.getRow(1).eachCell((cell) => {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1e3a5f' } };
        cell.font = { color: { argb: 'FFFFFFFF' }, bold: true };
        cell.alignment = { vertical: 'middle', horizontal: 'center' };
      });

      data.forEach((row) => sheet.addRow(row));

      // Alternate row colors
      sheet.eachRow((row, rowNumber) => {
        if (rowNumber > 1) {
          row.eachCell((cell) => {
            cell.fill = {
              type: 'pattern',
              pattern: 'solid',
              fgColor: { argb: rowNumber % 2 === 0 ? 'FFF5F7FA' : 'FFFFFFFF' },
            };
          });
        }
      });
    }

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename="attendance_report.xlsx"');
    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/reports/pdf
 */
const downloadPDF = async (req, res, next) => {
  try {
    const data = await getAttendanceData('all', req.query);

    const doc = new PDFDocument({ margin: 40, size: 'A4', layout: 'landscape' });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="attendance_report.pdf"');
    doc.pipe(res);

    // Header
    doc.fontSize(18).fillColor('#1e3a5f').text('AttendX – Attendance Report', { align: 'center' });
    doc.moveDown(0.5);
    doc.fontSize(10).fillColor('#64748b').text(`Generated: ${new Date().toLocaleString()}`, { align: 'center' });
    doc.moveDown(1);

    if (data.length === 0) {
      doc.fontSize(12).fillColor('#374151').text('No data found for the selected filters.');
    } else {
      const cols = ['Date', 'Enrollment No', 'Student Name', 'Subject', 'Faculty', 'Status'];
      const colWidths = [70, 90, 120, 120, 120, 60];
      const startX = 40;
      let y = doc.y;

      // Table header
      doc.fontSize(9).fillColor('#FFFFFF');
      doc.rect(startX, y, colWidths.reduce((a, b) => a + b, 0), 20).fill('#1e3a5f');
      let x = startX;
      cols.forEach((col, i) => {
        doc.fillColor('#FFFFFF').text(col, x + 4, y + 5, { width: colWidths[i], ellipsis: true });
        x += colWidths[i];
      });
      y += 20;

      // Table rows
      data.slice(0, 200).forEach((row, idx) => {
        if (y > 550) {
          doc.addPage({ layout: 'landscape' });
          y = 40;
        }
        const bg = idx % 2 === 0 ? '#F8FAFC' : '#FFFFFF';
        doc.rect(startX, y, colWidths.reduce((a, b) => a + b, 0), 18).fill(bg);
        x = startX;
        doc.fillColor('#374151');
        cols.forEach((col, i) => {
          const val = String(row[col] || '');
          doc.fontSize(8).text(val, x + 4, y + 4, { width: colWidths[i] - 4, ellipsis: true });
          x += colWidths[i];
        });
        y += 18;
      });

      if (data.length > 200) {
        doc.moveDown().fontSize(9).fillColor('#94a3b8').text(`... and ${data.length - 200} more records. Download CSV/Excel for full report.`);
      }
    }

    doc.end();
  } catch (error) {
    next(error);
  }
};

module.exports = { downloadCSV, downloadExcel, downloadPDF };
