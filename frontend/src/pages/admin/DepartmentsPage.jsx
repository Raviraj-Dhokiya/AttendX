import { useEffect, useState } from 'react';
import { adminAPI } from '../../api';
import Modal from '../../components/common/Modal';
import { Input } from '../../components/common/Input';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { Plus, Pencil, Trash2, Building2 } from 'lucide-react';
import toast from 'react-hot-toast';

const empty = { name: '', code: '', description: '', hodName: '' };

export default function DepartmentsPage() {
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState({ open: false, mode: 'add', data: null });
  const [form, setForm] = useState(empty);
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState(null);

  const fetch = async () => {
    setLoading(true);
    try { const { data } = await adminAPI.getDepartments(); setDepartments(data.data); }
    catch { toast.error('Failed to load departments'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetch(); }, []);

  const openEdit = (d) => { setForm({ name: d.name, code: d.code, description: d.description || '', hodName: d.hodName || '' }); setModal({ open: true, mode: 'edit', data: d }); };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (modal.mode === 'add') { await adminAPI.createDepartment(form); toast.success('Department created'); }
      else { await adminAPI.updateDepartment(modal.data._id, form); toast.success('Department updated'); }
      setModal({ open: false });
      fetch();
    } catch (err) { toast.error(err.response?.data?.message || 'Save failed'); }
    finally { setSaving(false); }
  };

  const handleDelete = async () => {
    try { await adminAPI.deleteDepartment(deleteId); toast.success('Department deleted'); setDeleteId(null); fetch(); }
    catch { toast.error('Delete failed'); }
  };

  const f = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  return (
    <div>
      <div className="page-header flex items-start justify-between">
        <div><h1 className="page-title">Department Management</h1><p className="page-subtitle">Manage college departments</p></div>
        <button id="add-dept-btn" onClick={() => { setForm(empty); setModal({ open: true, mode: 'add' }); }} className="btn-primary">
          <Plus className="w-4 h-4" /> Add Department
        </button>
      </div>

      {loading ? <LoadingSpinner /> : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {departments.map((d) => (
            <div key={d._id} className="card px-5 py-4">
              <div className="flex items-start justify-between mb-3">
                <div className="w-10 h-10 rounded-lg bg-primary-50 flex items-center justify-center">
                  <Building2 className="w-5 h-5 text-primary-600" />
                </div>
                <div className="flex gap-1">
                  <button onClick={() => openEdit(d)} className="btn btn-secondary btn-sm"><Pencil className="w-3.5 h-3.5" /></button>
                  <button onClick={() => setDeleteId(d._id)} className="btn btn-danger btn-sm"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              </div>
              <h3 className="font-semibold text-slate-800 text-sm">{d.name}</h3>
              <p className="text-xs text-slate-500 mt-0.5">Code: <span className="font-mono font-medium">{d.code}</span></p>
              {d.hodName && <p className="text-xs text-slate-500 mt-0.5">HOD: {d.hodName}</p>}
              {d.description && <p className="text-xs text-slate-400 mt-2 line-clamp-2">{d.description}</p>}
            </div>
          ))}
          {departments.length === 0 && <div className="col-span-3 text-center text-slate-400 text-sm py-8">No departments found</div>}
        </div>
      )}

      <Modal isOpen={modal.open} onClose={() => setModal({ open: false })} title={modal.mode === 'add' ? 'Add Department' : 'Edit Department'}
        footer={<><button onClick={() => setModal({ open: false })} className="btn-secondary">Cancel</button><button form="dept-form" type="submit" disabled={saving} className="btn-primary">{saving ? 'Saving...' : 'Save'}</button></>}>
        <form id="dept-form" onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input id="d-name" label="Department Name" required value={form.name} onChange={f('name')} />
            <Input id="d-code" label="Code (e.g. CE)" required value={form.code} onChange={f('code')} />
          </div>
          <Input id="d-hod" label="Head of Department" value={form.hodName} onChange={f('hodName')} />
          <Input id="d-desc" label="Description" value={form.description} onChange={f('description')} />
        </form>
      </Modal>

      <Modal isOpen={!!deleteId} onClose={() => setDeleteId(null)} title="Confirm Delete" size="sm"
        footer={<><button onClick={() => setDeleteId(null)} className="btn-secondary">Cancel</button><button onClick={handleDelete} className="btn-danger">Delete</button></>}>
        <p className="text-sm text-slate-600">Delete this department? This cannot be undone.</p>
      </Modal>
    </div>
  );
}
