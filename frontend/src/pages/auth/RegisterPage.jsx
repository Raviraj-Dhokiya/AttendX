import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { registerStudentUser, registerFacultyUser, verifyEmailOTP, resendVerificationOTP, logoutUser, clearAuthError } from '../../store/authSlice';
import { useTheme } from '../../contexts/ThemeContext';
import { Eye, EyeOff, QrCode, Loader2, UserPlus, GraduationCap, BookOpen, Sun, Moon } from 'lucide-react';
import toast from 'react-hot-toast';

const DEPARTMENTS = ['Computer Engineering', 'Information Technology', 'Mechanical Engineering', 'Civil Engineering', 'Electrical Engineering'];
const DESIGNATIONS = ['Professor', 'Associate Professor', 'Assistant Professor', 'Lecturer', 'Senior Lecturer', 'Head of Department', 'Visiting Faculty'];

export default function RegisterPage() {
  const navigate = useNavigate();
  const { isDark, toggleTheme } = useTheme();
  const [role, setRole] = useState('student'); // 'student' | 'faculty'
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [otp, setOtp] = useState('');
  const [countdown, setCountdown] = useState(0);

  // Redux
  const dispatch = useDispatch();
  const { loading, error: authError, verificationPending, verificationEmail, verificationPreviewUrl } = useSelector((state) => state.auth);

  useEffect(() => {
    if (authError) {
      setError(authError);
    }
  }, [authError]);

  useEffect(() => {
    let timer;
    if (countdown > 0) {
      timer = setTimeout(() => setCountdown(countdown - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [countdown]);

  const [studentForm, setStudentForm] = useState({
    name: '', email: '', password: '', enrollmentNo: '', department: '', semester: '', phone: '',
  });

  const [facultyForm, setFacultyForm] = useState({
    name: '', email: '', password: '', facultyId: '', department: '', designation: '', phone: '',
  });

  const sf = (key) => (e) => setStudentForm({ ...studentForm, [key]: e.target.value });
  const ff = (key) => (e) => setFacultyForm({ ...facultyForm, [key]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    dispatch(clearAuthError());

    try {
      let resultAction;
      if (role === 'student') {
        resultAction = await dispatch(registerStudentUser(studentForm));
      } else {
        resultAction = await dispatch(registerFacultyUser(facultyForm));
      }

      if (registerStudentUser.fulfilled.match(resultAction) || registerFacultyUser.fulfilled.match(resultAction)) {
        toast.success('Registration successful! Verification code sent.');
        setCountdown(60);
      } else {
        setError(resultAction.payload || 'Registration failed.');
      }
    } catch (err) {
      setError('Registration failed. Please try again.');
    }
  };

  const handleVerifyOTP = async (e) => {
    e.preventDefault();
    setError('');
    dispatch(clearAuthError());
    if (otp.length !== 6) {
      toast.error('Please enter a 6-digit OTP.');
      return;
    }
    try {
      const resultAction = await dispatch(verifyEmailOTP({ email: verificationEmail, otp }));
      if (verifyEmailOTP.fulfilled.match(resultAction)) {
        toast.success('Email verified successfully! Welcome to AttendX.');
        navigate(`/${resultAction.payload.user.role}/dashboard`);
        window.location.reload();
      } else {
        setError(resultAction.payload || 'Verification failed.');
      }
    } catch (err) {
      setError('An error occurred during verification.');
    }
  };

  const handleResendOTP = async () => {
    setError('');
    dispatch(clearAuthError());
    try {
      const resultAction = await dispatch(resendVerificationOTP(verificationEmail));
      if (resendVerificationOTP.fulfilled.match(resultAction)) {
        toast.success('Verification code resent!');
        setCountdown(60);
      } else {
        toast.error(resultAction.payload || 'Failed to resend code.');
      }
    } catch {
      toast.error('Failed to resend verification code.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 flex transition-colors duration-200">
      {/* Left panel */}
      <div className="hidden lg:flex lg:w-1/2 bg-navy-900 flex-col justify-between p-12">
        <div>
          <div className="flex items-center gap-3 mb-12">
            <div className="w-10 h-10 rounded-xl bg-primary-500 flex items-center justify-center">
              <QrCode className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="text-white font-bold text-lg leading-none">AttendX</div>
              <div className="text-navy-400 text-xs mt-0.5">Smart Attendance System</div>
            </div>
          </div>

          <h1 className="text-3xl font-bold text-white leading-tight mb-4">
            Join AttendX<br />and manage your<br />attendance smarter.
          </h1>
          <p className="text-navy-300 text-sm leading-relaxed max-w-sm">
            Register as a student or faculty member. Once registered, you can mark attendance via QR codes,
            track your records, and manage everything from your dashboard.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4">
          {[
            { label: 'QR Code Attendance', value: '🔒 Secure' },
            { label: 'GPS Verification', value: '📍 Location' },
            { label: 'Real-time Tracking', value: '⚡ Instant' },
            { label: 'Smart Reports', value: '📊 Analytics' },
          ].map((s) => (
            <div key={s.label} className="bg-navy-800 rounded-lg p-4">
              <div className="text-2xl font-bold text-white">{s.value}</div>
              <div className="text-navy-400 text-xs mt-1">{s.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Right panel – Registration Form */}
      <div className="flex-1 flex items-center justify-center p-6 relative">
        {/* Theme toggle */}
        <button
          onClick={toggleTheme}
          className="absolute top-4 right-4 p-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
          title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        >
          {isDark ? <Sun className="w-5 h-5 text-amber-400" /> : <Moon className="w-5 h-5" />}
        </button>
        <div className="w-full max-w-md">
          {/* Mobile logo */}
          <div className="flex lg:hidden items-center gap-2 mb-8">
            <div className="w-8 h-8 rounded-lg bg-primary-600 flex items-center justify-center">
              <QrCode className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-slate-800 dark:text-slate-100">AttendX</span>
          </div>

          {verificationPending ? (
            <div className="animate-fade-in space-y-6">
              <div className="mb-6">
                <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Verify your email</h2>
                <p className="text-sm text-slate-505 dark:text-slate-405 mt-1">
                  We have sent a 6-digit verification code to <span className="font-semibold text-slate-700 dark:text-slate-205">{verificationEmail}</span>.
                </p>
              </div>

              {verificationPreviewUrl && (
                <div className="p-4 bg-primary-50 dark:bg-primary-950/20 border border-primary-200 dark:border-primary-800 rounded-xl text-xs text-primary-800 dark:text-primary-300">
                  <p className="font-bold">🧪 Developer Tool (Local Testing):</p>
                  <p className="mt-1">Nodemailer generated a test Ethereal email. You can preview it using the link below to get the OTP code:</p>
                  <a
                    href={verificationPreviewUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2 inline-block font-bold text-primary-600 dark:text-primary-400 underline hover:text-primary-800"
                  >
                    Open Sent Email Preview ↗
                  </a>
                </div>
              )}

              <form onSubmit={handleVerifyOTP} className="space-y-4">
                {error && (
                  <div className="p-3 bg-danger-50 dark:bg-danger-500/10 border border-danger-200 dark:border-danger-500/30 rounded-md text-sm text-danger-700 dark:text-danger-500">
                    {error}
                  </div>
                )}

                <div className="form-group">
                  <label htmlFor="otp-input" className="label text-center">Enter 6-Digit OTP</label>
                  <input
                    id="otp-input"
                    type="text"
                    required
                    maxLength={6}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                    className="input text-center text-2xl tracking-[10px] font-black focus:ring-primary-500"
                    placeholder="000000"
                  />
                </div>

                <button
                  id="verify-submit"
                  type="submit"
                  disabled={loading}
                  className="btn-primary w-full btn-lg"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Verifying...
                    </>
                  ) : (
                    'Verify & Activate'
                  )}
                </button>
              </form>

              <div className="mt-6 text-center space-y-3">
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Didn't receive the code?{' '}
                  <button
                    type="button"
                    disabled={countdown > 0 || loading}
                    onClick={handleResendOTP}
                    className={`font-semibold transition-colors ${
                      countdown > 0
                        ? 'text-slate-400 cursor-not-allowed'
                        : 'text-primary-600 dark:text-primary-400 hover:text-primary-700'
                    }`}
                  >
                    {countdown > 0 ? `Resend Code (${countdown}s)` : 'Resend Code'}
                  </button>
                </p>
                
                <button
                  type="button"
                  onClick={() => dispatch(logoutUser())}
                  className="text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 underline"
                >
                  Back to Registration
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="mb-6">
                <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Create your account</h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Register as a student or faculty member to get started.</p>
              </div>

              {/* Role Toggle */}
              <div className="flex gap-2 mb-6 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                <button
                  type="button"
                  onClick={() => { setRole('student'); setError(''); }}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-md text-sm font-medium transition-all ${
                    role === 'student'
                      ? 'bg-white dark:bg-slate-700 text-primary-700 dark:text-primary-400 shadow-sm border border-slate-200 dark:border-slate-600'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                  }`}
                >
                  <GraduationCap className="w-4 h-4" /> Student
                </button>
                <button
                  type="button"
                  onClick={() => { setRole('faculty'); setError(''); }}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-md text-sm font-medium transition-all ${
                    role === 'faculty'
                      ? 'bg-white dark:bg-slate-700 text-primary-700 dark:text-primary-400 shadow-sm border border-slate-200 dark:border-slate-600'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                  }`}
                >
                  <BookOpen className="w-4 h-4" /> Faculty
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-3">
                {error && (
                  <div className="p-3 bg-danger-50 dark:bg-danger-500/10 border border-danger-200 dark:border-danger-500/30 rounded-md text-sm text-danger-700 dark:text-danger-500">
                    {error}
                  </div>
                )}

                {/* ===== STUDENT FORM ===== */}
                {role === 'student' && (
                  <>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="form-group">
                        <label className="label">Full Name *</label>
                        <input id="reg-s-name" className="input" required placeholder="e.g. Ravi Rajput" value={studentForm.name} onChange={sf('name')} />
                      </div>
                      <div className="form-group">
                        <label className="label">Email *</label>
                        <input id="reg-s-email" className="input" type="email" required placeholder="student@email.com" value={studentForm.email} onChange={sf('email')} />
                      </div>
                    </div>

                    <div className="form-group">
                      <label className="label">Password *</label>
                      <div className="relative">
                        <input
                          id="reg-s-pw"
                          type={showPw ? 'text' : 'password'}
                          className="input pr-10"
                          required
                          minLength={6}
                          placeholder="Minimum 6 characters"
                          value={studentForm.password}
                          onChange={sf('password')}
                        />
                        <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                          {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="form-group">
                        <label className="label">Enrollment No. *</label>
                        <input id="reg-s-enroll" className="input" required placeholder="e.g. 21CE101" value={studentForm.enrollmentNo} onChange={sf('enrollmentNo')} />
                      </div>
                      <div className="form-group">
                        <label className="label">Phone</label>
                        <input id="reg-s-phone" className="input" placeholder="10-digit number" value={studentForm.phone} onChange={sf('phone')} />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="form-group">
                        <label className="label">Department *</label>
                        <select id="reg-s-dept" className="input" required value={studentForm.department} onChange={sf('department')}>
                          <option value="">Select Department</option>
                          {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
                        </select>
                      </div>
                      <div className="form-group">
                        <label className="label">Semester *</label>
                        <select id="reg-s-sem" className="input" required value={studentForm.semester} onChange={sf('semester')}>
                          <option value="">Select Semester</option>
                          {[1,2,3,4,5,6,7,8].map((s) => <option key={s} value={s}>Semester {s}</option>)}
                        </select>
                      </div>
                    </div>
                  </>
                )}

                {/* ===== FACULTY FORM ===== */}
                {role === 'faculty' && (
                  <>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="form-group">
                        <label className="label">Full Name *</label>
                        <input id="reg-f-name" className="input" required placeholder="e.g. Dr. Sharma" value={facultyForm.name} onChange={ff('name')} />
                      </div>
                      <div className="form-group">
                        <label className="label">Email *</label>
                        <input id="reg-f-email" className="input" type="email" required placeholder="faculty@email.com" value={facultyForm.email} onChange={ff('email')} />
                      </div>
                    </div>

                    <div className="form-group">
                      <label className="label">Password *</label>
                      <div className="relative">
                        <input
                          id="reg-f-pw"
                          type={showPw ? 'text' : 'password'}
                          className="input pr-10"
                          required
                          minLength={6}
                          placeholder="Minimum 6 characters"
                          value={facultyForm.password}
                          onChange={ff('password')}
                        />
                        <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-605">
                          {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="form-group">
                        <label className="label">Faculty ID *</label>
                        <input id="reg-f-fid" className="input" required placeholder="e.g. FAC-001" value={facultyForm.facultyId} onChange={ff('facultyId')} />
                      </div>
                      <div className="form-group">
                        <label className="label">Phone</label>
                        <input id="reg-f-phone" className="input" placeholder="10-digit number" value={facultyForm.phone} onChange={ff('phone')} />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="form-group">
                        <label className="label">Department *</label>
                        <select id="reg-f-dept" className="input" required value={facultyForm.department} onChange={ff('department')}>
                          <option value="">Select Department</option>
                          {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
                        </select>
                      </div>
                      <div className="form-group">
                        <label className="label">Designation *</label>
                        <select id="reg-f-desig" className="input" required value={facultyForm.designation} onChange={ff('designation')}>
                          <option value="">Select Designation</option>
                          {DESIGNATIONS.map((d) => <option key={d} value={d}>{d}</option>)}
                        </select>
                      </div>
                    </div>
                  </>
                )}

                <button
                  id="register-submit"
                  type="submit"
                  disabled={loading}
                  className="btn-primary w-full btn-lg"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Creating Account...
                    </>
                  ) : (
                    <>
                      <UserPlus className="w-4 h-4" />
                      Register as {role === 'student' ? 'Student' : 'Faculty'}
                    </>
                  )}
                </button>
              </form>

              <p className="text-sm text-center mt-6 text-slate-500 dark:text-slate-400">
                Already have an account?{' '}
                <Link to="/login" className="text-primary-600 dark:text-primary-400 font-semibold hover:text-primary-700 dark:hover:text-primary-300 transition-colors">
                  Sign In
                </Link>
              </p>

              <p className="text-xs text-slate-400 dark:text-slate-500 text-center mt-6">
                © {new Date().getFullYear()} AttendX – Smart Attendance Management System
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
