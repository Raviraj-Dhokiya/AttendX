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
    <div className="animate-fade-in space-y-6">
      <div className="page-header flex items-start justify-between">
        <div>
          <h1 className="page-title text-gradient">Faculty Dashboard</h1>
          <p className="page-subtitle">Welcome back, {data.faculty?.userId?.name || 'Faculty'}</p>
        </div>
        <button onClick={() => navigate('/faculty/session')} className="btn-primary">
          <QrCode className="w-4 h-4 animate-pulse" /> Start Attendance
        </button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {cards.map((c) => (
          <div key={c.label} className="stat-card group">
            <div className={`stat-icon ${c.color}`}><c.icon className="w-5 h-5" /></div>
            <div>
              <div className="text-2xl font-black text-slate-800 dark:text-slate-100">{c.value}</div>
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-450 mt-0.5">{c.label}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="card p-6">
        <h2 className="text-sm font-bold text-slate-700 dark:text-slate-300 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <button onClick={() => navigate('/faculty/session')} className="btn-lg justify-start gap-4 text-left bg-gradient-to-br from-primary-600 to-blue-500 text-white hover:from-primary-700 hover:to-blue-600 shadow-md shadow-primary-500/10 hover:shadow-lg hover:shadow-primary-500/20 active:scale-[0.98] transition-all duration-300 w-full">
            <QrCode className="w-6 h-6 flex-shrink-0" />
            <div>
              <div className="font-extrabold text-sm tracking-wide">Start Attendance</div>
              <div className="text-2xs opacity-90 mt-0.5">Generate QR for students</div>
            </div>
          </button>
          <button onClick={() => navigate('/faculty/sessions')} className="btn-lg justify-start gap-4 text-left bg-gradient-to-br from-emerald-600 to-teal-500 text-white hover:from-emerald-700 hover:to-teal-600 shadow-md shadow-emerald-500/10 hover:shadow-lg hover:shadow-emerald-500/20 active:scale-[0.98] transition-all duration-300 w-full">
            <ClipboardList className="w-6 h-6 flex-shrink-0" />
            <div>
              <div className="font-extrabold text-sm tracking-wide">Past Sessions</div>
              <div className="text-2xs opacity-90 mt-0.5">View session history</div>
            </div>
          </button>
          <button onClick={() => navigate('/faculty/leaves')} className="btn-lg justify-start gap-4 text-left bg-gradient-to-br from-violet-600 to-indigo-500 text-white hover:from-violet-700 hover:to-indigo-600 shadow-md shadow-violet-500/10 hover:shadow-lg hover:shadow-violet-500/20 active:scale-[0.98] transition-all duration-300 w-full">
            <Users className="w-6 h-6 flex-shrink-0" />
            <div>
              <div className="font-extrabold text-sm tracking-wide">Leave Requests</div>
              <div className="text-2xs opacity-90 mt-0.5">Review student leaves</div>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}
