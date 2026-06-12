import { useEffect, useState } from 'react';
import { facultyAPI } from '../../api';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Badge from '../../components/common/Badge';
import { useNavigate } from 'react-router-dom';
import { Eye } from 'lucide-react';
import { format } from 'date-fns';

export default function PastSessionsPage() {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    facultyAPI.getSessions()
      .then((r) => setSessions(r.data.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Past Sessions</h1>
        <p className="page-subtitle">History of all your attendance sessions</p>
      </div>

      <div className="card">
        <div className="table-container">
          <table className="table">
            <thead>
              <tr><th>Session ID</th><th>Date</th><th>Subject</th><th>Classroom</th><th>Status</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {loading ? <tr><td colSpan={6}><LoadingSpinner /></td></tr> :
               sessions.length === 0 ? <tr><td colSpan={6} className="text-center py-8 text-slate-400 text-sm">No sessions found</td></tr> :
               sessions.map((s) => (
                <tr key={s._id}>
                  <td className="font-mono text-xs">{s.sessionId}</td>
                  <td className="text-sm">{s.date}</td>
                  <td>
                    <div className="text-sm font-medium">{s.subject?.subjectName}</div>
                    <div className="text-xs text-slate-400 font-mono">{s.subject?.subjectCode}</div>
                  </td>
                  <td className="text-sm">{s.classroom}</td>
                  <td><Badge label={s.active ? 'active' : 'inactive'} /></td>
                  <td>
                    <button onClick={() => navigate(`/faculty/sessions/${s.sessionId}`)} className="btn btn-secondary btn-sm">
                      <Eye className="w-3.5 h-3.5" /> View
                    </button>
                  </td>
                </tr>
               ))
              }
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
