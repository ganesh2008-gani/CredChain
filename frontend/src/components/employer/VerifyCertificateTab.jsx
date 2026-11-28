import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  ExternalLink,
  FileCheck2,
  Info,
  QrCode,
  Search,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react';
import { verifyEmployerCertificate } from '../../services/apiClient.js';
import {
  getAddressExplorerUrl,
  getNetworkLabel,
  getTxExplorerUrl,
} from '../../utils/explorer.js';
import VerificationResultBadge from '../common/VerificationResultBadge.jsx';

const TEST_PRESETS = [
  { label: 'Registry Record', code: 'CRED-PIT-2026-849201', name: '' },
  { label: 'Pending', code: 'CRED-PIT-2026-508114', name: '' },
  { label: 'Revoked', code: 'CRED-PIT-2025-311009', name: '' },
  { label: 'Name Mismatch (Invalid)', code: 'CRED-PIT-2026-849201', name: 'Wrong Candidate' },
  { label: 'Not Found', code: 'CRED-UNKNOWN-2026-000', name: '' },
];

function readFileAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read selected file.'));
    reader.readAsDataURL(file);
  });
}

export default function VerifyCertificateTab({
  token,
  initialCode = '',
  onClearInitialCode,
  onVerifiedLogged,
}) {
  const [mode, setMode] = useState('id');
  const [certificateCode, setCertificateCode] = useState(initialCode);
  const [expectedCandidateName, setExpectedCandidateName] = useState('');
  const [qrPayload, setQrPayload] = useState('');
  const [uploadedFile, setUploadedFile] = useState(null);

  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const barcodeSupported =
    typeof window !== 'undefined' && 'BarcodeDetector' in window;
  const [cameraActive, setCameraActive] = useState(false);
  const [qrMessage, setQrMessage] = useState('');
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const scanTimerRef = useRef(null);

  useEffect(() => {
    if (initialCode) {
      setMode('id');
      setCertificateCode(initialCode);
      onClearInitialCode?.();
    }
  }, [initialCode, onClearInitialCode]);

  const stopCamera = () => {
    if (scanTimerRef.current) {
      window.clearInterval(scanTimerRef.current);
      scanTimerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => () => stopCamera(), []);

  const runVerification = async ({
    codeInput,
    qrInput,
    candidateNameInput,
    methodUsed,
  }) => {
    setError('');
    setVerifying(true);
    try {
      const res = await verifyEmployerCertificate(token, {
        certificateCode: codeInput,
        qrPayload: qrInput,
        expectedCandidateName: candidateNameInput,
        method: methodUsed,
        fileBase64: uploadedFile?.base64 || '',
        fileName: uploadedFile?.name || '',
      });
      setResult(res.verification);
      onVerifiedLogged?.();
    } catch (err) {
      setError(err.message || 'Verification request failed.');
    } finally {
      setVerifying(false);
    }
  };

  const handleFormSubmit = (event) => {
    event.preventDefault();
    if (mode === 'id') {
      runVerification({
        codeInput: certificateCode,
        candidateNameInput: expectedCandidateName,
        methodUsed: 'certificate_id',
      });
    } else {
      runVerification({
        qrInput: qrPayload,
        candidateNameInput: expectedCandidateName,
        methodUsed: 'qr_scan',
      });
    }
  };

  const handleCertificateFileSelect = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setError('');
    try {
      const base64 = await readFileAsBase64(file);
      setUploadedFile({ name: file.name, size: file.size, base64 });
    } catch (err) {
      setError(err.message || 'Could not read certificate file.');
    }
  };

  const handleStartCameraScan = async () => {
    setQrMessage('');
    if (!barcodeSupported || !navigator.mediaDevices?.getUserMedia) {
      setQrMessage(
        'Camera QR scanning via BarcodeDetector is not supported in this browser. Upload a QR image or paste a QR payload below.'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      setCameraActive(true);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }

      const detector = new window.BarcodeDetector({ formats: ['qr_code'] });
      scanTimerRef.current = window.setInterval(async () => {
        if (!videoRef.current || videoRef.current.readyState < 2) return;
        try {
          const codes = await detector.detect(videoRef.current);
          if (codes.length > 0 && codes[0].rawValue) {
            const rawVal = codes[0].rawValue;
            setQrPayload(rawVal);
            setQrMessage(`QR detected: ${rawVal}`);
            stopCamera();
            runVerification({
              qrInput: rawVal,
              candidateNameInput: expectedCandidateName,
              methodUsed: 'qr_scan',
            });
          }
        } catch {
          // Ignore single frame detection error
        }
      }, 500);
    } catch {
      setQrMessage(
        'Unable to access camera. Check browser permissions or upload a QR image below.'
      );
      stopCamera();
    }
  };

  const handleQrImageUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setQrMessage('');

    if (!barcodeSupported) {
      setQrMessage(
        'Image QR decoding via BarcodeDetector is unsupported in this browser. Paste the QR payload text below to verify.'
      );
      return;
    }

    try {
      const bitmap = await createImageBitmap(file);
      const detector = new window.BarcodeDetector({ formats: ['qr_code'] });
      const codes = await detector.detect(bitmap);
      if (codes.length === 0) {
        setQrMessage('No QR code detected in the uploaded image.');
        return;
      }
      const rawVal = codes[0].rawValue;
      setQrPayload(rawVal);
      setQrMessage(`Decoded QR from image: ${rawVal}`);
      runVerification({
        qrInput: rawVal,
        candidateNameInput: expectedCandidateName,
        methodUsed: 'qr_scan',
      });
    } catch {
      setQrMessage('Could not decode QR code from the selected image.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-3 rounded-2xl border border-violet-200 bg-violet-50/70 p-4 text-xs text-slate-700">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-violet-600" aria-hidden="true" />
        <div>
          <p className="font-bold text-slate-900">
            Smart Contract &amp; File Integrity Verification
          </p>
          <p className="mt-0.5 text-slate-600">
            Verifies certificate existence, issuer authorization, revocation status,
            and SHA-256 proof against <strong>CredChainRegistry</strong>. Upload the
            original issued PDF for raw file-integrity checking, or use Certificate ID /
            QR code for trusted record verification.
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-6">
          <div className="grid grid-cols-2 rounded-xl border border-slate-200 bg-slate-50 p-1">
            <button
              type="button"
              onClick={() => {
                stopCamera();
                setMode('id');
              }}
              className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
                mode === 'id'
                  ? 'bg-[#070E24] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Search className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Certificate ID</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('qr')}
              className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
                mode === 'qr'
                  ? 'bg-[#070E24] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
              <span>QR Code Scan</span>
            </button>
          </div>

          <form onSubmit={handleFormSubmit} className="mt-5 space-y-4">
            {mode === 'id' ? (
              <div>
                <label
                  htmlFor="verify-cert-code"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Certificate ID *
                </label>
                <input
                  id="verify-cert-code"
                  type="text"
                  value={certificateCode}
                  onChange={(e) => setCertificateCode(e.target.value)}
                  placeholder="e.g. CRED-PIT-2026-849201"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 font-mono text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
                />
              </div>
            ) : (
              <div className="space-y-4">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-slate-800">
                      Browser QR Scanner
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        barcodeSupported
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {barcodeSupported
                        ? 'BarcodeDetector Supported'
                        : 'Fallback Payload Mode'}
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2.5">
                    {!cameraActive ? (
                      <button
                        type="button"
                        onClick={handleStartCameraScan}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Scan with Camera</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={stopCamera}
                        className="cursor-pointer rounded-lg bg-rose-600 px-3 py-2 font-semibold text-white hover:bg-rose-700"
                      >
                        Stop Camera
                      </button>
                    )}

                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 font-semibold text-slate-700 hover:bg-slate-100">
                      <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Upload QR Image</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleQrImageUpload}
                        className="hidden"
                      />
                    </label>
                  </div>

                  {cameraActive && (
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className="mt-3 h-48 w-full rounded-xl bg-black object-cover"
                    />
                  )}

                  {qrMessage && (
                    <p className="mt-2.5 text-[11px] font-medium text-blue-700">
                      {qrMessage}
                    </p>
                  )}
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="verify-qr-payload"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      QR Payload / Verification Link
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setQrPayload('credchain://verify?cert=CRED-PIT-2026-849201')
                      }
                      className="cursor-pointer text-[11px] font-semibold text-blue-600 hover:text-violet-600"
                    >
                      Load Sample QR Payload
                    </button>
                  </div>
                  <textarea
                    id="verify-qr-payload"
                    rows={2}
                    value={qrPayload}
                    onChange={(e) => setQrPayload(e.target.value)}
                    placeholder='credchain://verify?cert=CRED-PIT-2026-849201 or {"certificateCode":"..."}'
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 font-mono text-xs text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
            )}

            {/* Optional Uploaded Original Certificate File for Backend SHA-256 Check */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-slate-800">
                  Original Certificate PDF (Optional SHA-256 Check)
                </span>
                {uploadedFile && (
                  <button
                    type="button"
                    onClick={() => setUploadedFile(null)}
                    className="inline-flex cursor-pointer items-center gap-1 text-rose-600 hover:text-rose-800"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Clear</span>
                  </button>
                )}
              </div>
              <p className="mt-1 text-[11px] text-slate-500">
                SHA-256 is computed on the backend. Scanned or re-exported PDFs may
                differ from the original issued PDF bytes.
              </p>
              <label className="mt-2.5 inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-100">
                <FileCheck2 className="h-3.5 w-3.5 text-blue-600" aria-hidden="true" />
                <span>
                  {uploadedFile
                    ? `${uploadedFile.name} (${Math.round(uploadedFile.size / 1024) || 1} KB)`
                    : 'Attach Certificate PDF'}
                </span>
                <input
                  type="file"
                  accept=".pdf,application/pdf"
                  onChange={handleCertificateFileSelect}
                  className="hidden"
                />
              </label>
            </div>

            <div>
              <label
                htmlFor="verify-candidate-name"
                className="block text-xs font-semibold text-slate-700"
              >
                Candidate Name Cross-Check (Optional)
              </label>
              <input
                id="verify-candidate-name"
                type="text"
                value={expectedCandidateName}
                onChange={(e) => setExpectedCandidateName(e.target.value)}
                placeholder="Leave blank or enter resume name to verify ownership"
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
              />
            </div>

            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={verifying}
              className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-5 py-3 text-sm font-semibold text-white shadow-md shadow-blue-600/20 transition hover:from-blue-500 hover:to-violet-500 disabled:opacity-60"
            >
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span>{verifying ? 'Verifying Credential...' : 'Verify Authenticity'}</span>
            </button>
          </form>

          <div className="mt-5 border-t border-slate-100 pt-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Quick Sample Lookups
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {TEST_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    setMode('id');
                    setCertificateCode(preset.code);
                    setExpectedCandidateName(preset.name);
                  }}
                  className="cursor-pointer rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:border-blue-300 hover:text-blue-700"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-6">
          <h2 className="border-b border-slate-100 pb-4 text-base font-bold text-slate-950">
            Verification Result
          </h2>

          {!result ? (
            <div className="flex flex-col items-center justify-center py-14 text-center">
              <ShieldCheck className="h-10 w-10 text-slate-300" aria-hidden="true" />
              <p className="mt-3 text-sm font-semibold text-slate-800">
                Submit a Certificate ID, QR code, or PDF
              </p>
              <p className="mt-1 max-w-xs text-xs text-slate-500">
                Blockchain proof status, file integrity result, and issuing
                institution metadata will appear here.
              </p>
            </div>
          ) : (
            <div className="mt-5 space-y-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <VerificationResultBadge status={result.resultStatus} />
                <span className="font-mono text-[11px] text-slate-500">
                  {new Date(result.verifiedAt).toLocaleString()}
                </span>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-1.5">
                <p className="font-semibold text-slate-900">{result.message}</p>
                <p className="text-[11px] font-medium text-violet-700">
                  Basis: {result.verificationBasis} · Mode:{' '}
                  {result.fileIntegrityChecked
                    ? 'File SHA-256 + Registry Check'
                    : 'Certificate ID / QR Record Check'}
                </p>
              </div>

              {result.certificate && (
                <div className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2">
                  <div>
                    <span className="text-slate-500">Candidate Name</span>
                    <p className="font-bold text-slate-900">
                      {result.certificate.candidateName}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500">Student ID</span>
                    <p className="font-mono font-semibold text-slate-900">
                      {result.certificate.studentCode}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500">Qualification</span>
                    <p className="font-semibold text-slate-900">
                      {result.certificate.degreeTitle}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500">Certificate Type</span>
                    <p className="font-semibold text-slate-900">
                      {result.certificate.certificateType}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500">Issuing Institution</span>
                    <p className="font-semibold text-slate-900">
                      {result.certificate.institutionName}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500">Issued Date</span>
                    <p className="font-semibold text-slate-900">
                      {result.certificate.issuedAt?.slice(0, 10)} (Grad:{' '}
                      {result.certificate.graduationDate})
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500">Grade / CGPA</span>
                    <p className="font-semibold text-slate-900">
                      {result.certificate.grade}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500">Blockchain Confirmation</span>
                    <p className="font-semibold text-slate-900">
                      {result.blockchainVerified
                        ? `Confirmed (${getNetworkLabel(result.certificate.networkId)})`
                        : 'Not Confirmed On-Chain'}
                    </p>
                  </div>
                  {result.certificate.txHash && (() => {
                    const txUrl = getTxExplorerUrl(
                      result.certificate.networkId,
                      result.certificate.txHash
                    );
                    return (
                      <div className="sm:col-span-2">
                        <span className="text-slate-500">Transaction Hash</span>
                        {txUrl ? (
                          <p className="break-all font-mono text-[11px] font-medium">
                            <a
                              href={txUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-blue-600 hover:underline"
                            >
                              <span>{result.certificate.txHash}</span>
                              <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                            </a>
                          </p>
                        ) : (
                          <p className="break-all font-mono text-[11px] font-medium text-slate-800">
                            {result.certificate.txHash}
                          </p>
                        )}
                      </div>
                    );
                  })()}
                  {result.certificate.contractAddress && (() => {
                    const contractUrl = getAddressExplorerUrl(
                      result.certificate.networkId,
                      result.certificate.contractAddress
                    );
                    return (
                      <div className="sm:col-span-2">
                        <span className="text-slate-500">Smart Contract Address</span>
                        {contractUrl ? (
                          <p className="break-all font-mono text-[11px] font-medium">
                            <a
                              href={contractUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-blue-600 hover:underline"
                            >
                              <span>{result.certificate.contractAddress}</span>
                              <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                            </a>
                          </p>
                        ) : (
                          <p className="break-all font-mono text-[11px] font-medium text-slate-800">
                            {result.certificate.contractAddress}
                          </p>
                        )}
                      </div>
                    );
                  })()}
                  {result.certificate.issuerWalletAddress && (
                    <div className="sm:col-span-2">
                      <span className="text-slate-500">Authorized Issuer Wallet</span>
                      <p className="break-all font-mono text-[11px] font-medium text-slate-800">
                        {result.certificate.issuerWalletAddress}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
