import { useCallback, useEffect, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Download,
  ExternalLink,
  Eye,
  RefreshCw,
  Search,
  ShieldOff,
  X,
} from 'lucide-react';
import {
  anchorInstitutionCertificate,
  approvePendingCertificate,
  downloadInstitutionCertificatePdf,
  fetchInstitutionCertificateDetails,
  fetchInstitutionCertificates,
  revokeInstitutionCertificate,
} from '../../services/apiClient.js';
import {
  getAddressExplorerUrl,
  getNetworkLabel,
  getTxExplorerUrl,
} from '../../utils/explorer.js';
import {
  BlockchainStatusBadge,
  DatabaseStatusBadge,
} from '../common/CertificateStatusBadge.jsx';
import CertificateQrCode from '../common/CertificateQrCode.jsx';
import ConfirmModal from '../common/ConfirmModal.jsx';

const STATUS_TABS = [
  { id: 'all', label: 'All Certificates' },
  { id: 'issued', label: 'Issued' },
  { id: 'pending', label: 'Pending' },
  { id: 'revoked', label: 'Revoked' },
];

export default function InstitutionCertificatesTab({
  token,
  onNotify,
  onDataChanged,
}) {
  const [certificates, setCertificates] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Certificate detail modal
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [selectedCert, setSelectedCert] = useState(null);

  // Revoke confirm modal
  const [revokeTarget, setRevokeTarget] = useState(null);
  const [revoking, setRevoking] = useState(false);

  const loadCertificates = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchInstitutionCertificates(token, {
        status: statusFilter,
        search,
      });
      setCertificates(res.certificates || []);
    } catch (err) {
      setError(err.message || 'Failed to load certificates.');
    } finally {
      setLoading(false);
    }
  }, [token, statusFilter, search]);

  useEffect(() => {
    loadCertificates();
  }, [loadCertificates]);

  const handleViewDetails = async (certId) => {
    setDetailOpen(true);
    setDetailLoading(true);
    setSelectedCert(null);
    try {
      const res = await fetchInstitutionCertificateDetails(token, certId);
      setSelectedCert(res.certificate);
    } catch (err) {
      onNotify({ type: 'error', message: err.message || 'Failed to load certificate details.' });
      setDetailOpen(false);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleApprovePending = async (cert) => {
    try {
      const res = await approvePendingCertificate(token, cert.id);
      const anchored = res.certificate?.blockchainStatus === 'anchored';
      onNotify({
        type: anchored ? 'success' : 'info',
        message: anchored
          ? `Certificate ${cert.certificateCode} issued and anchored on-chain.`
          : `Certificate ${cert.certificateCode} issued in database (${res.certificate?.blockchainError || 'blockchain registration pending'}).`,
      });
      await loadCertificates();
      onDataChanged?.();
    } catch (err) {
      onNotify({ type: 'error', message: err.message || 'Unable to finalize certificate.' });
    }
  };

  const handleAnchorRetry = async (cert) => {
    try {
      const res = await anchorInstitutionCertificate(token, cert.id);
      const updated = res.certificate;
      if (updated?.blockchainStatus === 'anchored') {
        onNotify({
          type: 'success',
          message: `Certificate ${cert.certificateCode} anchored on-chain (${updated.blockchainTxHash?.slice(0, 12)}...).`,
        });
      } else {
        onNotify({
          type: 'error',
          message: updated?.blockchainError || 'Blockchain registration failed.',
        });
      }
      if (selectedCert?.id === cert.id) {
        setSelectedCert(updated);
      }
      await loadCertificates();
      onDataChanged?.();
    } catch (err) {
      onNotify({ type: 'error', message: err.message || 'Unable to anchor certificate.' });
    }
  };

  const handleDownloadPdf = async (cert) => {
    try {
      const blob = await downloadInstitutionCertificatePdf(token, cert.id);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${cert.certificateCode}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (err) {
      onNotify({ type: 'error', message: err.message || 'Unable to download PDF.' });
    }
  };

  const handleConfirmRevoke = async (reason) => {
    if (!revokeTarget) return;
    setRevoking(true);
    try {
      await revokeInstitutionCertificate(token, revokeTarget.id, reason);
      onNotify({
        type: 'info',
        message: `Certificate ${revokeTarget.certificateCode} has been revoked.`,
      });
      setRevokeTarget(null);
      if (selectedCert?.id === revokeTarget.id) {
        setDetailOpen(false);
      }
      await loadCertificates();
      onDataChanged?.();
    } catch (err) {
      onNotify({ type: 'error', message: err.message || 'Unable to revoke certificate.' });
    } finally {
      setRevoking(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Filters & Search */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs lg:flex-row lg:items-center">
        <div
          role="group"
          aria-label="Filter certificates by status"
          className="inline-flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-slate-50 p-1"
        >
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`cursor-pointer rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                  active
                    ? 'bg-[#070E24] text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:w-80">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search certificate ID, student, or degree..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {/* Table */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs">
        {loading ? (
          <div className="p-8 text-center text-xs text-slate-500">
            Loading certificates...
          </div>
        ) : error ? (
          <div className="p-6 text-center text-xs text-rose-700">{error}</div>
        ) : certificates.length === 0 ? (
          <div className="p-10 text-center">
            <Award className="mx-auto h-8 w-8 text-slate-400" aria-hidden="true" />
            <p className="mt-3 text-sm font-semibold text-slate-800">
              No certificates found
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Try changing the status filter or search query.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[840px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-3.5">Certificate ID</th>
                  <th className="px-4 py-3.5">Student</th>
                  <th className="px-4 py-3.5">Credential &amp; Grade</th>
                  <th className="px-4 py-3.5">Database Status</th>
                  <th className="px-4 py-3.5">Blockchain Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {certificates.map((cert) => (
                  <tr key={cert.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 font-mono font-semibold text-blue-700">
                      {cert.certificateCode}
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-bold text-slate-900">{cert.studentName}</p>
                      <p className="font-mono text-[11px] text-slate-500">
                        {cert.studentCode}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-slate-800">{cert.degreeTitle}</p>
                      <p className="text-[11px] text-slate-500">
                        {cert.certificateType} · {cert.grade}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <DatabaseStatusBadge status={cert.status} />
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="space-y-1">
                        <BlockchainStatusBadge blockchainStatus={cert.blockchainStatus} />
                        {cert.blockchainTxHash && (() => {
                          const txUrl = getTxExplorerUrl(cert.blockchainNetworkId, cert.blockchainTxHash);
                          const shortTx = `Tx: ${cert.blockchainTxHash.slice(0, 10)}...${cert.blockchainTxHash.slice(-6)}`;
                          return txUrl ? (
                            <a
                              href={txUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              title={`View transaction ${cert.blockchainTxHash} on Etherscan`}
                              className="inline-flex items-center gap-1 font-mono text-[10px] text-blue-600 hover:underline"
                            >
                              <span>{shortTx}</span>
                              <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
                            </a>
                          ) : (
                            <p
                              title={cert.blockchainTxHash}
                              className="font-mono text-[10px] text-slate-500"
                            >
                              {shortTx}
                            </p>
                          );
                        })()}
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => handleViewDetails(cert.id)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Details</span>
                        </button>

                        {cert.status === 'issued' &&
                          cert.blockchainStatus !== 'anchored' && (
                            <button
                              type="button"
                              onClick={() => handleAnchorRetry(cert)}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-violet-200 bg-violet-50 px-2.5 py-1.5 text-[11px] font-semibold text-violet-700 hover:bg-violet-100"
                            >
                              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Anchor</span>
                            </button>
                          )}

                        {cert.status === 'pending' && (
                          <button
                            type="button"
                            onClick={() => handleApprovePending(cert)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-blue-600 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-blue-700"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Issue</span>
                          </button>
                        )}

                        {cert.status !== 'revoked' && (
                          <button
                            type="button"
                            onClick={() => setRevokeTarget(cert)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[11px] font-semibold text-rose-700 hover:bg-rose-100"
                          >
                            <ShieldOff className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Revoke</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Certificate Details Modal */}
      {detailOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs"
          onClick={() => setDetailOpen(false)}
        >
          <div
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
                  Certificate Record Details
                </span>
                <h2 className="mt-1 text-lg font-bold text-slate-950">
                  {selectedCert?.degreeTitle || 'Loading details...'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setDetailOpen(false)}
                className="cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {detailLoading ? (
              <p className="py-10 text-center text-xs text-slate-500">
                Loading certificate record...
              </p>
            ) : (
              selectedCert && (
                <div className="mt-5 space-y-5 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <DatabaseStatusBadge status={selectedCert.status} />
                    <BlockchainStatusBadge
                      blockchainStatus={selectedCert.blockchainStatus}
                    />
                    <span className="rounded-full bg-slate-100 px-3 py-0.5 font-mono font-semibold text-slate-800">
                      {selectedCert.certificateCode}
                    </span>
                  </div>

                  {selectedCert.status === 'revoked' && (
                    <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-rose-900">
                      <p className="font-bold">Certificate Revoked</p>
                      <p className="mt-0.5">
                        Reason: {selectedCert.revokedReason || 'No reason provided.'}
                      </p>
                    </div>
                  )}

                  <div className="grid gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2">
                    <div>
                      <span className="text-slate-500">Student Name</span>
                      <p className="font-bold text-slate-900">
                        {selectedCert.studentName}
                      </p>
                    </div>
                    <div>
                      <span className="text-slate-500">Student ID</span>
                      <p className="font-mono font-semibold text-slate-900">
                        {selectedCert.studentCode}
                      </p>
                    </div>
                    <div>
                      <span className="text-slate-500">Certificate Type</span>
                      <p className="font-semibold text-slate-900">
                        {selectedCert.certificateType}
                      </p>
                    </div>
                    <div>
                      <span className="text-slate-500">Department</span>
                      <p className="font-semibold text-slate-900">
                        {selectedCert.department}
                      </p>
                    </div>
                    <div>
                      <span className="text-slate-500">Institution</span>
                      <p className="font-semibold text-slate-900">
                        {selectedCert.institutionName}
                      </p>
                    </div>
                    <div>
                      <span className="text-slate-500">Graduation Date &amp; Grade</span>
                      <p className="font-semibold text-slate-900">
                        {selectedCert.graduationDate} · {selectedCert.grade}
                      </p>
                    </div>
                  </div>

                  <div className="rounded-xl bg-[#070E24] p-4 text-slate-200 space-y-2">
                    <p className="font-bold text-blue-300">
                      Blockchain Registration Record
                    </p>
                    {selectedCert.blockchainStatus === 'anchored' ||
                    selectedCert.blockchainStatus === 'revoked_onchain' ? (
                      <div className="space-y-1 font-mono text-[11px] text-slate-300">
                        <p className="break-all">
                          <span className="text-slate-400">Tx Hash: </span>
                          {getTxExplorerUrl(selectedCert.blockchainNetworkId, selectedCert.blockchainTxHash) ? (
                            <a
                              href={getTxExplorerUrl(selectedCert.blockchainNetworkId, selectedCert.blockchainTxHash)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-blue-400 hover:underline"
                            >
                              <span>{selectedCert.blockchainTxHash}</span>
                              <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                            </a>
                          ) : (
                            selectedCert.blockchainTxHash || 'Recorded on-chain'
                          )}
                        </p>
                        {selectedCert.blockchainRevocationTxHash && (
                          <p className="break-all">
                            <span className="text-slate-400">Revoke Tx: </span>
                            {getTxExplorerUrl(selectedCert.blockchainNetworkId, selectedCert.blockchainRevocationTxHash) ? (
                              <a
                                href={getTxExplorerUrl(selectedCert.blockchainNetworkId, selectedCert.blockchainRevocationTxHash)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-blue-400 hover:underline"
                              >
                                <span>{selectedCert.blockchainRevocationTxHash}</span>
                                <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                              </a>
                            ) : (
                              selectedCert.blockchainRevocationTxHash
                            )}
                          </p>
                        )}
                        <p className="break-all">
                          <span className="text-slate-400">SHA-256 Hash: </span>
                          {selectedCert.documentHash}
                        </p>
                        <p className="break-all">
                          <span className="text-slate-400">Network / Block / Contract: </span>
                          {getNetworkLabel(selectedCert.blockchainNetworkId)}
                          {selectedCert.blockchainBlockNumber != null
                            ? ` · Block #${selectedCert.blockchainBlockNumber}`
                            : ''}{' '}
                          ·{' '}
                          {getAddressExplorerUrl(selectedCert.blockchainNetworkId, selectedCert.contractAddress) ? (
                            <a
                              href={getAddressExplorerUrl(selectedCert.blockchainNetworkId, selectedCert.contractAddress)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-blue-400 hover:underline"
                            >
                              <span>{selectedCert.contractAddress}</span>
                              <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                            </a>
                          ) : (
                            selectedCert.contractAddress || 'N/A'
                          )}
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-1 text-slate-300">
                        <p>
                          Status: <strong className="text-white">{selectedCert.blockchainStatus}</strong>.{' '}
                          {selectedCert.blockchainError ||
                            'Not yet confirmed on the smart contract.'}
                        </p>
                        {selectedCert.documentHash && (
                          <p className="break-all font-mono text-[11px] text-slate-400">
                            SHA-256: {selectedCert.documentHash}
                          </p>
                        )}
                      </div>
                    )}
                  </div>

                  <CertificateQrCode certificateCode={selectedCert.certificateCode} />

                  <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
                    <button
                      type="button"
                      onClick={() => handleDownloadPdf(selectedCert)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2 font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      <Download className="h-4 w-4" aria-hidden="true" />
                      <span>Download PDF</span>
                    </button>
                    {selectedCert.status !== 'revoked' && (
                      <button
                        type="button"
                        onClick={() => setRevokeTarget(selectedCert)}
                        className="cursor-pointer rounded-xl bg-rose-600 px-4 py-2 font-semibold text-white hover:bg-rose-700"
                      >
                        Revoke Certificate
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setDetailOpen(false)}
                      className="cursor-pointer rounded-xl border border-slate-200 px-4 py-2 font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      Close
                    </button>
                  </div>
                </div>
              )
            )}
          </div>
        </div>
      )}

      {/* Revoke Confirmation Modal */}
      <ConfirmModal
        open={Boolean(revokeTarget)}
        title="Revoke Certificate?"
        message={
          revokeTarget
            ? `You are about to revoke certificate ${revokeTarget.certificateCode} belonging to ${revokeTarget.studentName}. This marks the credential as invalid in the institution database.`
            : ''
        }
        confirmLabel="Confirm Revocation"
        requireReason
        reasonPlaceholder="e.g. Administrative correction, academic withdrawal, or superseded record"
        loading={revoking}
        onConfirm={handleConfirmRevoke}
        onCancel={() => setRevokeTarget(null)}
      />
    </div>
  );
}
