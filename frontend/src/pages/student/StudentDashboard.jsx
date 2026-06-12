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

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">My Dashboard</h1>
        <p className="page-subtitle">Your attendance overview – {data.student?.department}, Semester {data.student?.semester}</p>
      </div>

      {/* Shortage warning */}
      {stats.isAtRisk && (
        <div className="mb-6 p-4 bg-danger-50 border border-danger-200 rounded-lg flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-danger-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-danger-800">Attendance Shortage Alert!</p>
            <p className="text-sm text-danger-700 mt-0.5">
              Your overall attendance is <strong>{stats.percentage}%</strong>, which is below the required 75% threshold.
              Please contact your faculty immediately.
            </p>
          </div>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Overall Attendance', value: `${stats.percentage}%`, icon: TrendingUp, color: stats.isAtRisk ? 'bg-danger-50 text-danger-600' : 'bg-success-50 text-success-700' },
          { label: 'Present Count', value: stats.present, icon: Calendar, color: 'bg-success-50 text-success-700' },
          { label: 'Absent Count', value: stats.absent, icon: Calendar, color: 'bg-danger-50 text-danger-600' },
          { label: 'Total Classes', value: stats.total, icon: BookOpen, color: 'bg-slate-100 text-slate-600' },
        ].map((c) => (
          <div key={c.label} className="stat-card">
            <div className={`stat-icon ${c.color}`}><c.icon className="w-5 h-5" /></div>
            <div>
              <div className="text-2xl font-bold text-slate-800">{c.value}</div>
              <div className="text-xs text-slate-500 mt-0.5">{c.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Attendance % bar */}
      <div className="card mb-6 p-5">
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm font-medium text-slate-700">Overall Attendance</span>
          <span className={`text-lg font-bold ${stats.isAtRisk ? 'text-danger-600' : 'text-success-700'}`}>{stats.percentage}%</span>
        </div>
        <div className="h-3 bg-slate-200 rounded-full overflow-hidden">
          <div
            className={`h-3 rounded-full transition-all ${stats.percentage < 65 ? 'bg-danger-500' : stats.percentage < 75 ? 'bg-warning-500' : 'bg-success-500'}`}
            style={{ width: `${Math.min(100, stats.percentage)}%` }}
          />
        </div>
        <div className="flex justify-between text-xs text-slate-400 mt-2">
          <span>0%</span>
          <span className="text-warning-600">75% (Required)</span>
          <span>100%</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Monthly trend */}
        <div className="card">
          <div className="card-header"><h2 className="text-sm font-semibold text-slate-700">Monthly Trend</h2></div>
          <div className="card-body">
            {monthly.length === 0 ? (
              <p className="text-sm text-slate-400 text-center py-8">No data yet</p>
            ) : (
              <ResponsiveContainer width="100%" height={200}>
                <AreaChart data={monthly}>
                  <defs>
                    <linearGradient id="sg" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.15}/>
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#94a3b8' }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#94a3b8' }} />
                  <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} formatter={(v) => [`${v}%`]} />
                  <Area type="monotone" dataKey="percentage" stroke="#3b82f6" strokeWidth={2} fill="url(#sg)" />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Subject-wise */}
        <div className="card">
          <div className="card-header"><h2 className="text-sm font-semibold text-slate-700">Subject-wise Attendance</h2></div>
          <div className="card-body">
            {subjChartData.length === 0 ? (
              <p className="text-sm text-slate-400 text-center py-8">No data yet</p>
            ) : (
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={subjChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#94a3b8' }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: '#94a3b8' }} />
                  <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} formatter={(v, n, p) => [`${v}%`, p.payload.fullName]} />
                  <Bar dataKey="percentage" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
