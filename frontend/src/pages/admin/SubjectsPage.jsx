import { useEffect, useState } from 'react';
import { adminAPI } from '../../api';
import Modal from '../../components/common/Modal';
import { Input, Select } from '../../components/common/Input';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';

const DEPARTMENTS = ['Computer Engineering', 'Information Technology', 'Mechanical Engineering', 'Civil Engineering', 'Electrical Engineering'];
const empty = { subjectName: '', subjectCode: '', department: '', faculty: '', semester: '', credits: 4 };

export default function SubjectsPage() {
  const [subjects, setSubjects] = useState([]);
  const [faculty, setFaculty] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState({ open: false, mode: 'add', data: null });
  const [form, setForm] = useState(empty);
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [deptFilter, setDeptFilter] = useState('');

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [sRes, fRes] = await Promise.all([adminAPI.getSubjects({ department: deptFilter || undefined }), adminAPI.getFaculty()]);
      setSubjects(sRes.data.data);
      setFaculty(fRes.data.data);
    } catch { toast.error('Failed to load data'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchAll(); }, [deptFilter]);

  const openEdit = (s) => {
    setForm({ subjectName: s.subjectName, subjectCode: s.subjectCode, department: s.department, faculty: s.faculty?._id || '', semester: s.semester, credits: s.credits });
    setModal({ open: true, mode: 'edit', data: s });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (modal.mode === 'add') { await adminAPI.createSubject(form); toast.success('Subject created'); }
      else { await adminAPI.updateSubject(modal.data._id, form); toast.success('Subject updated'); }
      setModal({ open: false });
      fetchAll();
    } catch (err) { toast.error(err.response?.data?.message || 'Save failed'); }
    finally { setSaving(false); }
  };

  const handleDelete = async () => {
    try { await adminAPI.deleteSubject(deleteId); toast.success('Subject deleted'); setDeleteId(null); fetchAll(); }
    catch { toast.error('Delete failed'); }
  };

  const f = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const filteredFaculty = form.department ? faculty.filter((f) => f.department === form.department) : faculty;

  return (
    <div>
      <div className="page-header flex items-start justify-between">
        <div><h1 className="page-title">Subject Management</h1><p className="page-subtitle">Manage subjects and faculty assignments</p></div>
        <button id="add-subject-btn" onClick={() => { setForm(empty); setModal({ open: true, mode: 'add' }); }} className="btn-primary">
          <Plus className="w-4 h-4" /> Add Subject
        </button>
      </div>

      <div className="mb-4">
        <select className="input w-60" value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)}>
          <option value="">All Departments</option>
          {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
        </select>
      </div>

      <div className="card">
        <div className="table-container">
          <table className="table">
            <thead>
              <tr><th>Code</th><th>Subject Name</th><th>Department</th><th>Faculty</th><th>Semester</th><th>Credits</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {loading ? <tr><td colSpan={7}><LoadingSpinner /></td></tr> :
               subjects.length === 0 ? <tr><td colSpan={7} className="text-center py-8 text-slate-400 text-sm">No subjects found</td></tr> :
               subjects.map((s) => (
                <tr key={s._id}>
                  <td className="font-mono text-xs">{s.subjectCode}</td>
                  <td className="font-medium text-slate-800">{s.subjectName}</td>
                  <td className="text-sm text-slate-600">{s.department}</td>
                  <td className="text-sm">{s.faculty?.userId?.name || '—'}</td>
                  <td className="text-center">Sem {s.semester}</td>
                  <td className="text-center">{s.credits}</td>
                  <td>
                    <div className="flex gap-1">
                      <button onClick={() => openEdit(s)} className="btn btn-secondary btn-sm"><Pencil className="w-3.5 h-3.5" /></button>
                      <button onClick={() => setDeleteId(s._id)} className="btn btn-danger btn-sm"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  </td>
                </tr>
               ))
              }
            </tbody>
          </table>
        </div>
      </div>

      <Modal isOpen={modal.open} onClose={() => setModal({ open: false })} title={modal.mode === 'add' ? 'Add Subject' : 'Edit Subject'}
        footer={<><button onClick={() => setModal({ open: false })} className="btn-secondary">Cancel</button><button form="subj-form" type="submit" disabled={saving} className="btn-primary">{saving ? 'Saving...' : 'Save'}</button></>}>
        <form id="subj-form" onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input id="sub-name" label="Subject Name" required value={form.subjectName} onChange={f('subjectName')} />
            <Input id="sub-code" label="Subject Code" required value={form.subjectCode} onChange={f('subjectCode')} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Select id="sub-dept" label="Department" required value={form.department} onChange={f('department')}>
              <option value="">Select Department</option>
              {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
            </Select>
            <Select id="sub-sem" label="Semester" required value={form.semester} onChange={f('semester')}>
              <option value="">Select Semester</option>
              {[1,2,3,4,5,6,7,8].map((s) => <option key={s} value={s}>Semester {s}</option>)}
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Select id="sub-faculty" label="Assign Faculty" required value={form.faculty} onChange={f('faculty')}>
              <option value="">Select Faculty</option>
              {filteredFaculty.map((f) => <option key={f._id} value={f._id}>{f.userId?.name} ({f.facultyId})</option>)}
            </Select>
            <Input id="sub-credits" label="Credits" type="number" min={1} max={6} value={form.credits} onChange={f('credits')} />
          </div>
        </form>
      </Modal>

      <Modal isOpen={!!deleteId} onClose={() => setDeleteId(null)} title="Confirm Delete" size="sm"
        footer={<><button onClick={() => setDeleteId(null)} className="btn-secondary">Cancel</button><button onClick={handleDelete} className="btn-danger">Delete</button></>}>
        <p className="text-sm text-slate-600">Delete this subject? This cannot be undone.</p>
      </Modal>
    </div>
  );
}
