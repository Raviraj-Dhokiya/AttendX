import { useEffect, useState } from 'react';
import { adminAPI } from '../../api';
import Modal from '../../components/common/Modal';
import { Input, Select } from '../../components/common/Input';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const DEPARTMENTS = ['Computer Engineering', 'Information Technology', 'Mechanical Engineering', 'Civil Engineering', 'Electrical Engineering'];

const empty = { day: '', subject: '', faculty: '', department: '', semester: '', startTime: '', endTime: '', classroom: '', latitude: 19.076, longitude: 72.8777 };

export default function TimetablePage() {
  const [timetables, setTimetables] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [faculty, setFaculty] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState({ open: false, mode: 'add', data: null });
  const [form, setForm] = useState(empty);
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [filterDay, setFilterDay] = useState('');
  const [filterDept, setFilterDept] = useState('');

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [tRes, sRes, fRes] = await Promise.all([
        adminAPI.getTimetables({ day: filterDay || undefined, department: filterDept || undefined }),
        adminAPI.getSubjects(),
        adminAPI.getFaculty(),
      ]);
      setTimetables(tRes.data.data);
      setSubjects(sRes.data.data);
      setFaculty(fRes.data.data);
    } catch { toast.error('Failed to load timetable'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchAll(); }, [filterDay, filterDept]);

  const openEdit = (t) => {
    setForm({ day: t.day, subject: t.subject?._id || '', faculty: t.faculty?._id || '', department: t.department, semester: t.semester, startTime: t.startTime, endTime: t.endTime, classroom: t.classroom, latitude: t.latitude, longitude: t.longitude });
    setModal({ open: true, mode: 'edit', data: t });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (modal.mode === 'add') { await adminAPI.createTimetable(form); toast.success('Timetable entry created'); }
      else { await adminAPI.updateTimetable(modal.data._id, form); toast.success('Timetable updated'); }
      setModal({ open: false });
      fetchAll();
    } catch (err) { toast.error(err.response?.data?.message || 'Save failed'); }
    finally { setSaving(false); }
  };

  const handleDelete = async () => {
    try { await adminAPI.deleteTimetable(deleteId); toast.success('Entry deleted'); setDeleteId(null); fetchAll(); }
    catch { toast.error('Delete failed'); }
  };

  const upd = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const filteredSubjects = form.department ? subjects.filter((s) => s.department === form.department) : subjects;
  const filteredFaculty = form.department ? faculty.filter((f) => f.department === form.department) : faculty;

  return (
    <div>
      <div className="page-header flex items-start justify-between">
        <div><h1 className="page-title">Timetable Management</h1><p className="page-subtitle">Manage class schedules and classroom assignments</p></div>
        <button id="add-timetable-btn" onClick={() => { setForm(empty); setModal({ open: true, mode: 'add' }); }} className="btn-primary">
          <Plus className="w-4 h-4" /> Add Entry
        </button>
      </div>

      <div className="flex gap-3 mb-4">
        <select className="input w-40" value={filterDay} onChange={(e) => setFilterDay(e.target.value)}>
          <option value="">All Days</option>
          {DAYS.map((d) => <option key={d} value={d}>{d}</option>)}
        </select>
        <select className="input w-60" value={filterDept} onChange={(e) => setFilterDept(e.target.value)}>
          <option value="">All Departments</option>
          {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
        </select>
      </div>

      <div className="card">
        <div className="table-container">
          <table className="table">
            <thead>
              <tr><th>Day</th><th>Subject</th><th>Faculty</th><th>Dept/Sem</th><th>Time</th><th>Classroom</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {loading ? <tr><td colSpan={7}><LoadingSpinner /></td></tr> :
               timetables.length === 0 ? <tr><td colSpan={7} className="text-center py-8 text-slate-400 text-sm">No entries found</td></tr> :
               timetables.map((t) => (
                <tr key={t._id}>
                  <td className="font-medium">{t.day}</td>
                  <td>
                    <div className="font-medium text-slate-800 text-sm">{t.subject?.subjectName}</div>
                    <div className="text-xs text-slate-400 font-mono">{t.subject?.subjectCode}</div>
                  </td>
                  <td className="text-sm">{t.faculty?.userId?.name || '—'}</td>
                  <td className="text-xs text-slate-500">{t.department}<br />Sem {t.semester}</td>
                  <td className="text-sm font-mono">{t.startTime} – {t.endTime}</td>
                  <td className="text-sm">{t.classroom}</td>
                  <td>
                    <div className="flex gap-1">
                      <button onClick={() => openEdit(t)} className="btn btn-secondary btn-sm"><Pencil className="w-3.5 h-3.5" /></button>
                      <button onClick={() => setDeleteId(t._id)} className="btn btn-danger btn-sm"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  </td>
                </tr>
               ))
              }
            </tbody>
          </table>
        </div>
      </div>

      <Modal isOpen={modal.open} onClose={() => setModal({ open: false })} title={modal.mode === 'add' ? 'Add Timetable Entry' : 'Edit Entry'} size="lg"
        footer={<><button onClick={() => setModal({ open: false })} className="btn-secondary">Cancel</button><button form="tt-form" type="submit" disabled={saving} className="btn-primary">{saving ? 'Saving...' : 'Save'}</button></>}>
        <form id="tt-form" onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Select id="tt-day" label="Day" required value={form.day} onChange={upd('day')}>
              <option value="">Select Day</option>
              {DAYS.map((d) => <option key={d} value={d}>{d}</option>)}
            </Select>
            <Select id="tt-dept" label="Department" required value={form.department} onChange={upd('department')}>
              <option value="">Select Department</option>
              {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Select id="tt-subj" label="Subject" required value={form.subject} onChange={upd('subject')}>
              <option value="">Select Subject</option>
              {filteredSubjects.map((s) => <option key={s._id} value={s._id}>{s.subjectName} ({s.subjectCode})</option>)}
            </Select>
            <Select id="tt-faculty" label="Faculty" required value={form.faculty} onChange={upd('faculty')}>
              <option value="">Select Faculty</option>
              {filteredFaculty.map((f) => <option key={f._id} value={f._id}>{f.userId?.name}</option>)}
            </Select>
          </div>
          <div className="grid grid-cols-3 gap-4">
            <Select id="tt-sem" label="Semester" required value={form.semester} onChange={upd('semester')}>
              <option value="">Sem</option>
              {[1,2,3,4,5,6,7,8].map((s) => <option key={s} value={s}>{s}</option>)}
            </Select>
            <Input id="tt-start" label="Start Time" type="time" required value={form.startTime} onChange={upd('startTime')} />
            <Input id="tt-end" label="End Time" type="time" required value={form.endTime} onChange={upd('endTime')} />
          </div>
          <Input id="tt-class" label="Classroom" required value={form.classroom} onChange={upd('classroom')} placeholder="e.g. CS-101" />
          <div className="grid grid-cols-2 gap-4">
            <Input id="tt-lat" label="Classroom Latitude" type="number" step="any" value={form.latitude} onChange={upd('latitude')} />
            <Input id="tt-lng" label="Classroom Longitude" type="number" step="any" value={form.longitude} onChange={upd('longitude')} />
          </div>
          <p className="text-xs text-slate-400">Latitude/Longitude are used for GPS verification when students mark attendance.</p>
        </form>
      </Modal>

      <Modal isOpen={!!deleteId} onClose={() => setDeleteId(null)} title="Confirm Delete" size="sm"
        footer={<><button onClick={() => setDeleteId(null)} className="btn-secondary">Cancel</button><button onClick={handleDelete} className="btn-danger">Delete</button></>}>
        <p className="text-sm text-slate-600">Delete this timetable entry?</p>
      </Modal>
    </div>
  );
}
