const mongoose = require('mongoose');
const { v4: uuidv4 } = require('uuid');

const attendanceSessionSchema = new mongoose.Schema(
  {
    sessionId: {
      type: String,
      unique: true,
      default: () => `ATX_${uuidv4().replace(/-/g, '').substring(0, 12).toUpperCase()}`,
    },
    faculty: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Faculty',
      required: true,
    },
    subject: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
      required: true,
    },
    timetable: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Timetable',
    },
    department: {
      type: String,
      required: true,
    },
    semester: {
      type: Number,
      required: true,
    },
    classroom: {
      type: String,
      required: true,
    },
    latitude: {
      type: Number,
      required: true,
    },
    longitude: {
      type: Number,
      required: true,
    },
    radius: {
      type: Number,
      default: 100, // meters
    },
    // Current QR token (changes every 60 seconds)
    currentQRToken: {
      type: String,
      default: () => uuidv4(),
    },
    qrExpiresAt: {
      type: Date,
      default: () => new Date(Date.now() + 60 * 1000),
    },
    qrDuration: {
      type: Number,
      default: 60, // seconds
    },
    active: {
      type: Boolean,
      default: true,
    },
    endedAt: {
      type: Date,
    },
    date: {
      type: String,
      default: () => new Date().toISOString().split('T')[0],
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('AttendanceSession', attendanceSessionSchema);
