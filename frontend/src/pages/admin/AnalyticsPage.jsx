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

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Analytics</h1>
        <p className="page-subtitle">Attendance insights and risk analysis</p>
      </div>

      {/* Overview */}
      {overview && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          {[
            { label: 'Total Sessions', value: overview.totalSessions },
            { label: 'Total Records', value: overview.totalRecords },
            { label: 'Present Count', value: overview.presentRecords },
            { label: 'Overall Rate', value: `${overview.overallPercent}%` },
          ].map((s) => (
            <div key={s.label} className="card px-5 py-4">
              <div className="text-2xl font-bold text-slate-800">{s.value}</div>
              <div className="text-xs text-slate-500 mt-1">{s.label}</div>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Subject-wise bar chart */}
        <div className="card">
          <div className="card-header"><h2 className="text-sm font-semibold text-slate-700">Subject-wise Attendance</h2></div>
          <div className="card-body">
            {subjectData.length === 0 ? <p className="text-sm text-slate-400 py-8 text-center">No data</p> : (
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={subjectData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
                  <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 10, fill: '#94a3b8' }} />
                  <YAxis type="category" dataKey="subjectCode" tick={{ fontSize: 10, fill: '#64748b' }} width={60} />
                  <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} formatter={(v) => [`${v}%`]} />
                  <Bar dataKey="percentage" fill="#3b82f6" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Risk level donut */}
        <div className="card">
          <div className="card-header"><h2 className="text-sm font-semibold text-slate-700">Student Risk Levels</h2></div>
          <div className="card-body">
            <ResponsiveContainer width="100%" height={260}>
              <RadialBarChart cx="50%" cy="50%" innerRadius="30%" outerRadius="90%" data={riskData}>
                <RadialBar dataKey="value" cornerRadius={4} label={{ fill: '#64748b', fontSize: 11 }} />
                <Legend iconSize={10} wrapperStyle={{ fontSize: 12 }} />
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
              </RadialBarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Student risk table */}
      <div className="card">
        <div className="card-header"><h2 className="text-sm font-semibold text-slate-700">Students at Risk</h2></div>
        <div className="table-container">
          <table className="table">
            <thead>
              <tr><th>Student</th><th>Department</th><th>Present</th><th>Total</th><th>Percentage</th><th>Risk Level</th></tr>
            </thead>
            <tbody>
              {studentData.filter((s) => s.riskLevel !== 'safe').length === 0 ? (
                <tr><td colSpan={6} className="text-center py-6 text-slate-400 text-sm">No at-risk students! Great attendance overall.</td></tr>
              ) : (
                studentData
                  .filter((s) => s.riskLevel !== 'safe')
                  .map((s) => (
                    <tr key={s.student._id}>
                      <td>
                        <div className="font-medium text-slate-800 text-sm">{s.student.userId?.name}</div>
                        <div className="text-xs text-slate-400 font-mono">{s.student.enrollmentNo}</div>
                      </td>
                      <td className="text-sm">{s.student.department}</td>
                      <td className="text-center text-success-700 font-medium">{s.present}</td>
                      <td className="text-center">{s.total}</td>
                      <td>
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-1.5 rounded-full bg-slate-200 max-w-20">
                            <div className={`h-1.5 rounded-full ${s.percentage < 65 ? 'bg-danger-500' : 'bg-warning-500'}`} style={{ width: `${s.percentage}%` }} />
                          </div>
                          <span className="text-sm font-medium">{s.percentage}%</span>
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
