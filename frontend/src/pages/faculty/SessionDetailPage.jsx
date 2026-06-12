import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { facultyAPI } from '../../api';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Badge from '../../components/common/Badge';
import { ArrowLeft, Users, CheckCircle, XCircle, Clock, MapPin, Percent } from 'lucide-react';

export default function SessionDetailPage() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState(null);
  const [attendance, setAttendance] = useState([]);
  const [stats, setStats] = useState({ present: 0, total: 0, percentage: 0 });
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const { data } = await facultyAPI.getSessionAttendance(sessionId);
        setSession(data.data.session);
        setAttendance(data.data.attendance);
        setStats(data.data.stats);
      } catch (err) {
        console.error('Failed to load session:', err);
        setError(err.response?.data?.message || 'Failed to load session details.');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [sessionId]);

  if (loading) {
    return (
      <div className="flex justify-center items-center py-20">
        <LoadingSpinner text="Loading session details..." />
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-20">
        <XCircle className="w-12 h-12 text-danger-500 mx-auto mb-4" />
        <h2 className="text-lg font-semibold text-slate-800 mb-2">Error</h2>
        <p className="text-sm text-slate-500 mb-4">{error}</p>
        <button onClick={() => navigate('/faculty/sessions')} className="btn-secondary">
          <ArrowLeft className="w-4 h-4" /> Go Back
        </button>
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div className="page-header flex items-start justify-between">
        <div>
          <button onClick={() => navigate('/faculty/sessions')} className="flex items-center gap-1 text-sm text-slate-500 hover:text-primary-600 transition-colors mb-2">
            <ArrowLeft className="w-4 h-4" /> Back to Sessions
          </button>
          <h1 className="page-title">Session Details</h1>
          <p className="page-subtitle">
            Session ID: <span className="font-mono text-slate-700">{session?.sessionId}</span>
          </p>
        </div>
        <Badge label={session?.active ? 'active' : 'ended'} />
      </div>

      {/* Session Info Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="card p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-primary-50 flex items-center justify-center">
              <CheckCircle className="w-5 h-5 text-primary-600" />
            </div>
            <div>
              <div className="text-2xl font-bold text-slate-800">{stats.present}</div>
              <div className="text-xs text-slate-500">Students Present</div>
            </div>
          </div>
        </div>

        <div className="card p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center">
              <Users className="w-5 h-5 text-slate-600" />
            </div>
            <div>
              <div className="text-2xl font-bold text-slate-800">{stats.total}</div>
              <div className="text-xs text-slate-500">Total Students</div>
            </div>
          </div>
        </div>

        <div className="card p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-success-50 flex items-center justify-center">
              <Percent className="w-5 h-5 text-success-600" />
            </div>
            <div>
              <div className="text-2xl font-bold text-slate-800">{stats.percentage}%</div>
              <div className="text-xs text-slate-500">Attendance Rate</div>
            </div>
          </div>
        </div>

        <div className="card p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center">
              <Clock className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <div className="text-sm font-bold text-slate-800">{session?.date}</div>
              <div className="text-xs text-slate-500">{session?.classroom}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Session Details */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <div className="card p-5">
          <h3 className="text-sm font-semibold text-slate-700 mb-3">Subject</h3>
          <div className="text-base font-medium text-slate-800">{session?.subject?.subjectName}</div>
          <div className="text-xs text-slate-400 font-mono mt-1">{session?.subject?.subjectCode}</div>
        </div>
        <div className="card p-5">
          <h3 className="text-sm font-semibold text-slate-700 mb-3">Department & Semester</h3>
          <div className="text-base font-medium text-slate-800">{session?.department}</div>
          <div className="text-xs text-slate-400 mt-1">Semester {session?.semester}</div>
        </div>
        <div className="card p-5">
          <h3 className="text-sm font-semibold text-slate-700 mb-3">Location</h3>
          <div className="flex items-center gap-1.5 text-sm text-slate-700">
            <MapPin className="w-4 h-4 text-slate-400" />
            {session?.classroom}
          </div>
          <div className="text-xs text-slate-400 mt-1">
            Radius: {session?.radius || 100}m
          </div>
        </div>
      </div>

      {/* Attendance Table */}
      <div className="card">
        <div className="card-header flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-700">Attendance Records</h2>
          <span className="text-xs text-slate-400">{attendance.length} records</span>
        </div>
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>#</th>
                <th>Student Name</th>
                <th>Enrollment No.</th>
                <th>Email</th>
                <th>Status</th>
                <th>Marked At</th>
                <th>GPS Distance</th>
              </tr>
            </thead>
            <tbody>
              {attendance.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-8 text-slate-400 text-sm">
                    No attendance records for this session
                  </td>
                </tr>
              ) : (
                attendance.map((a, idx) => (
                  <tr key={a._id}>
                    <td className="text-slate-400 text-xs">{idx + 1}</td>
                    <td className="font-medium text-slate-800">{a.student?.userId?.name || '—'}</td>
                    <td className="font-mono text-xs">{a.student?.enrollmentNo || '—'}</td>
                    <td className="text-slate-500 text-sm">{a.student?.userId?.email || '—'}</td>
                    <td>
                      <Badge label={a.status} />
                    </td>
                    <td className="text-sm text-slate-600">
                      {a.markedAt ? new Date(a.markedAt).toLocaleTimeString('en-IN', {
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit',
                        hour12: true,
                      }) : '—'}
                    </td>
                    <td className="text-sm text-slate-500">
                      {a.location?.distance != null ? `${a.location.distance}m` : '—'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
