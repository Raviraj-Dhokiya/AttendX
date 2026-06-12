import { useEffect, useState } from 'react';
import { studentAPI, adminAPI } from '../../api';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Badge from '../../components/common/Badge';
import Pagination from '../../components/common/Pagination';
import { Search } from 'lucide-react';

export default function AttendanceHistoryPage() {
  const [records, setRecords] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({});
  const [filters, setFilters] = useState({ subject: '', startDate: '', endDate: '' });

  const fetchRecords = async () => {
    setLoading(true);
    try {
      const params = { page, limit: 20 };
      if (filters.subject) params.subject = filters.subject;
      if (filters.startDate) params.startDate = filters.startDate;
      if (filters.endDate) params.endDate = filters.endDate;

      const { data } = await studentAPI.getAttendance(params);
      setRecords(data.data);
      setPagination(data.pagination);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  useEffect(() => {
    studentAPI.getSubjects().then((r) => setSubjects(r.data.data)).catch(() => {});
  }, []);

  useEffect(() => { fetchRecords(); }, [page, filters]);

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Attendance History</h1>
        <p className="page-subtitle">Your complete attendance record</p>
      </div>

      {/* Filters */}
      <div className="card mb-4">
        <div className="card-body py-3">
          <div className="flex flex-wrap gap-3">
            <select className="input w-52" value={filters.subject} onChange={(e) => setFilters({ ...filters, subject: e.target.value })}>
              <option value="">All Subjects</option>
              {subjects.map((s) => <option key={s._id} value={s._id}>{s.subjectName}</option>)}
            </select>
            <div className="flex gap-2 items-center">
              <input type="date" className="input w-40" value={filters.startDate} onChange={(e) => setFilters({ ...filters, startDate: e.target.value })} />
              <span className="text-slate-400 text-sm">to</span>
              <input type="date" className="input w-40" value={filters.endDate} onChange={(e) => setFilters({ ...filters, endDate: e.target.value })} />
            </div>
            <button className="btn-secondary" onClick={() => setFilters({ subject: '', startDate: '', endDate: '' })}>Clear</button>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="table-container">
          <table className="table">
            <thead>
              <tr><th>Date</th><th>Subject</th><th>Faculty</th><th>Time</th><th>Status</th><th>GPS</th></tr>
            </thead>
            <tbody>
              {loading ? <tr><td colSpan={6}><LoadingSpinner /></td></tr> :
               records.length === 0 ? <tr><td colSpan={6} className="text-center py-8 text-slate-400 text-sm">No records found for the selected filters</td></tr> :
               records.map((r) => (
                <tr key={r._id}>
                  <td className="font-medium text-slate-800">{r.date}</td>
                  <td>
                    <div className="text-sm font-medium">{r.subject?.subjectName}</div>
                    <div className="text-xs text-slate-400 font-mono">{r.subject?.subjectCode}</div>
                  </td>
                  <td className="text-sm">{r.faculty?.userId?.name || '—'}</td>
                  <td className="text-sm text-slate-500">
                    {r.markedAt ? new Date(r.markedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '—'}
                  </td>
                  <td><Badge label={r.status} /></td>
                  <td>
                    <span className={`text-xs font-medium ${r.gpsVerified ? 'text-success-700' : 'text-slate-400'}`}>
                      {r.gpsVerified ? '✓ Verified' : '—'}
                    </span>
                  </td>
                </tr>
               ))
              }
            </tbody>
          </table>
        </div>
        <Pagination page={pagination.page} pages={pagination.pages} onPage={setPage} />
      </div>
    </div>
  );
}
