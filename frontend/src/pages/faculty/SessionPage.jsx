import { useEffect, useState, useRef, useCallback } from 'react';
import { facultyAPI, adminAPI } from '../../api';
import { Select } from '../../components/common/Input';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { QrCode, RefreshCw, StopCircle, Users, CheckCircle, Clock } from 'lucide-react';
import { io } from 'socket.io-client';
import toast from 'react-hot-toast';

export default function SessionPage() {
  const [step, setStep] = useState('setup'); // setup | active
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(false);
  const [session, setSession] = useState(null);
  const [qrImage, setQrImage] = useState('');
  const [qrExpiresAt, setQrExpiresAt] = useState(null);
  const [countdown, setCountdown] = useState(60);
  const [attendanceList, setAttendanceList] = useState([]);
  const [present, setPresent] = useState(0);
  const socketRef = useRef(null);
  const timerRef = useRef(null);
  const refreshRef = useRef(null);

  const [form, setForm] = useState({ subjectId: '', classroom: 'CS-101', semester: '3', department: 'Computer Engineering' });

  const loadAttendance = useCallback(async (sessionId) => {
    try {
      const { data } = await facultyAPI.getSessionAttendance(sessionId);
      setAttendanceList(data.data.attendance);
      setPresent(data.data.stats.present);
    } catch {}
  }, []);

  const startCountdown = useCallback((expiresAt) => {
    clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      const remaining = Math.max(0, Math.round((new Date(expiresAt) - Date.now()) / 1000));
      setCountdown(remaining);
    }, 500);
  }, []);

  const setupSocketForSession = useCallback((sessionId, facultyId) => {
    if (socketRef.current) socketRef.current.disconnect();
    const socket = io('/', { transports: ['websocket', 'polling'] });
    socketRef.current = socket;

    socket.on('connect', () => {
      socket.emit('join_session', sessionId);
      if (facultyId) socket.emit('join_faculty_room', facultyId);
    });

    socket.on('student_marked', (data) => {
      toast.success(`✓ ${data.student.name} marked attendance`);
      setPresent((p) => p + 1);
      setAttendanceList((prev) => [
        { _id: Date.now(), student: { userId: { name: data.student.name }, enrollmentNo: data.student.enrollmentNo }, markedAt: data.markedAt, status: 'present' },
        ...prev,
      ]);
    });

    socket.on('qr_refreshed', ({ qrImage: qi, expiresAt }) => {
      setQrImage(qi);
      setQrExpiresAt(new Date(expiresAt));
      startCountdown(expiresAt);
    });
  }, [startCountdown]);

  useEffect(() => {
    // Load subjects
    adminAPI.getSubjects().then((r) => setSubjects(r.data.data)).catch(() => {});

    // Check for existing active session
    facultyAPI.getActiveSession().then((r) => {
      if (r.data.data) {
        const { session: s, qrImage: qi, qrExpiresAt: exp } = r.data.data;
        setSession(s);
        setQrImage(qi);
        setQrExpiresAt(new Date(exp));
        setStep('active');
        loadAttendance(s.sessionId);
        setupSocketForSession(s.sessionId, s.faculty);
        startCountdown(exp);

        // Auto-refresh QR every 60 seconds
        clearInterval(refreshRef.current);
        refreshRef.current = setInterval(async () => {
          try {
            await facultyAPI.refreshQR(s.sessionId);
          } catch {}
        }, 60000);
      }
    });

    return () => {
      clearInterval(timerRef.current);
      clearInterval(refreshRef.current);
      socketRef.current?.disconnect();
    };
  }, [loadAttendance, setupSocketForSession, startCountdown]);

  const handleStartSession = async (e) => {
    e.preventDefault();
    if (!form.subjectId) { toast.error('Please select a subject'); return; }
    setLoading(true);
    try {
      const { data } = await facultyAPI.createSession({
        subjectId: form.subjectId,
        classroom: form.classroom,
        semester: parseInt(form.semester),
        department: form.department,
      });
      setSession(data.data.session);
      setQrImage(data.data.qrImage);
      setQrExpiresAt(new Date(data.data.qrExpiresAt));
      setStep('active');
      startCountdown(data.data.qrExpiresAt);
      setupSocketForSession(data.data.session.sessionId, data.data.session.faculty);

      // Auto-refresh QR every 60 seconds
      refreshRef.current = setInterval(async () => {
        try {
          await facultyAPI.refreshQR(data.data.session.sessionId);
        } catch {}
      }, 60000);

      toast.success('Attendance session started!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to start session');
    } finally {
      setLoading(false);
    }
  };

  const handleRefreshQR = async () => {
    try {
      const { data } = await facultyAPI.refreshQR(session.sessionId);
      setQrImage(data.data.qrImage);
      setQrExpiresAt(new Date(data.data.expiresAt));
      startCountdown(data.data.expiresAt);
      toast.success('QR refreshed');
    } catch { toast.error('Failed to refresh QR'); }
  };

  const handleEndSession = async () => {
    if (!confirm('End this attendance session?')) return;
    try {
      await facultyAPI.endSession(session.sessionId);
      clearInterval(timerRef.current);
      clearInterval(refreshRef.current);
      socketRef.current?.disconnect();
      setStep('setup');
      setSession(null);
      setQrImage('');
      setAttendanceList([]);
      setPresent(0);
      toast.success('Session ended');
    } catch { toast.error('Failed to end session'); }
  };

  const DEPARTMENTS = ['Computer Engineering', 'Information Technology', 'Mechanical Engineering', 'Civil Engineering', 'Electrical Engineering'];

  if (step === 'setup') {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Start Attendance Session</h1>
          <p className="page-subtitle">Create a new QR-based attendance session</p>
        </div>
        <div className="max-w-lg">
          <form onSubmit={handleStartSession} className="card p-6 space-y-4">
            <Select id="sess-dept" label="Department" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} required>
              {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
            </Select>
            <Select id="sess-sem" label="Semester" value={form.semester} onChange={(e) => setForm({ ...form, semester: e.target.value })} required>
              {[1,2,3,4,5,6,7,8].map((s) => <option key={s} value={s}>Semester {s}</option>)}
            </Select>
            <Select id="sess-subj" label="Subject" value={form.subjectId} onChange={(e) => setForm({ ...form, subjectId: e.target.value })} required>
              <option value="">Select Subject</option>
              {subjects.filter((s) => s.department === form.department).map((s) => (
                <option key={s._id} value={s._id}>{s.subjectName} ({s.subjectCode})</option>
              ))}
            </Select>
            <div className="form-group">
              <label className="label">Classroom</label>
              <input id="sess-class" className="input" value={form.classroom} onChange={(e) => setForm({ ...form, classroom: e.target.value })} placeholder="e.g. CS-101" required />
            </div>
            <button id="start-session-btn" type="submit" disabled={loading} className="btn-primary w-full btn-lg">
              <QrCode className="w-5 h-5" />
              {loading ? 'Starting...' : 'Start Attendance Session'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // Active session view
  return (
    <div>
      <div className="page-header flex items-start justify-between">
        <div>
          <h1 className="page-title">Live Attendance Session</h1>
          <p className="page-subtitle">Session ID: <span className="font-mono text-slate-700">{session?.sessionId}</span></p>
        </div>
        <button onClick={handleEndSession} className="btn-danger">
          <StopCircle className="w-4 h-4" /> End Session
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* QR Code panel */}
        <div className="card p-6 flex flex-col items-center text-center">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-2.5 h-2.5 rounded-full bg-success-500 animate-pulse" />
            <span className="text-sm font-medium text-success-700">Session Active</span>
          </div>

          <h2 className="text-sm font-semibold text-slate-700 mb-4">Students — Scan QR to Mark Attendance</h2>

          {qrImage ? (
            <div className="p-4 border-2 border-slate-200 rounded-xl mb-4 bg-white inline-block">
              <img src={qrImage} alt="QR Code" className="w-56 h-56" />
            </div>
          ) : (
            <div className="w-56 h-56 bg-slate-100 rounded-xl flex items-center justify-center mb-4">
              <LoadingSpinner text="Generating QR..." />
            </div>
          )}

          {/* Countdown */}
          <div className="flex items-center gap-2 mb-4">
            <Clock className="w-4 h-4 text-slate-400" />
            <span className="text-sm text-slate-500">QR expires in</span>
            <span className={`text-lg font-bold ${countdown <= 10 ? 'text-danger-600' : 'text-slate-800'}`}>
              {countdown}s
            </span>
          </div>

          <button id="refresh-qr-btn" onClick={handleRefreshQR} className="btn-secondary">
            <RefreshCw className="w-4 h-4" /> Refresh QR Now
          </button>

          <p className="text-xs text-slate-400 mt-3">QR auto-refreshes every 60 seconds to prevent proxy attendance</p>
        </div>

        {/* Live attendance panel */}
        <div className="card">
          <div className="card-header flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-700">Live Attendance</h2>
            <div className="flex items-center gap-2">
              <span className="badge-green badge">
                <Users className="w-3 h-3" /> {present} present
              </span>
            </div>
          </div>
          <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto">
            {attendanceList.length === 0 ? (
              <div className="py-12 text-center">
                <QrCode className="w-10 h-10 text-slate-200 mx-auto mb-3" />
                <p className="text-sm text-slate-400">Waiting for students to scan...</p>
              </div>
            ) : (
              attendanceList.map((a, idx) => (
                <div key={a._id || idx} className="flex items-center gap-3 px-4 py-3">
                  <div className="w-8 h-8 rounded-full bg-success-50 flex items-center justify-center flex-shrink-0">
                    <CheckCircle className="w-4 h-4 text-success-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-800 truncate">{a.student?.userId?.name}</p>
                    <p className="text-xs text-slate-400 font-mono">{a.student?.enrollmentNo}</p>
                  </div>
                  <div className="text-xs text-slate-400">
                    {a.markedAt ? new Date(a.markedAt).toLocaleTimeString() : 'Just now'}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
