import { useCallback, useEffect, useState } from 'react';
import {
  Award,
  Eye,
  Lock,
  Search,
  Send,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import {
  fetchEmployerCandidateProfile,
  requestEmployerCandidateConsent,
  searchEmployerCandidates,
} from '../../services/apiClient.js';
import { DatabaseStatusBadge } from '../common/CertificateStatusBadge.jsx';

export default function CandidateSearchTab({
  token,
  onNotify,
  onVerifyCertificateCode,
}) {
  const [search, setSearch] = useState('');
  const [candidates, setCandidates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [profileOpen, setProfileOpen] = useState(false);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileData, setProfileData] = useState(null);
  const [consentBlocked, setConsentBlocked] = useState(null);

  const loadCandidates = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await searchEmployerCandidates(token, search);
      setCandidates(res.candidates || []);
    } catch (err) {
      setError(err.message || 'Failed to search candidates.');
    } finally {
      setLoading(false);
    }
  }, [token, search]);

  useEffect(() => {
    loadCandidates();
  }, [loadCandidates]);

  const handleOpenProfile = async (candidate) => {
    setProfileOpen(true);
    setProfileLoading(true);
    setProfileData(null);
    setConsentBlocked(null);

    try {
      const res = await fetchEmployerCandidateProfile(token, candidate.id);
      setProfileData(res.candidate);
    } catch (err) {
      if (err.status === 403) {
        setConsentBlocked(candidate);
      } else {
        onNotify({ type: 'error', message: err.message || 'Unable to load candidate profile.' });
        setProfileOpen(false);
      }
    } finally {
      setProfileLoading(false);
    }
  };

  const handleRequestConsent = async (candidateId) => {
    try {
      const res = await requestEmployerCandidateConsent(token, candidateId);
      onNotify({ type: 'info', message: res.message });
      await loadCandidates();
      if (consentBlocked?.id === candidateId) {
        setConsentBlocked((prev) =>
          prev ? { ...prev, consentStatus: res.consentStatus } : null
        );
      }
    } catch (err) {
      onNotify({ type: 'error', message: err.message || 'Unable to send consent request.' });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by candidate name, Student ID (e.g. STU-2026-0419), or Certificate ID..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none"
          />
        </div>
        <span className="text-xs font-medium text-slate-500">
          {candidates.length} candidate{candidates.length === 1 ? '' : 's'} matched
        </span>
      </div>

      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500">
          Searching candidate directory...
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center text-xs text-rose-800">
          {error}
        </div>
      ) : candidates.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <User className="mx-auto h-8 w-8 text-slate-400" aria-hidden="true" />
          <p className="mt-3 text-sm font-semibold text-slate-800">
            No candidates found
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Try searching by full name, Student ID, or Certificate ID.
          </p>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          {candidates.map((cand) => (
            <article
              key={cand.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition hover:border-blue-300 hover:shadow-md"
            >
              <div>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-slate-950">
                      {cand.fullName}
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-500">
                      <span className="font-mono font-semibold text-blue-700">
                        {cand.studentCode}
                      </span>{' '}
                      · {cand.institutionName}
                    </p>
                  </div>

                  {cand.consentGranted ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                      <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                      Consent Granted
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                      <Lock className="h-3 w-3" aria-hidden="true" />
                      {cand.consentStatus === 'pending'
                        ? 'Consent Pending'
                        : 'Consent Required'}
                    </span>
                  )}
                </div>

                {cand.consentGranted ? (
                  <div className="mt-4 space-y-3">
                    <div className="grid gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3.5 text-xs sm:grid-cols-2">
                      <div>
                        <span className="block text-slate-500">Qualification</span>
                        <span className="font-semibold text-slate-900">
                          {cand.course}
                        </span>
                      </div>
                      <div>
                        <span className="block text-slate-500">Department &amp; Year</span>
                        <span className="font-semibold text-slate-900">
                          {cand.department} · {cand.graduationYear}
                        </span>
                      </div>
                    </div>

                    {cand.certificates.length > 0 && (
                      <div className="space-y-1.5">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                          Recorded Credentials ({cand.certificates.length})
                        </p>
                        {cand.certificates.map((cert) => (
                          <div
                            key={cert.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs"
                          >
                            <div className="min-w-0">
                              <span className="font-mono font-semibold text-blue-700">
                                {cert.certificateCode}
                              </span>
                              <span className="ml-2 text-slate-600">
                                {cert.certificateType}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => onVerifyCertificateCode(cert.certificateCode)}
                              className="cursor-pointer font-semibold text-blue-600 hover:text-violet-600"
                            >
                              Verify &rarr;
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-xs text-amber-900">
                    <p className="font-semibold">
                      Private Academic Information Protected
                    </p>
                    <p className="mt-1 text-amber-800">
                      Candidate email, qualification details, grades, and certificate
                      lists remain hidden until the candidate approves sharing consent.
                    </p>
                  </div>
                )}
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => handleOpenProfile(cand)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
                >
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>View Profile</span>
                </button>

                {!cand.consentGranted && (
                  <button
                    type="button"
                    onClick={() => handleRequestConsent(cand.id)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                  >
                    <Send className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {cand.consentStatus === 'pending'
                        ? 'Consent Requested'
                        : 'Request Consent'}
                    </span>
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Candidate Profile Modal */}
      {profileOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs"
          onClick={() => setProfileOpen(false)}
        >
          <div
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
                  Candidate Academic Overview
                </span>
                <h2 className="mt-1 text-lg font-bold text-slate-950">
                  {profileData?.fullName || consentBlocked?.fullName || 'Candidate Profile'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setProfileOpen(false)}
                className="cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {profileLoading ? (
              <p className="py-10 text-center text-xs text-slate-500">
                Loading candidate qualification overview...
              </p>
            ) : consentBlocked ? (
              <div className="mt-5 space-y-4">
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-xs text-amber-900">
                  <div className="flex items-center gap-2 font-bold">
                    <Lock className="h-4 w-4" aria-hidden="true" />
                    <span>Authorization &amp; Consent Required</span>
                  </div>
                  <p className="mt-2 leading-relaxed">
                    {consentBlocked.fullName} ({consentBlocked.studentCode}) at{' '}
                    {consentBlocked.institutionName} has not granted employer consent
                    for full academic record access.
                  </p>
                </div>

                <div className="flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => handleRequestConsent(consentBlocked.id)}
                    className="cursor-pointer rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                  >
                    Request Candidate Consent
                  </button>
                  <button
                    type="button"
                    onClick={() => setProfileOpen(false)}
                    className="cursor-pointer rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    Close
                  </button>
                </div>
              </div>
            ) : (
              profileData && (
                <div className="mt-5 space-y-5 text-xs">
                  <div className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2">
                    <div>
                      <span className="text-slate-500">Student ID</span>
                      <p className="font-mono font-bold text-slate-900">
                        {profileData.studentCode}
                      </p>
                    </div>
                    <div>
                      <span className="text-slate-500">Email</span>
                      <p className="font-semibold text-slate-900">
                        {profileData.email}
                      </p>
                    </div>
                    <div>
                      <span className="text-slate-500">Institution</span>
                      <p className="font-semibold text-slate-900">
                        {profileData.institutionName} ({profileData.institutionCode})
                      </p>
                    </div>
                    <div>
                      <span className="text-slate-500">Graduation Year</span>
                      <p className="font-mono font-semibold text-slate-900">
                        {profileData.graduationYear}
                      </p>
                    </div>
                    <div className="sm:col-span-2">
                      <span className="text-slate-500">Degree / Program</span>
                      <p className="font-semibold text-slate-900">
                        {profileData.course} · {profileData.department}
                      </p>
                    </div>
                  </div>

                  <div>
                    <h3 className="flex items-center gap-2 text-sm font-bold text-slate-950">
                      <Award className="h-4 w-4 text-blue-600" aria-hidden="true" />
                      <span>Academic Credentials ({profileData.certificates.length})</span>
                    </h3>
                    <div className="mt-3 space-y-2.5">
                      {profileData.certificates.map((cert) => (
                        <div
                          key={cert.id}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-3.5"
                        >
                          <div>
                            <p className="font-bold text-slate-900">
                              {cert.degreeTitle}
                            </p>
                            <p className="mt-0.5 text-slate-500">
                              <span className="font-mono">{cert.certificateCode}</span> ·{' '}
                              {cert.grade} · {cert.graduationDate}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <DatabaseStatusBadge status={cert.status} />
                            <button
                              type="button"
                              onClick={() => {
                                setProfileOpen(false);
                                onVerifyCertificateCode(cert.certificateCode);
                              }}
                              className="cursor-pointer rounded-lg bg-blue-600 px-3 py-1.5 font-semibold text-white hover:bg-blue-700"
                            >
                              Verify
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )
            )}
          </div>
        </div>
      )}
    </div>
  );
}
