import { useState } from 'react';
import { History, Info, Search } from 'lucide-react';

export default function VerificationHistoryTab({ verificationHistory }) {
  const [query, setQuery] = useState('');

  const filtered = verificationHistory.filter((entry) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      entry.verifier.toLowerCase().includes(q) ||
      entry.certificateId.toLowerCase().includes(q) ||
      entry.certificateTitle.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-blue-200 bg-blue-50/70 p-4 text-xs text-slate-700">
        <div className="flex items-center gap-2.5">
          <Info className="h-4 w-4 shrink-0 text-blue-600" aria-hidden="true" />
          <span>
            <strong>Demo Verification Logs:</strong> Shows illustrative employer
            and admissions lookup previews. Real audit trails will sync from PostgreSQL
            and smart contract events in upcoming phases.
          </span>
        </div>
        <span className="rounded-full bg-white px-2.5 py-0.5 font-semibold text-blue-700 ring-1 ring-blue-200">
          Demo History
        </span>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2.5">
            <History className="h-5 w-5 text-violet-600" aria-hidden="true" />
            <h2 className="text-base font-bold text-slate-950">
              Credential Lookup Audit Log
            </h2>
          </div>

          <div className="relative w-full sm:w-72">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter verifier or ID..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-3 pr-4">Verifier / Organization</th>
                <th className="py-3 pr-4">Certificate</th>
                <th className="py-3 pr-4">Channel</th>
                <th className="py-3 pr-4">Timestamp</th>
                <th className="py-3">Preview Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filtered.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50/70">
                  <td className="py-3.5 pr-4 font-semibold text-slate-900">
                    {row.verifier}
                  </td>
                  <td className="py-3.5 pr-4">
                    <p className="font-medium text-slate-800">{row.certificateTitle}</p>
                    <p className="font-mono text-[11px] text-slate-500">
                      {row.certificateId}
                    </p>
                  </td>
                  <td className="py-3.5 pr-4 text-slate-600">{row.channel}</td>
                  <td className="py-3.5 pr-4 font-mono text-[11px] text-slate-600">
                    {row.checkedAt}
                  </td>
                  <td className="py-3.5">
                    <span className="inline-block rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                      {row.outcome}
                    </span>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-xs text-slate-500">
                    No matching verification records.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
