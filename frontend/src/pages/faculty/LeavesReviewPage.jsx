import { useEffect, useState } from 'react';
import { studentAPI } from '../../api';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import { Textarea, Select } from '../../components/common/Input';
import { Check, X, Clock } from 'lucide-react';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

export default function LeavesReviewPage() {
  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reviewModal, setReviewModal] = useState({ open: false, leave: null });
  const [remarks, setRemarks] = useState('');
  const [saving, setSaving] = useState(false);
  const [statusFilter, setStatusFilter] = useState('pending');

  const fetch = async () => {
    setLoading(true);
    try {
      const { data } = await studentAPI.getAllLeaves({ status: statusFilter || undefined });
      setLeaves(data.data);
    } catch { toast.error('Failed to load leaves'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetch(); }, [statusFilter]);

  const handleReview = async (status) => {
    setSaving(true);
    try {
      await studentAPI.reviewLeave(reviewModal.leave._id, { status, remarks });
      toast.success(`Leave ${status}`);
      setReviewModal({ open: false, leave: null });
      setRemarks('');
      fetch();
    } catch { toast.error('Failed to update leave'); }
    finally { setSaving(false); }
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Leave Requests</h1>
        <p className="page-subtitle">Review and approve/reject student leave applications</p>
      </div>

      <div className="mb-4">
        <select className="input w-40" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      <div className="card">
        <div className="table-container">
          <table className="table">
            <thead>
              <tr><th>Student</th><th>Period</th><th>Reason</th><th>Type</th><th>Status</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {loading ? <tr><td colSpan={6}><LoadingSpinner /></td></tr> :
               leaves.length === 0 ? <tr><td colSpan={6} className="text-center py-8 text-slate-400 text-sm">No leave requests found</td></tr> :
               leaves.map((l) => (
                <tr key={l._id}>
                  <td>
                    <div className="font-medium text-sm">{l.student?.userId?.name}</div>
                    <div className="text-xs text-slate-400 font-mono">{l.student?.enrollmentNo}</div>
                  </td>
                  <td className="text-sm">
                    {l.fromDate ? format(new Date(l.fromDate), 'dd MMM') : '—'} – {l.toDate ? format(new Date(l.toDate), 'dd MMM yyyy') : '—'}
                  </td>
                  <td className="max-w-xs"><p className="text-sm line-clamp-2">{l.reason}</p></td>
                  <td><Badge label={l.leaveType} variant="badge-gray" /></td>
                  <td><Badge label={l.status} /></td>
                  <td>
                    {l.status === 'pending' && (
                      <button onClick={() => { setReviewModal({ open: true, leave: l }); setRemarks(''); }} className="btn btn-secondary btn-sm">
                        Review
                      </button>
                    )}
                  </td>
                </tr>
               ))
              }
            </tbody>
          </table>
        </div>
      </div>

      <Modal isOpen={reviewModal.open} onClose={() => setReviewModal({ open: false })} title="Review Leave Request">
        {reviewModal.leave && (
          <div className="space-y-4">
            <div className="p-4 bg-slate-50 rounded-lg space-y-2 text-sm">
              <div><span className="text-slate-500">Student:</span> <span className="font-medium">{reviewModal.leave.student?.userId?.name}</span></div>
              <div><span className="text-slate-500">Period:</span> {format(new Date(reviewModal.leave.fromDate), 'dd MMM yyyy')} – {format(new Date(reviewModal.leave.toDate), 'dd MMM yyyy')}</div>
              <div><span className="text-slate-500">Reason:</span> {reviewModal.leave.reason}</div>
            </div>
            <Textarea id="leave-remarks" label="Remarks (optional)" value={remarks} onChange={(e) => setRemarks(e.target.value)} rows={3} placeholder="Add remarks for the student..." />
            <div className="flex gap-3">
              <button onClick={() => handleReview('approved')} disabled={saving} className="btn-success flex-1">
                <Check className="w-4 h-4" /> Approve
              </button>
              <button onClick={() => handleReview('rejected')} disabled={saving} className="btn-danger flex-1">
                <X className="w-4 h-4" /> Reject
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
