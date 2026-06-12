import { useEffect, useState } from 'react';
import { adminAPI } from '../../api';
import Modal from '../../components/common/Modal';
import { Input, Select } from '../../components/common/Input';
import Badge from '../../components/common/Badge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';

const DEPARTMENTS = ['Computer Engineering', 'Information Technology', 'Mechanical Engineering', 'Civil Engineering', 'Electrical Engineering'];
const DESIGNATIONS = ['Professor', 'Associate Professor', 'Assistant Professor', 'Lecturer', 'Senior Lecturer', 'Head of Department', 'Visiting Faculty'];

const empty = { name: '', email: '', password: '', facultyId: '', department: '', designation: '', phone: '' };

export default function FacultyPage() {
  const [faculty, setFaculty] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState({ open: false, mode: 'add', data: null });
  const [form, setForm] = useState(empty);
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState(null);

  const fetch = async () => {
    setLoading(true);
    try {
      const { data } = await adminAPI.getFaculty();
      setFaculty(data.data);
    } catch { toast.error('Failed to load faculty'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetch(); }, []);

  const openEdit = (f) => {
    setForm({ name: f.userId?.name || '', email: f.userId?.email || '', password: '', facultyId: f.facultyId || '', department: f.department || '', designation: f.designation || '', phone: f.phone || '' });
    setModal({ open: true, mode: 'edit', data: f });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (modal.mode === 'add') { await adminAPI.createFaculty(form); toast.success('Faculty added'); }
      else { await adminAPI.updateFaculty(modal.data._id, form); toast.success('Faculty updated'); }
      setModal({ open: false });
      fetch();
    } catch (err) { toast.error(err.response?.data?.message || 'Save failed'); }
    finally { setSaving(false); }
  };

  const handleDelete = async () => {
    try { await adminAPI.deleteFaculty(deleteId); toast.success('Faculty deleted'); setDeleteId(null); fetch(); }
    catch { toast.error('Delete failed'); }
  };

  const f = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  return (
    <div>
      <div className="page-header flex items-start justify-between">
        <div><h1 className="page-title">Faculty Management</h1><p className="page-subtitle">Manage faculty accounts and assignments</p></div>
        <button id="add-faculty-btn" onClick={() => { setForm(empty); setModal({ open: true, mode: 'add' }); }} className="btn-primary">
          <Plus className="w-4 h-4" /> Add Faculty
        </button>
      </div>

      <div className="card">
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Faculty ID</th><th>Name</th><th>Email</th><th>Department</th><th>Designation</th><th>Status</th><th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? <tr><td colSpan={7}><LoadingSpinner /></td></tr> :
               faculty.length === 0 ? <tr><td colSpan={7} className="text-center py-8 text-slate-400 text-sm">No faculty found</td></tr> :
               faculty.map((f) => (
                <tr key={f._id}>
                  <td className="font-mono text-xs">{f.facultyId}</td>
                  <td className="font-medium text-slate-800">{f.userId?.name}</td>
                  <td className="text-slate-500">{f.userId?.email}</td>
                  <td className="text-sm">{f.department}</td>
                  <td><Badge label={f.designation} variant="badge-blue" /></td>
                  <td><Badge label={f.userId?.isActive ? 'active' : 'inactive'} /></td>
                  <td>
                    <div className="flex gap-1">
                      <button onClick={() => openEdit(f)} className="btn btn-secondary btn-sm"><Pencil className="w-3.5 h-3.5" /></button>
                      <button onClick={() => setDeleteId(f._id)} className="btn btn-danger btn-sm"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  </td>
                </tr>
               ))
              }
            </tbody>
          </table>
        </div>
      </div>

      <Modal isOpen={modal.open} onClose={() => setModal({ open: false })} title={modal.mode === 'add' ? 'Add Faculty' : 'Edit Faculty'}
        footer={<><button onClick={() => setModal({ open: false })} className="btn-secondary">Cancel</button><button form="faculty-form" type="submit" disabled={saving} className="btn-primary">{saving ? 'Saving...' : 'Save'}</button></>}>
        <form id="faculty-form" onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input id="f-name" label="Full Name" required value={form.name} onChange={f('name')} />
            <Input id="f-email" label="Email" type="email" required value={form.email} onChange={f('email')} />
          </div>
          {modal.mode === 'add' && <Input id="f-pw" label="Password" type="password" required value={form.password} onChange={f('password')} />}
          <div className="grid grid-cols-2 gap-4">
            <Input id="f-fid" label="Faculty ID" required value={form.facultyId} onChange={f('facultyId')} />
            <Input id="f-phone" label="Phone" value={form.phone} onChange={f('phone')} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Select id="f-dept" label="Department" required value={form.department} onChange={f('department')}>
              <option value="">Select Department</option>
              {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
            </Select>
            <Select id="f-desig" label="Designation" required value={form.designation} onChange={f('designation')}>
              <option value="">Select Designation</option>
              {DESIGNATIONS.map((d) => <option key={d} value={d}>{d}</option>)}
            </Select>
          </div>
        </form>
      </Modal>

      <Modal isOpen={!!deleteId} onClose={() => setDeleteId(null)} title="Confirm Delete" size="sm"
        footer={<><button onClick={() => setDeleteId(null)} className="btn-secondary">Cancel</button><button onClick={handleDelete} className="btn-danger">Delete</button></>}>
        <p className="text-sm text-slate-600">Delete this faculty member? This cannot be undone.</p>
      </Modal>
    </div>
  );
}
