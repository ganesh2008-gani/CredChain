import { useState } from 'react';
import {
  Award,
  Check,
  Copy,
  Download,
  Eye,
  FileText,
  Search,
  ShieldAlert,
  X,
} from 'lucide-react';
import { downloadCertificateFile } from '../../utils/certificateDownload.js';

const STATUS_BADGE_MAP = {
  pending_onchain: 'border-amber-200 bg-amber-50 text-amber-800',
  awaiting_ipfs: 'border-violet-200 bg-violet-50 text-violet-800',
  unverified_preview: 'border-slate-200 bg-slate-100 text-slate-700',
};

export default function CertificatesTab({ certificates, studentProfile }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedCert, setSelectedCert] = useState(null);
  const [copiedKey, setCopiedKey] = useState('');
  const [downloadedId, setDownloadedId] = useState('');

  const filteredCertificates = certificates.filter((cert) => {
    const matchesStatus =
      statusFilter === 'all' || cert.verificationStatus === statusFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchesQuery =
      !q ||
      cert.title.toLowerCase().includes(q) ||
      cert.id.toLowerCase().includes(q) ||
      cert.institution.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  const handleDownload = (cert) => {
    downloadCertificateFile(cert, studentProfile);
    setDownloadedId(cert.id);
    window.setTimeout(() => {
      setDownloadedId((prev) => (prev === cert.id ? '' : prev));
    }, 2500);
  };

  const handleCopy = async (text, key) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(''), 2000);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  };

  return (
    <div className="space-y-6">
      {/* Notice Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/70 p-4 text-xs text-amber-900">
        <div className="flex items-center gap-2.5">
          <ShieldAlert className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
          <span>
            <strong>Demo Certificate Wallet:</strong> On-chain verification and
            IPFS retrieval are not active yet. No certificate is marked as live-verified.
          </span>
        </div>
        <span className="rounded-full bg-white px-2.5 py-0.5 font-semibold text-amber-800 ring-1 ring-amber-200">
          Blockchain Pending
        </span>
      </div>

      {/* Search & Status Filters */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by certificate title, ID, or institution..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="cert-status-filter" className="text-xs font-semibold text-slate-600">
            Status:
          </label>
          <select
            id="cert-status-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 focus:border-blue-500 focus:outline-none"
          >
            <option value="all">All ({certificates.length})</option>
            <option value="pending_onchain">Pending On-Chain</option>
            <option value="awaiting_ipfs">Awaiting IPFS</option>
            <option value="unverified_preview">Unverified Preview</option>
          </select>
        </div>
      </div>

      {/* Certificates Grid */}
      {filteredCertificates.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <FileText className="mx-auto h-8 w-8 text-slate-400" aria-hidden="true" />
          <p className="mt-3 text-sm font-semibold text-slate-800">
            No matching certificates found
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Try clearing your search filter to view all demo certificates.
          </p>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          {filteredCertificates.map((cert) => {
            const badgeStyle =
              STATUS_BADGE_MAP[cert.verificationStatus] ||
              STATUS_BADGE_MAP.unverified_preview;
            const isDownloaded = downloadedId === cert.id;

            return (
              <article
                key={cert.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition hover:border-blue-300 hover:shadow-md"
              >
                <div>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-violet-600 text-white">
                        <Award className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <div>
                        <span className="text-xs font-semibold text-blue-600">
                          {cert.category}
                        </span>
                        <h3 className="text-base font-bold text-slate-950">
                          {cert.title}
                        </h3>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${badgeStyle}`}
                    >
                      <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                      {cert.verificationLabel}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 font-mono text-[11px] font-medium text-slate-700">
                      {cert.id}
                    </span>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3.5 text-xs">
                    <div>
                      <span className="block text-slate-500">Institution</span>
                      <span className="font-semibold text-slate-900">
                        {cert.institution}
                      </span>
                    </div>
                    <div>
                      <span className="block text-slate-500">Issued &amp; Grade</span>
                      <span className="font-semibold text-slate-900">
                        {cert.issuedDate} · {cert.grade}
                      </span>
                    </div>
                  </div>

                  {/* Blockchain Transaction Info (Demo) */}
                  <div className="mt-4 rounded-xl border border-slate-200 bg-[#070E24] p-4 text-xs text-slate-200">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-blue-300">
                        Blockchain Transaction Info
                      </span>
                      <span className="rounded bg-violet-500/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-violet-200">
                        Demo Placeholder
                      </span>
                    </div>
                    <div className="mt-2.5 space-y-1.5 font-mono text-[11px]">
                      <p className="truncate text-slate-300">
                        <span className="text-slate-400">Network: </span>
                        {cert.blockchainDemo.network}
                      </p>
                      <p className="truncate text-slate-300">
                        <span className="text-slate-400">Tx Hash: </span>
                        {cert.blockchainDemo.txHash}
                      </p>
                      <p className="truncate text-slate-300">
                        <span className="text-slate-400">IPFS CID: </span>
                        {cert.blockchainDemo.ipfsCid}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4">
                  <button
                    type="button"
                    onClick={() => handleDownload(cert)}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:from-blue-500 hover:to-violet-500"
                  >
                    {isDownloaded ? (
                      <>
                        <Check className="h-4 w-4" aria-hidden="true" />
                        <span>Downloaded</span>
                      </>
                    ) : (
                      <>
                        <Download className="h-4 w-4" aria-hidden="true" />
                        <span>Download Certificate</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedCert(cert)}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:border-blue-300 hover:bg-slate-50"
                  >
                    <Eye className="h-4 w-4" aria-hidden="true" />
                    <span>Inspect Proof Details</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Certificate Proof Detail Modal */}
      {selectedCert && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="cert-detail-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs"
          onClick={() => setSelectedCert(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
                  Certificate &amp; Proof Summary (Demo)
                </span>
                <h2
                  id="cert-detail-title"
                  className="mt-1 text-lg font-bold text-slate-950"
                >
                  {selectedCert.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCert(null)}
                aria-label="Close certificate details"
                className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-5 space-y-4 text-sm">
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
                <strong>Verification Status:</strong> {selectedCert.verificationLabel}.{' '}
                {selectedCert.verificationNote}
              </div>

              <div className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs sm:grid-cols-2">
                <div>
                  <span className="text-slate-500">Recipient</span>
                  <p className="font-semibold text-slate-900">
                    {studentProfile.fullName} ({studentProfile.id})
                  </p>
                </div>
                <div>
                  <span className="text-slate-500">Certificate ID</span>
                  <p className="font-mono font-semibold text-slate-900">
                    {selectedCert.id}
                  </p>
                </div>
                <div>
                  <span className="text-slate-500">Issuer</span>
                  <p className="font-semibold text-slate-900">
                    {selectedCert.institution} ({selectedCert.issuerCode})
                  </p>
                </div>
                <div>
                  <span className="text-slate-500">Issued Date &amp; Grade</span>
                  <p className="font-semibold text-slate-900">
                    {selectedCert.issuedDate} · {selectedCert.grade}
                  </p>
                </div>
              </div>

              <div className="space-y-3 rounded-xl bg-[#070E24] p-4 text-xs text-slate-200">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white">
                    Blockchain Transaction Details (Demo Only)
                  </span>
                  <span className="rounded bg-violet-500/20 px-2 py-0.5 text-[10px] font-bold text-violet-200">
                    NOT ON-CHAIN
                  </span>
                </div>

                {[
                  { label: 'Target Network', value: selectedCert.blockchainDemo.network, key: 'net' },
                  { label: 'Demo Tx Hash', value: selectedCert.blockchainDemo.txHash, key: 'tx' },
                  { label: 'Demo Block', value: selectedCert.blockchainDemo.blockNumber, key: 'blk' },
                  { label: 'Contract Address', value: selectedCert.blockchainDemo.contractAddress, key: 'ctr' },
                  { label: 'Demo IPFS CID', value: selectedCert.blockchainDemo.ipfsCid, key: 'cid' },
                ].map((row) => (
                  <div
                    key={row.key}
                    className="flex items-center justify-between gap-3 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2"
                  >
                    <div className="min-w-0">
                      <span className="block text-[10px] uppercase text-slate-400">
                        {row.label}
                      </span>
                      <span className="block truncate font-mono text-[11px] text-slate-100">
                        {row.value}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy(row.value, row.key)}
                      className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded bg-white/10 px-2 py-1 text-[10px] font-semibold text-blue-200 hover:bg-white/20"
                    >
                      {copiedKey === row.key ? (
                        <>
                          <Check className="h-3 w-3" aria-hidden="true" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" aria-hidden="true" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-6 flex flex-wrap justify-end gap-3">
              <button
                type="button"
                onClick={() => handleDownload(selectedCert)}
                className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>Download Certificate</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedCert(null)}
                className="cursor-pointer rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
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
