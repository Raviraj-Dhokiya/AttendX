import { useEffect, useState } from 'react';
import { studentAPI } from '../../api';
import Badge from '../../components/common/Badge';
import { Textarea, Select, Input } from '../../components/common/Input';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { Plus, FileText } from 'lucide-react';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

const emptyForm = { fromDate: '', toDate: '', reason: '', leaveType: 'personal' };

export default function LeaveApplicationPage() {
  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const fetchLeaves = async () => {
    setLoading(true);
    try { const { data } = await studentAPI.getMyLeaves(); setLeaves(data.data); }
    catch { toast.error('Failed to load leaves'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchLeaves(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (new Date(form.toDate) < new Date(form.fromDate)) { toast.error('End date must be after start date'); return; }
    setSaving(true);
    try {
      await studentAPI.applyLeave(form);
      toast.success('Leave application submitted!');
      setForm(emptyForm);
      setShowForm(false);
      fetchLeaves();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to submit leave'); }
    finally { setSaving(false); }
  };

  const f = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  return (
    <div>
      <div className="page-header flex items-start justify-between">
        <div>
          <h1 className="page-title">Leave Application</h1>
          <p className="page-subtitle">Apply for leave and track your applications</p>
        </div>
        <button id="apply-leave-btn" onClick={() => setShowForm(!showForm)} className="btn-primary">
          <Plus className="w-4 h-4" /> Apply Leave
        </button>
      </div>

      {showForm && (
        <div className="card mb-6">
          <div className="card-header"><h2 className="text-sm font-semibold text-slate-700">New Leave Application</h2></div>
          <form onSubmit={handleSubmit} className="card-body space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <Input id="leave-from" label="From Date" type="date" required value={form.fromDate} onChange={f('fromDate')} />
              <Input id="leave-to" label="To Date" type="date" required value={form.toDate} onChange={f('toDate')} />
            </div>
            <Select id="leave-type" label="Leave Type" value={form.leaveType} onChange={f('leaveType')}>
              <option value="personal">Personal</option>
              <option value="medical">Medical</option>
              <option value="family">Family</option>
              <option value="other">Other</option>
            </Select>
            <Textarea id="leave-reason" label="Reason" required value={form.reason} onChange={f('reason')} rows={3} placeholder="Briefly explain the reason for your leave..." />
            <div className="flex gap-3">
              <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">Cancel</button>
              <button id="submit-leave-btn" type="submit" disabled={saving} className="btn-primary">
                {saving ? 'Submitting...' : 'Submit Application'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Applications list */}
      <div className="card">
        <div className="card-header"><h2 className="text-sm font-semibold text-slate-700">My Applications</h2></div>
        <div className="divide-y divide-slate-100">
          {loading ? <div className="p-6"><LoadingSpinner /></div> :
           leaves.length === 0 ? (
            <div className="py-12 text-center">
              <FileText className="w-10 h-10 text-slate-200 mx-auto mb-3" />
              <p className="text-sm text-slate-400">No leave applications yet</p>
            </div>
           ) : (
            leaves.map((l) => (
              <div key={l._id} className="px-6 py-4 flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <Badge label={l.status} />
                    <span className="text-xs text-slate-400 font-mono">{l.leaveType}</span>
                  </div>
                  <p className="text-sm font-medium text-slate-800">
                    {l.fromDate ? format(new Date(l.fromDate), 'dd MMM yyyy') : '—'} – {l.toDate ? format(new Date(l.toDate), 'dd MMM yyyy') : '—'}
                  </p>
                  <p className="text-sm text-slate-500 mt-1">{l.reason}</p>
                  {l.remarks && (
                    <p className="text-xs text-slate-400 mt-1">
                      <span className="font-medium">Remarks:</span> {l.remarks}
                    </p>
                  )}
                </div>
                <p className="text-xs text-slate-400 flex-shrink-0">
                  {format(new Date(l.createdAt), 'dd MMM')}
                </p>
              </div>
            ))
           )
          }
        </div>
      </div>
    </div>
  );
}
