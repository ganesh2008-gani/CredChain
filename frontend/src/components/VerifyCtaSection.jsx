import { useState } from 'react';
import { QrCode, RefreshCw, Search, ShieldCheck } from 'lucide-react';
import { SAMPLE_CERTIFICATE } from '../data/landingContent.js';

export default function VerifyCtaSection({
  health,
  healthError,
  healthLoading,
  onRecheckHealth,
}) {
  const [certificateId, setCertificateId] = useState('');
  const [previewNotice, setPreviewNotice] = useState('');

  const handleSubmit = (event) => {
    event.preventDefault();
    const trimmed = certificateId.trim();
    if (!trimmed) {
      setPreviewNotice(
        'Enter a certificate ID or click "Use Sample ID" to preview the verification flow.'
      );
      return;
    }

    setPreviewNotice(
      `Verification preview ready for "${trimmed}". On-chain proof lookup and IPFS document validation will be enabled when smart contracts are connected.`
    );
  };

  const handleUseSample = () => {
    setCertificateId(SAMPLE_CERTIFICATE.id);
    setPreviewNotice(
      `Sample ID "${SAMPLE_CERTIFICATE.id}" loaded. On-chain proof lookup will activate once smart contracts are deployed.`
    );
  };

  return (
    <section
      id="verify"
      aria-labelledby="verify-cta-heading"
      className="bg-white py-20 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-[#060B18] p-8 text-white shadow-2xl sm:p-12 lg:p-14">
          <div className="bg-grid-navy pointer-events-none absolute inset-0 opacity-60" />
          <div className="pointer-events-none absolute -right-16 -top-16 h-72 w-72 rounded-full bg-violet-600/30 blur-[100px]" />
          <div className="pointer-events-none absolute -bottom-16 left-1/4 h-72 w-72 rounded-full bg-blue-600/25 blur-[100px]" />

          <div className="relative grid gap-10 lg:grid-cols-12 lg:items-center">
            <div className="space-y-4 lg:col-span-6">
              <span className="inline-flex items-center gap-2 rounded-full border border-blue-400/30 bg-blue-500/15 px-3.5 py-1 text-xs font-semibold text-blue-300">
                <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
                Instant Certificate Verification
              </span>

              <h2
                id="verify-cta-heading"
                className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl"
              >
                Verify a student credential in seconds
              </h2>

              <p className="max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
                Employers and admissions teams can inspect credential
                authenticity directly—no phone calls, paper seals, or manual
                registrar backlogs required.
              </p>

              {/* Live Backend API Status */}
              <div className="inline-flex flex-wrap items-center gap-3 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-xs">
                {healthLoading && (
                  <span className="text-slate-300">
                    Checking API server connection...
                  </span>
                )}
                {!healthLoading && health && (
                  <span className="flex items-center gap-2 font-medium text-emerald-300">
                    <span className="h-2 w-2 rounded-full bg-emerald-400" />
                    API Online: {health.service} ({health.environment})
                  </span>
                )}
                {!healthLoading && healthError && (
                  <span className="flex items-center gap-2 font-medium text-rose-300">
                    <span className="h-2 w-2 rounded-full bg-rose-400" />
                    API Offline: {healthError}
                  </span>
                )}
                <button
                  type="button"
                  onClick={onRecheckHealth}
                  className="inline-flex cursor-pointer items-center gap-1 font-semibold text-blue-300 transition hover:text-white"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Recheck</span>
                </button>
              </div>
            </div>

            {/* Verification Input Card */}
            <div className="rounded-2xl border border-white/15 bg-white/[0.05] p-6 backdrop-blur-md lg:col-span-6">
              <form onSubmit={handleSubmit} className="space-y-4">
                <label
                  htmlFor="certificate-id-input"
                  className="block text-sm font-semibold text-slate-100"
                >
                  Certificate Verification ID
                </label>

                <div className="flex flex-col gap-3 sm:flex-row">
                  <div className="relative flex-1">
                    <Search
                      className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                      aria-hidden="true"
                    />
                    <input
                      id="certificate-id-input"
                      type="text"
                      value={certificateId}
                      onChange={(e) => setCertificateId(e.target.value)}
                      placeholder="e.g. CRED-DEMO-2026-8492"
                      className="w-full rounded-xl border border-white/15 bg-[#0A1128] py-3 pl-10 pr-4 font-mono text-sm text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                    />
                  </div>
                  <button
                    type="submit"
                    className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-600/25 transition hover:from-blue-500 hover:to-violet-500"
                  >
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                    <span>Verify</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                  <span>Phase 1 UI Preview — no mock blockchain pass/fail</span>
                  <button
                    type="button"
                    onClick={handleUseSample}
                    className="cursor-pointer font-semibold text-blue-300 underline decoration-blue-400/50 underline-offset-4 hover:text-white"
                  >
                    Use Sample ID
                  </button>
                </div>

                {previewNotice && (
                  <div
                    role="status"
                    className="rounded-xl border border-blue-400/30 bg-blue-500/10 p-3.5 text-xs leading-relaxed text-blue-100"
                  >
                    {previewNotice}
                  </div>
                )}
              </form>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
