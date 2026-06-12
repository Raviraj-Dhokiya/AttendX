import { useEffect, useState } from 'react';
import { adminAPI } from '../../api';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend
} from 'recharts';
import { Users, UserSquare, Building2, BookOpen, TrendingUp, AlertCircle } from 'lucide-react';

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminAPI.getDashboard()
      .then((r) => setData(r.data.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner />;
  if (!data) return <div className="text-slate-500 text-sm">Failed to load dashboard data.</div>;

  const monthlyData = (data.monthlyTrend || []).map((m) => ({
    name: MONTHS[m._id.month - 1],
    total: m.total,
    present: m.present,
    percentage: m.total ? Math.round((m.present / m.total) * 100) : 0,
  }));

  const deptData = (data.deptAttendance || []).map((d) => ({
    name: d._id?.length > 12 ? d._id.substring(0, 12) + '…' : d._id,
    percentage: d.total ? Math.round((d.present / d.total) * 100) : 0,
  }));

  const stats = [
    { label: 'Total Students', value: data.stats.totalStudents, icon: Users, color: 'bg-primary-50 text-primary-600' },
    { label: 'Total Faculty', value: data.stats.totalFaculty, icon: UserSquare, color: 'bg-success-50 text-success-700' },
    { label: 'Departments', value: data.stats.totalDepartments, icon: Building2, color: 'bg-warning-50 text-warning-700' },
    { label: 'Subjects', value: data.stats.totalSubjects, icon: BookOpen, color: 'bg-purple-50 text-purple-700' },
    { label: "Today's Attendance", value: `${data.stats.todayAttendancePercent}%`, icon: TrendingUp, color: data.stats.todayAttendancePercent < 75 ? 'bg-danger-50 text-danger-700' : 'bg-success-50 text-success-700' },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Admin Dashboard</h1>
        <p className="page-subtitle">System overview and attendance analytics</p>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 mb-6">
        {stats.map((s) => (
          <div key={s.label} className="stat-card">
            <div className={`stat-icon ${s.color}`}>
              <s.icon className="w-5 h-5" />
            </div>
            <div>
              <div className="text-2xl font-bold text-slate-800">{s.value}</div>
              <div className="text-xs text-slate-500 mt-0.5">{s.label}</div>
            </div>
          </div>
        ))}
      </div>

      {data.stats.todayAttendancePercent < 75 && (
        <div className="mb-6 p-4 bg-warning-50 border border-warning-200 rounded-lg flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-warning-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-warning-800">Low Attendance Alert</p>
            <p className="text-sm text-warning-700 mt-0.5">
              Today's overall attendance is {data.stats.todayAttendancePercent}%, which is below the 75% threshold.
            </p>
          </div>
        </div>
      )}

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <div className="card-header">
            <h2 className="text-sm font-semibold text-slate-700">Monthly Attendance Trend</h2>
          </div>
          <div className="card-body">
            {monthlyData.length === 0 ? (
              <p className="text-sm text-slate-400 text-center py-8">No data yet</p>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <AreaChart data={monthlyData}>
                  <defs>
                    <linearGradient id="pctGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.15}/>
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#94a3b8' }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#94a3b8' }} />
                  <Tooltip
                    contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #e2e8f0' }}
                    formatter={(v) => [`${v}%`, 'Attendance']}
                  />
                  <Area type="monotone" dataKey="percentage" stroke="#3b82f6" strokeWidth={2} fill="url(#pctGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="text-sm font-semibold text-slate-700">Department-wise Attendance</h2>
          </div>
          <div className="card-body">
            {deptData.length === 0 ? (
              <p className="text-sm text-slate-400 text-center py-8">No data yet</p>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={deptData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
                  <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11, fill: '#94a3b8' }} />
                  <YAxis type="category" dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} width={80} />
                  <Tooltip
                    contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #e2e8f0' }}
                    formatter={(v) => [`${v}%`, 'Attendance']}
                  />
                  <Bar dataKey="percentage" fill="#3b82f6" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
