import { useCallback, useEffect, useState } from 'react';
import { Eye, History, Search, X } from 'lucide-react';
import { fetchEmployerHistory } from '../../services/apiClient.js';
import VerificationResultBadge from '../common/VerificationResultBadge.jsx';

const STATUS_TABS = [
  { id: 'all', label: 'All' },
  { id: 'VERIFIED', label: 'Verified' },
  { id: 'PENDING_BLOCKCHAIN', label: 'Pending Blockchain' },
  { id: 'REVOKED', label: 'Revoked' },
  { id: 'INVALID_HASH', label: 'Invalid Hash' },
  { id: 'BLOCKCHAIN_ERROR', label: 'Blockchain Error' },
  { id: 'NOT_FOUND', label: 'Not Found' },
];

export default function EmployerHistoryTab({ token }) {
  const [history, setHistory] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedLog, setSelectedLog] = useState(null);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchEmployerHistory(token, {
        status: statusFilter,
        search,
      });
      setHistory(res.history || []);
    } catch (err) {
      setError(err.message || 'Failed to load verification history.');
    } finally {
      setLoading(false);
    }
  }, [token, statusFilter, search]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs lg:flex-row lg:items-center">
        <div
          role="group"
          aria-label="Filter history by status"
          className="inline-flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-slate-50 p-1"
        >
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                statusFilter === tab.id
                  ? 'bg-[#070E24] text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-72">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search candidate, ID, institution..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-10 pr-4 text-xs text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs">
        {loading ? (
          <div className="p-8 text-center text-xs text-slate-500">
            Loading verification history...
          </div>
        ) : error ? (
          <div className="p-6 text-center text-xs text-rose-700">{error}</div>
        ) : history.length === 0 ? (
          <div className="p-10 text-center">
            <History className="mx-auto h-8 w-8 text-slate-400" aria-hidden="true" />
            <p className="mt-3 text-sm font-semibold text-slate-800">
              No verification records found
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-3.5">Candidate</th>
                  <th className="px-4 py-3.5">Certificate ID</th>
                  <th className="px-4 py-3.5">Result</th>
                  <th className="px-4 py-3.5">Institution</th>
                  <th className="px-4 py-3.5">Verification Date</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {history.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 font-bold text-slate-900">
                      {row.candidateName}
                    </td>
                    <td className="px-4 py-3.5 font-mono font-semibold text-blue-700">
                      {row.certificateCode}
                    </td>
                    <td className="px-4 py-3.5">
                      <VerificationResultBadge status={row.resultStatus} />
                    </td>
                    <td className="px-4 py-3.5 text-slate-700">
                      {row.institutionName}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-[11px] text-slate-500">
                      {new Date(row.verifiedAt).toLocaleString()}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedLog(row)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>View Details</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Verification Detail Modal */}
      {selectedLog && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs"
          onClick={() => setSelectedLog(null)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
                  Verification Audit Record
                </span>
                <h2 className="mt-1 font-mono text-base font-bold text-slate-950">
                  {selectedLog.certificateCode}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLog(null)}
                className="cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <VerificationResultBadge status={selectedLog.resultStatus} />
                <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] text-slate-700">
                  Method: {selectedLog.verificationMethod}
                </span>
              </div>

              <p className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-slate-700">
                {selectedLog.notes}
              </p>

              <div className="grid gap-3 rounded-xl border border-slate-200 p-4 sm:grid-cols-2">
                <div>
                  <span className="text-slate-500">Candidate</span>
                  <p className="font-semibold text-slate-900">
                    {selectedLog.candidateName}
                  </p>
                </div>
                <div>
                  <span className="text-slate-500">Institution</span>
                  <p className="font-semibold text-slate-900">
                    {selectedLog.institutionName}
                  </p>
                </div>
                {selectedLog.details && (
                  <>
                    <div>
                      <span className="text-slate-500">Qualification</span>
                      <p className="font-semibold text-slate-900">
                        {selectedLog.details.degreeTitle}
                      </p>
                    </div>
                    <div>
                      <span className="text-slate-500">Grade</span>
                      <p className="font-semibold text-slate-900">
                        {selectedLog.details.grade}
                      </p>
                    </div>
                  </>
                )}
              </div>
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedLog(null)}
                className="cursor-pointer rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
