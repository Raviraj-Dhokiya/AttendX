const mongoose = require('mongoose');

const studentSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    enrollmentNo: {
      type: String,
      required: [true, 'Enrollment number is required'],
      unique: true,
      trim: true,
    },
    department: {
      type: String,
      required: [true, 'Department is required'],
      trim: true,
    },
    semester: {
      type: Number,
      required: [true, 'Semester is required'],
      min: 1,
      max: 8,
    },
    phone: {
      type: String,
      trim: true,
      validate: {
        validator: function(v) {
          // Allow empty/null/undefined
          if (!v || v.trim() === '') return true;
          return /^[0-9]{10}$/.test(v);
        },
        message: 'Please enter a valid 10-digit phone number',
      },
    },
    profilePhoto: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Student', studentSchema);
