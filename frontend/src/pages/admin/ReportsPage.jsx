import { useState } from 'react';
import { reportsAPI } from '../../api';
import { FileText, FileSpreadsheet, Download } from 'lucide-react';
import toast from 'react-hot-toast';

const downloadBlob = (blob, filename) => {
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  window.URL.revokeObjectURL(url);
};

export default function ReportsPage() {
  const [filters, setFilters] = useState({ startDate: '', endDate: '' });
  const [loading, setLoading] = useState({ csv: false, excel: false, pdf: false });

  const download = async (type) => {
    setLoading((l) => ({ ...l, [type]: true }));
    try {
      let res;
      const params = {};
      if (filters.startDate) params.startDate = filters.startDate;
      if (filters.endDate) params.endDate = filters.endDate;

      if (type === 'csv') res = await reportsAPI.downloadCSV(params);
      else if (type === 'excel') res = await reportsAPI.downloadExcel(params);
      else res = await reportsAPI.downloadPDF(params);

      const ext = { csv: 'csv', excel: 'xlsx', pdf: 'pdf' }[type];
      downloadBlob(res.data, `attendance_report.${ext}`);
      toast.success(`${type.toUpperCase()} downloaded successfully`);
    } catch {
      toast.error(`Failed to download ${type.toUpperCase()}`);
    } finally {
      setLoading((l) => ({ ...l, [type]: false }));
    }
  };

  const reports = [
    {
      type: 'csv',
      title: 'CSV Report',
      description: 'Download all attendance records in CSV format. Best for Excel analysis.',
      icon: FileText,
      color: 'bg-success-50 text-success-600',
      btnClass: 'btn-success',
    },
    {
      type: 'excel',
      title: 'Excel Report',
      description: 'Styled Excel workbook with formatted tables and highlighted headers.',
      icon: FileSpreadsheet,
      color: 'bg-primary-50 text-primary-600',
      btnClass: 'btn-primary',
    },
    {
      type: 'pdf',
      title: 'PDF Report',
      description: 'Printable PDF report with the AttendX header and attendance table.',
      icon: FileText,
      color: 'bg-warning-50 text-warning-700',
      btnClass: 'btn-secondary',
    },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Reports</h1>
        <p className="page-subtitle">Download attendance reports in multiple formats</p>
      </div>

      {/* Date Filters */}
      <div className="card mb-6">
        <div className="card-header"><h2 className="text-sm font-semibold text-slate-700">Filter by Date Range</h2></div>
        <div className="card-body">
          <div className="flex flex-wrap gap-4 items-end">
            <div className="form-group">
              <label className="label">From Date</label>
              <input type="date" className="input w-44" value={filters.startDate} onChange={(e) => setFilters({ ...filters, startDate: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="label">To Date</label>
              <input type="date" className="input w-44" value={filters.endDate} onChange={(e) => setFilters({ ...filters, endDate: e.target.value })} />
            </div>
            <button className="btn-secondary" onClick={() => setFilters({ startDate: '', endDate: '' })}>Clear</button>
          </div>
          {!filters.startDate && !filters.endDate && <p className="text-xs text-slate-400 mt-3">No date filter applied – all records will be included.</p>}
        </div>
      </div>

      {/* Report cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {reports.map((r) => (
          <div key={r.type} className="card p-6">
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 ${r.color}`}>
              <r.icon className="w-6 h-6" />
            </div>
            <h3 className="font-semibold text-slate-800 mb-1">{r.title}</h3>
            <p className="text-sm text-slate-500 mb-4 leading-relaxed">{r.description}</p>
            <button
              id={`download-${r.type}`}
              onClick={() => download(r.type)}
              disabled={loading[r.type]}
              className={`${r.btnClass} btn w-full`}
            >
              <Download className="w-4 h-4" />
              {loading[r.type] ? 'Generating...' : `Download ${r.type.toUpperCase()}`}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
