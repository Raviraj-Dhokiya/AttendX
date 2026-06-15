import { useEffect, useState } from 'react';
import { studentAPI } from '../../api';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { AlertTriangle, BookOpen, Calendar, TrendingUp } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { useNavigate } from 'react-router-dom';

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

export default function StudentDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    studentAPI.getDashboard()
      .then((r) => setData(r.data.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner />;
  if (!data) return <div className="text-slate-500 text-sm">Failed to load dashboard.</div>;

  const { stats, subjectStats, monthlyTrend } = data;
  const monthly = (monthlyTrend || []).map((m) => ({
    name: MONTHS[m._id.month - 1],
    percentage: m.total ? Math.round((m.present / m.total) * 100) : 0,
  }));

  const subjChartData = (subjectStats || []).map((s) => ({
    name: s.subjectInfo?.subjectCode || 'N/A',
    percentage: s.total ? Math.round((s.present / s.total) * 100) : 0,
    fullName: s.subjectInfo?.subjectName || 'Unknown',
  }));

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-white/95 dark:bg-slate-800/95 backdrop-blur-md border border-slate-200/60 dark:border-slate-700/60 p-3 rounded-xl shadow-md">
          <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
            {data.fullName || label}
          </p>
          <p className="text-sm font-extrabold text-primary-600 dark:text-primary-400 mt-1">
            Attendance: {payload[0].value}%
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="animate-fade-in space-y-6">
      <div className="page-header">
        <h1 className="page-title text-gradient">My Dashboard</h1>
        <p className="page-subtitle">Your attendance overview – {data.student?.department}, Semester {data.student?.semester}</p>
      </div>

      {/* Shortage warning */}
      {stats.isAtRisk && (
        <div className="p-4 bg-danger-50 border border-danger-200/50 rounded-xl flex items-start gap-3 shadow-sm shadow-danger-100/50 animate-pulse-glow dark:bg-danger-500/10 dark:border-danger-500/20">
          <AlertTriangle className="w-5 h-5 text-danger-600 dark:text-danger-400 flex-shrink-0 mt-0.5 animate-bounce" />
          <div>
            <p className="text-sm font-bold text-danger-800 dark:text-danger-300">Attendance Shortage Alert!</p>
            <p className="text-sm text-danger-700 dark:text-danger-400 mt-0.5">
              Your overall attendance is <strong className="text-danger-800 dark:text-danger-300">{stats.percentage}%</strong>, which is below the required 75% threshold.
              Please contact your faculty immediately.
            </p>
          </div>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Overall Attendance', value: `${stats.percentage}%`, icon: TrendingUp, color: stats.isAtRisk ? 'bg-danger-50 text-danger-600 dark:bg-danger-500/15 dark:text-danger-400' : 'bg-success-50 text-success-700 dark:bg-success-500/15 dark:text-success-400' },
          { label: 'Present Count', value: stats.present, icon: Calendar, color: 'bg-success-50 text-success-700 dark:bg-success-500/15 dark:text-success-400' },
          { label: 'Absent Count', value: stats.absent, icon: Calendar, color: 'bg-danger-50 text-danger-600 dark:bg-danger-500/15 dark:text-danger-400' },
          { label: 'Total Classes', value: stats.total, icon: BookOpen, color: 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300' },
        ].map((c) => (
          <div key={c.label} className="stat-card group">
            <div className={`stat-icon ${c.color}`}><c.icon className="w-5 h-5" /></div>
            <div>
              <div className="text-2xl font-black text-slate-800 dark:text-slate-100">{c.value}</div>
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-450 mt-0.5">{c.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Attendance % bar */}
      <div className="card p-5">
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">Overall Attendance Progress</span>
          <span className={`text-lg font-black ${stats.isAtRisk ? 'text-danger-600 dark:text-danger-400' : 'text-success-700 dark:text-success-400'}`}>{stats.percentage}%</span>
        </div>
        <div className="h-3.5 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden p-[2px]">
          <div
            className={`h-2.5 rounded-full transition-all duration-1000 bg-gradient-to-r ${stats.percentage < 65 ? 'from-red-500 to-danger-500 shadow-lg shadow-red-500/20' : stats.percentage < 75 ? 'from-amber-400 to-warning-500 shadow-lg shadow-amber-500/20' : 'from-success-500 to-emerald-500 shadow-lg shadow-success-500/20'}`}
            style={{ width: `${Math.min(100, stats.percentage)}%` }}
          />
        </div>
        <div className="flex justify-between text-[10px] font-bold text-slate-450 uppercase mt-2">
          <span>0%</span>
          <span className="text-warning-600 dark:text-warning-400">75% (Required Min)</span>
          <span>100%</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Monthly trend */}
        <div className="card">
          <div className="card-header"><h2 className="text-sm font-bold text-slate-700 dark:text-slate-300">Monthly Trend</h2></div>
          <div className="card-body">
            {monthly.length === 0 ? (
              <p className="text-sm text-slate-400 text-center py-8">No data yet</p>
            ) : (
              <ResponsiveContainer width="100%" height={200}>
                <AreaChart data={monthly} margin={{ top: 10, right: 5, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="studentTrendGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.01}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" opacity={0.6} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#94a3b8', fontWeight: 500 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#94a3b8', fontWeight: 500 }} />
                  <Tooltip content={<CustomTooltip />} />
                  <Area type="monotone" dataKey="percentage" stroke="#3b82f6" strokeWidth={2.5} fill="url(#studentTrendGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Subject-wise */}
        <div className="card">
          <div className="card-header"><h2 className="text-sm font-bold text-slate-700 dark:text-slate-300">Subject-wise Attendance</h2></div>
          <div className="card-body">
            {subjChartData.length === 0 ? (
              <p className="text-sm text-slate-400 text-center py-8">No data yet</p>
            ) : (
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={subjChartData} margin={{ top: 10, right: 5, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="studentSubjGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#3b82f6" />
                      <stop offset="100%" stopColor="#60a5fa" />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" opacity={0.6} />
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#94a3b8', fontWeight: 500 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: '#94a3b8', fontWeight: 500 }} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="percentage" fill="url(#studentSubjGrad)" radius={[5, 5, 0, 0]} maxBarSize={35} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
