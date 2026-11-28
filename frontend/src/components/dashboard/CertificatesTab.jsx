import { useState } from 'react';
import {
  Award,
  Check,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  FileText,
  Search,
  ShieldOff,
  X,
} from 'lucide-react';
import { downloadCertificateFile } from '../../utils/certificateDownload.js';
import CertificateQrCode from '../common/CertificateQrCode.jsx';

const STATUS_BADGE_MAP = {
  issued: {
    classes: 'border-blue-200 bg-blue-50 text-blue-800',
    icon: CheckCircle2,
  },
  pending: {
    classes: 'border-amber-200 bg-amber-50 text-amber-800',
    icon: Clock,
  },
  revoked: {
    classes: 'border-rose-200 bg-rose-50 text-rose-800',
    icon: ShieldOff,
  },
};

export default function CertificatesTab({
  certificates,
  studentProfile,
  onDownloadCertificate,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedCert, setSelectedCert] = useState(null);
  const [downloadedId, setDownloadedId] = useState('');

  const filteredCertificates = certificates.filter((cert) => {
    const matchesStatus =
      statusFilter === 'all' || cert.statusKey === statusFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchesQuery =
      !q ||
      cert.title.toLowerCase().includes(q) ||
      cert.id.toLowerCase().includes(q) ||
      cert.institution.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  const handleDownload = async (cert) => {
    try {
      if (onDownloadCertificate && cert.dbId) {
        await onDownloadCertificate(cert);
      } else {
        downloadCertificateFile(cert, studentProfile);
      }
      setDownloadedId(cert.id);
      window.setTimeout(() => {
        setDownloadedId((prev) => (prev === cert.id ? '' : prev));
      }, 2500);
    } catch {
      downloadCertificateFile(cert, studentProfile);
    }
  };

  return (
    <div className="space-y-6">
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
            <option value="issued">Issued</option>
            <option value="pending">Pending</option>
            <option value="revoked">Revoked</option>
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
            Try clearing your search filter to view all certificates.
          </p>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          {filteredCertificates.map((cert) => {
            const badgeCfg =
              STATUS_BADGE_MAP[cert.statusKey] || STATUS_BADGE_MAP.issued;
            const StatusIcon = badgeCfg.icon;
            const isDownloaded = downloadedId === cert.id;

            return (
              <article
                key={cert.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition hover:border-blue-300 hover:shadow-md"
              >
                <div>
                  <div className="flex items-start gap-3">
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

                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${badgeCfg.classes}`}
                    >
                      <StatusIcon className="h-3.5 w-3.5" aria-hidden="true" />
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
                    <span>View Details</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Certificate Details Modal */}
      {selectedCert && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="cert-detail-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs"
          onClick={() => setSelectedCert(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div className="flex items-start gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-violet-600 text-white">
                  <Award className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
                    {selectedCert.category}
                  </span>
                  <h2
                    id="cert-detail-title"
                    className="mt-0.5 text-lg font-bold text-slate-950"
                  >
                    {selectedCert.title}
                  </h2>
                </div>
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

            <div className="mt-5 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                {(() => {
                  const modalBadge =
                    STATUS_BADGE_MAP[selectedCert.statusKey] ||
                    STATUS_BADGE_MAP.issued;
                  const ModalIcon = modalBadge.icon;
                  return (
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${modalBadge.classes}`}
                    >
                      <ModalIcon className="h-3.5 w-3.5" aria-hidden="true" />
                      {selectedCert.verificationLabel}
                    </span>
                  );
                })()}
                <span className="rounded-full bg-slate-100 px-3 py-1 font-mono text-xs font-semibold text-slate-700">
                  {selectedCert.id}
                </span>
              </div>

              <div className="grid gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs sm:grid-cols-2">
                <div>
                  <span className="text-slate-500">Recipient</span>
                  <p className="mt-0.5 font-semibold text-slate-900">
                    {studentProfile.fullName}
                  </p>
                </div>
                <div>
                  <span className="text-slate-500">Student ID</span>
                  <p className="mt-0.5 font-mono font-semibold text-slate-900">
                    {studentProfile.id}
                  </p>
                </div>
                <div>
                  <span className="text-slate-500">Issuing Institution</span>
                  <p className="mt-0.5 font-semibold text-slate-900">
                    {selectedCert.institution}
                  </p>
                </div>
                <div>
                  <span className="text-slate-500">Department / Code</span>
                  <p className="mt-0.5 font-semibold text-slate-900">
                    {selectedCert.issuerCode}
                  </p>
                </div>
                <div>
                  <span className="text-slate-500">Issued Date</span>
                  <p className="mt-0.5 font-semibold text-slate-900">
                    {selectedCert.issuedDate}
                  </p>
                </div>
                <div>
                  <span className="text-slate-500">Grade / Distinction</span>
                  <p className="mt-0.5 font-semibold text-slate-900">
                    {selectedCert.grade}
                  </p>
                </div>
              </div>

              {selectedCert.verificationNote && (
                <p className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs leading-relaxed text-slate-600">
                  {selectedCert.verificationNote}
                </p>
              )}

              <CertificateQrCode certificateCode={selectedCert.id} />
            </div>

            <div className="mt-6 flex flex-wrap justify-end gap-3 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => handleDownload(selectedCert)}
                className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:from-blue-500 hover:to-violet-500"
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
