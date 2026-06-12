import { useEffect, useState } from 'react';
import { adminAPI } from '../../api';
import Modal from '../../components/common/Modal';
import { Input, Select } from '../../components/common/Input';
import Badge from '../../components/common/Badge';
import Pagination from '../../components/common/Pagination';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { Plus, Pencil, Trash2, Search } from 'lucide-react';
import toast from 'react-hot-toast';

const DEPARTMENTS = ['Computer Engineering', 'Information Technology', 'Mechanical Engineering', 'Civil Engineering', 'Electrical Engineering'];

const emptyForm = { name: '', email: '', password: '', enrollmentNo: '', department: '', semester: '', phone: '' };

export default function StudentsPage() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState({ open: false, mode: 'add', data: null });
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({});
  const [deptFilter, setDeptFilter] = useState('');
  const [deleteId, setDeleteId] = useState(null);

  const fetchStudents = async () => {
    setLoading(true);
    try {
      const { data } = await adminAPI.getStudents({ page, limit: 15, department: deptFilter || undefined, search: search || undefined });
      setStudents(data.data);
      setPagination(data.pagination);
    } catch {
      toast.error('Failed to load students');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchStudents(); }, [page, deptFilter]);

  const openAdd = () => { setForm(emptyForm); setModal({ open: true, mode: 'add', data: null }); };
  const openEdit = (s) => {
    setForm({
      name: s.userId?.name || '',
      email: s.userId?.email || '',
      password: '',
      enrollmentNo: s.enrollmentNo || '',
      department: s.department || '',
      semester: s.semester || '',
      phone: s.phone || '',
    });
    setModal({ open: true, mode: 'edit', data: s });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (modal.mode === 'add') {
        await adminAPI.createStudent(form);
        toast.success('Student created successfully');
      } else {
        await adminAPI.updateStudent(modal.data._id, form);
        toast.success('Student updated successfully');
      }
      setModal({ open: false });
      fetchStudents();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    try {
      await adminAPI.deleteStudent(deleteId);
      toast.success('Student deleted');
      setDeleteId(null);
      fetchStudents();
    } catch {
      toast.error('Delete failed');
    }
  };

  const f = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  return (
    <div>
      <div className="page-header flex items-start justify-between">
        <div>
          <h1 className="page-title">Student Management</h1>
          <p className="page-subtitle">Manage student enrollments and profiles</p>
        </div>
        <button id="add-student-btn" onClick={openAdd} className="btn-primary">
          <Plus className="w-4 h-4" /> Add Student
        </button>
      </div>

      {/* Filters */}
      <div className="card mb-4">
        <div className="card-body py-3">
          <div className="flex flex-wrap gap-3">
            <div className="relative flex-1 min-w-48">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                className="input pl-9"
                placeholder="Search by name, email, enrollment..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && fetchStudents()}
              />
            </div>
            <select className="input w-48" value={deptFilter} onChange={(e) => { setDeptFilter(e.target.value); setPage(1); }}>
              <option value="">All Departments</option>
              {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
            <button className="btn-secondary" onClick={() => fetchStudents()}>Search</button>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="card">
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Enrollment No.</th>
                <th>Name</th>
                <th>Email</th>
                <th>Department</th>
                <th>Semester</th>
                <th>Phone</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={8}><LoadingSpinner /></td></tr>
              ) : students.length === 0 ? (
                <tr><td colSpan={8} className="text-center py-8 text-slate-400 text-sm">No students found</td></tr>
              ) : (
                students.map((s) => (
                  <tr key={s._id}>
                    <td className="font-mono text-xs">{s.enrollmentNo}</td>
                    <td className="font-medium text-slate-800">{s.userId?.name}</td>
                    <td className="text-slate-500">{s.userId?.email}</td>
                    <td className="text-sm">{s.department}</td>
                    <td className="text-center">Sem {s.semester}</td>
                    <td className="text-slate-500">{s.phone || '—'}</td>
                    <td><Badge label={s.userId?.isActive ? 'active' : 'inactive'} /></td>
                    <td>
                      <div className="flex gap-1">
                        <button id={`edit-student-${s._id}`} onClick={() => openEdit(s)} className="btn btn-secondary btn-sm">
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button id={`delete-student-${s._id}`} onClick={() => setDeleteId(s._id)} className="btn btn-danger btn-sm">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <Pagination page={pagination.page} pages={pagination.pages} onPage={setPage} />
      </div>

      {/* Add/Edit Modal */}
      <Modal
        isOpen={modal.open}
        onClose={() => setModal({ open: false })}
        title={modal.mode === 'add' ? 'Add Student' : 'Edit Student'}
        footer={
          <>
            <button onClick={() => setModal({ open: false })} className="btn-secondary">Cancel</button>
            <button form="student-form" type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : 'Save'}
            </button>
          </>
        }
      >
        <form id="student-form" onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input id="s-name" label="Full Name" required value={form.name} onChange={f('name')} />
            <Input id="s-email" label="Email" type="email" required value={form.email} onChange={f('email')} />
          </div>
          {modal.mode === 'add' && (
            <Input id="s-pw" label="Password" type="password" required value={form.password} onChange={f('password')} placeholder="Min 6 characters" />
          )}
          <div className="grid grid-cols-2 gap-4">
            <Input id="s-enroll" label="Enrollment No." required value={form.enrollmentNo} onChange={f('enrollmentNo')} />
            <Input id="s-phone" label="Phone" value={form.phone} onChange={f('phone')} placeholder="10-digit number" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Select id="s-dept" label="Department" required value={form.department} onChange={f('department')}>
              <option value="">Select Department</option>
              {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
            </Select>
            <Select id="s-sem" label="Semester" required value={form.semester} onChange={f('semester')}>
              <option value="">Select Semester</option>
              {[1,2,3,4,5,6,7,8].map((s) => <option key={s} value={s}>Semester {s}</option>)}
            </Select>
          </div>
        </form>
      </Modal>

      {/* Delete Confirm */}
      <Modal isOpen={!!deleteId} onClose={() => setDeleteId(null)} title="Confirm Delete" size="sm"
        footer={
          <>
            <button onClick={() => setDeleteId(null)} className="btn-secondary">Cancel</button>
            <button onClick={handleDelete} className="btn-danger">Delete</button>
          </>
        }
      >
        <p className="text-sm text-slate-600">Are you sure you want to delete this student? This action cannot be undone.</p>
      </Modal>
    </div>
  );
}
