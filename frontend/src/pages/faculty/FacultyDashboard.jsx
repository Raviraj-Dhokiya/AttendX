import { useEffect, useState } from 'react';
import { facultyAPI } from '../../api';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { ClipboardList, TrendingUp, Users, QrCode } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function FacultyDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    facultyAPI.getDashboard()
      .then((r) => setData(r.data.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner />;
  if (!data) return <div className="text-slate-500 text-sm">Failed to load dashboard.</div>;

  const { stats } = data;

  const cards = [
    { label: "Today's Lectures", value: stats.todayLectures, icon: ClipboardList, color: 'bg-primary-50 text-primary-600' },
    { label: 'Attendance Taken Today', value: stats.attendanceTakenToday, icon: TrendingUp, color: 'bg-success-50 text-success-700' },
    { label: 'Total Students (Dept)', value: stats.totalStudents, icon: Users, color: 'bg-slate-100 text-slate-600' },
    { label: 'Attendance %', value: `${stats.attendancePercentage}%`, icon: TrendingUp, color: stats.attendancePercentage < 75 ? 'bg-danger-50 text-danger-700' : 'bg-success-50 text-success-700' },
  ];

  return (
    <div>
      <div className="page-header flex items-start justify-between">
        <div>
          <h1 className="page-title">Faculty Dashboard</h1>
          <p className="page-subtitle">Welcome back, {data.faculty?.userId?.name || 'Faculty'}</p>
        </div>
        <button onClick={() => navigate('/faculty/session')} className="btn-primary">
          <QrCode className="w-4 h-4" /> Start Attendance
        </button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {cards.map((c) => (
          <div key={c.label} className="stat-card">
            <div className={`stat-icon ${c.color}`}><c.icon className="w-5 h-5" /></div>
            <div>
              <div className="text-2xl font-bold text-slate-800">{c.value}</div>
              <div className="text-xs text-slate-500 mt-0.5">{c.label}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="card p-6">
        <h2 className="text-sm font-semibold text-slate-700 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <button onClick={() => navigate('/faculty/session')} className="btn-primary btn-lg justify-start gap-3 text-left">
            <QrCode className="w-5 h-5" />
            <div><div className="font-semibold">Start Attendance</div><div className="text-xs opacity-80">Generate QR for students</div></div>
          </button>
          <button onClick={() => navigate('/faculty/sessions')} className="btn-secondary btn-lg justify-start gap-3 text-left">
            <ClipboardList className="w-5 h-5" />
            <div><div className="font-semibold">Past Sessions</div><div className="text-xs text-slate-500">View session history</div></div>
          </button>
          <button onClick={() => navigate('/faculty/leaves')} className="btn-secondary btn-lg justify-start gap-3 text-left">
            <Users className="w-5 h-5" />
            <div><div className="font-semibold">Leave Requests</div><div className="text-xs text-slate-500">Review student leaves</div></div>
          </button>
        </div>
      </div>
    </div>
  );
}
