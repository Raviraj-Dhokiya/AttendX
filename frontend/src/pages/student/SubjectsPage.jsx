import { useEffect, useState } from 'react';
import { studentAPI } from '../../api';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Badge from '../../components/common/Badge';

export default function SubjectsPage() {
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    studentAPI.getSubjects()
      .then((r) => setSubjects(r.data.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">My Subjects</h1>
        <p className="page-subtitle">Subjects enrolled for your semester</p>
      </div>

      {loading ? <LoadingSpinner /> : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {subjects.map((s) => (
            <div key={s._id} className="card p-5">
              <div className="flex items-start justify-between mb-3">
                <span className="font-mono text-xs font-semibold text-primary-600 bg-primary-50 px-2 py-1 rounded">{s.subjectCode}</span>
                <span className="text-xs text-slate-400">Sem {s.semester}</span>
              </div>
              <h3 className="font-semibold text-slate-800 mb-1">{s.subjectName}</h3>
              <p className="text-sm text-slate-500">{s.department}</p>
              <div className="mt-3 pt-3 border-t border-slate-100">
                <p className="text-xs text-slate-400">Faculty: <span className="text-slate-600 font-medium">{s.faculty?.userId?.name || '—'}</span></p>
                <p className="text-xs text-slate-400 mt-0.5">Credits: {s.credits}</p>
              </div>
            </div>
          ))}
          {subjects.length === 0 && <p className="text-slate-400 text-sm col-span-3 py-8 text-center">No subjects found for your department/semester.</p>}
        </div>
      )}
    </div>
  );
}
