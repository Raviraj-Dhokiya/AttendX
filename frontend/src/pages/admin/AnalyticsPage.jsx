import { useEffect, useState } from 'react';
import { analyticsAPI } from '../../api';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Badge from '../../components/common/Badge';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  RadialBarChart, RadialBar, Legend
} from 'recharts';

export default function AnalyticsPage() {
  const [subjectData, setSubjectData] = useState([]);
  const [studentData, setStudentData] = useState([]);
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([analyticsAPI.getOverview(), analyticsAPI.getSubjectWise(), analyticsAPI.getStudentWise()])
      .then(([o, s, st]) => {
        setOverview(o.data.data);
        setSubjectData(s.data.data.slice(0, 10));
        setStudentData(st.data.data.slice(0, 20));
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner />;

  const riskCounts = studentData.reduce((acc, s) => { acc[s.riskLevel] = (acc[s.riskLevel] || 0) + 1; return acc; }, {});
  const riskData = [
    { name: 'Safe (≥75%)', value: riskCounts.safe || 0, fill: '#22c55e' },
    { name: 'Warning (65-75%)', value: riskCounts.warning || 0, fill: '#f59e0b' },
    { name: 'Critical (<65%)', value: riskCounts.critical || 0, fill: '#ef4444' },
  ];

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white/95 dark:bg-slate-800/95 backdrop-blur-md border border-slate-200/60 dark:border-slate-700/60 p-3 rounded-xl shadow-md animate-fade-in">
          <p className="text-xs font-bold text-slate-500 dark:text-slate-400">Subject: {label}</p>
          <p className="text-sm font-extrabold text-indigo-600 dark:text-indigo-400 mt-1">
            Avg Attendance: {payload[0].value}%
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="animate-fade-in space-y-6">
      <div className="page-header">
        <h1 className="page-title text-gradient">Analytics</h1>
        <p className="page-subtitle">Attendance insights and risk analysis</p>
      </div>

      {/* Overview */}
      {overview && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Total Sessions', value: overview.totalSessions, border: 'border-l-primary-500' },
            { label: 'Total Records', value: overview.totalRecords, border: 'border-l-indigo-500' },
            { label: 'Present Count', value: overview.presentRecords, border: 'border-l-emerald-500' },
            { label: 'Overall Rate', value: `${overview.overallPercent}%`, border: 'border-l-purple-500' },
          ].map((s) => (
            <div key={s.label} className={`card px-5 py-4 border-l-4 ${s.border} transition-all duration-300 hover:shadow-md`}>
              <div className="text-2xl font-black text-slate-800 dark:text-slate-100">{s.value}</div>
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-1">{s.label}</div>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Subject-wise bar chart */}
        <div className="card">
          <div className="card-header"><h2 className="text-sm font-bold text-slate-700 dark:text-slate-300">Subject-wise Attendance</h2></div>
          <div className="card-body">
            {subjectData.length === 0 ? <p className="text-sm text-slate-400 py-8 text-center">No data</p> : (
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={subjectData} layout="vertical" margin={{ top: 10, right: 5, left: -25, bottom: 0 }}>
                  <defs>
                    <linearGradient id="analyticsSubjGrad" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#6366f1" />
                      <stop offset="100%" stopColor="#4f46e5" />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} opacity={0.6} />
                  <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 10, fill: '#94a3b8', fontWeight: 500 }} />
                  <YAxis type="category" dataKey="subjectCode" tick={{ fontSize: 10, fill: '#64748b', fontWeight: 500 }} width={70} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="percentage" fill="url(#analyticsSubjGrad)" radius={[0, 5, 5, 0]} maxBarSize={20} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Risk level donut */}
        <div className="card">
          <div className="card-header"><h2 className="text-sm font-bold text-slate-700 dark:text-slate-300">Student Risk Levels</h2></div>
          <div className="card-body flex flex-col justify-center">
            <ResponsiveContainer width="100%" height={260}>
              <RadialBarChart cx="50%" cy="50%" innerRadius="25%" outerRadius="85%" barSize={14} data={riskData}>
                <RadialBar dataKey="value" cornerRadius={6} label={{ fill: '#64748b', fontSize: 10, fontWeight: 'bold', position: 'insideStart' }} />
                <Legend iconSize={8} iconType="circle" layout="vertical" verticalAlign="middle" align="right" wrapperStyle={{ fontSize: 11, fontWeight: 500 }} />
                <Tooltip contentStyle={{ fontSize: 11, borderRadius: 10, border: '1px solid #e2e8f0' }} />
              </RadialBarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Student risk table */}
      <div className="card">
        <div className="card-header flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-700 dark:text-slate-300">Students at Risk</h2>
          <span className="badge-red text-2xs uppercase tracking-wider font-extrabold px-3 py-1">Needs Attention</span>
        </div>
        <div className="table-container">
          <table className="table">
            <thead>
              <tr><th>Student</th><th>Department</th><th className="text-center">Present</th><th className="text-center">Total</th><th>Percentage</th><th>Risk Level</th></tr>
            </thead>
            <tbody>
              {studentData.filter((s) => s.riskLevel !== 'safe').length === 0 ? (
                <tr><td colSpan={6} className="text-center py-8 text-slate-450 text-sm font-medium">No at-risk students! Great attendance overall. 🎉</td></tr>
              ) : (
                studentData
                  .filter((s) => s.riskLevel !== 'safe')
                  .map((s) => (
                    <tr key={s.student._id}>
                      <td className="py-3.5">
                        <div className="font-semibold text-slate-800 dark:text-slate-100 text-sm">{s.student.userId?.name}</div>
                        <div className="text-2xs text-slate-400 dark:text-slate-500 font-mono mt-0.5">{s.student.enrollmentNo}</div>
                      </td>
                      <td className="text-sm text-slate-600 dark:text-slate-300">{s.student.department}</td>
                      <td className="text-center text-success-600 dark:text-success-400 font-bold">{s.present}</td>
                      <td className="text-center font-medium">{s.total}</td>
                      <td>
                        <div className="flex items-center gap-3">
                          <div className="flex-1 h-2 rounded-full bg-slate-100 dark:bg-slate-700 max-w-24 overflow-hidden">
                            <div className={`h-2 rounded-full bg-gradient-to-r ${s.percentage < 65 ? 'from-red-500 to-danger-500' : 'from-amber-400 to-warning-500'}`} style={{ width: `${s.percentage}%` }} />
                          </div>
                          <span className="text-sm font-bold">{s.percentage}%</span>
                        </div>
                      </td>
                      <td><Badge label={s.riskLevel} /></td>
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
