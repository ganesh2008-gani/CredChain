import { useEffect, useState } from 'react';
import { FilePlus2, Info, RefreshCw } from 'lucide-react';
import {
  fetchInstitutionStudents,
  issueInstitutionCertificate,
} from '../../services/apiClient.js';

const CERTIFICATE_TYPES = [
  'Degree Certificate',
  'Honours Diploma',
  'Course Completion',
  'Provisional Certificate',
  'Transcript Addendum',
];

function buildSuggestedCode(instCode) {
  const clean = (instCode || 'INST').replace(/[^A-Z0-9]/gi, '').slice(0, 6).toUpperCase();
  const year = new Date().getFullYear();
  const rand = Math.floor(100000 + Math.random() * 900000);
  return `CRED-${clean}-${year}-${rand}`;
}

export default function IssueCertificateTab({
  token,
  institutionProfile,
  preselectedStudent,
  onClearPreselected,
  onNotify,
  onIssuedSuccess,
}) {
  const [students, setStudents] = useState([]);
  const [loadingStudents, setLoadingStudents] = useState(true);

  const [studentId, setStudentId] = useState('');
  const [certificateType, setCertificateType] = useState('Degree Certificate');
  const [degreeTitle, setDegreeTitle] = useState('');
  const [department, setDepartment] = useState('');
  const [institutionName, setInstitutionName] = useState(
    institutionProfile?.name || ''
  );
  const [graduationDate, setGraduationDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [certificateCode, setCertificateCode] = useState(() =>
    buildSuggestedCode(institutionProfile?.code)
  );
  const [grade, setGrade] = useState('');
  const [status, setStatus] = useState('issued');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    setLoadingStudents(true);
    fetchInstitutionStudents(token)
      .then((res) => {
        if (!active) return;
        setStudents(res.students || []);
      })
      .catch((err) => {
        if (!active) return;
        setFormError(err.message || 'Unable to load students.');
      })
      .finally(() => {
        if (active) setLoadingStudents(false);
      });
    return () => {
      active = false;
    };
  }, [token]);

  useEffect(() => {
    if (institutionProfile?.name) {
      setInstitutionName(institutionProfile.name);
    }
  }, [institutionProfile]);

  useEffect(() => {
    if (preselectedStudent) {
      setStudentId(preselectedStudent.id);
      setDegreeTitle(preselectedStudent.course || '');
      setDepartment(preselectedStudent.department || '');
      onClearPreselected?.();
    }
  }, [preselectedStudent, onClearPreselected]);

  const handleStudentChange = (nextId) => {
    setStudentId(nextId);
    const chosen = students.find((s) => s.id === nextId);
    if (chosen) {
      setDepartment(chosen.department);
      setDegreeTitle(chosen.course);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');

    if (
      !studentId ||
      !certificateType.trim() ||
      !degreeTitle.trim() ||
      !department.trim() ||
      !institutionName.trim() ||
      !graduationDate ||
      !certificateCode.trim() ||
      !grade.trim()
    ) {
      setFormError('Please complete all required certificate fields.');
      return;
    }

    setSubmitting(true);
    try {
      const idempotencyKey =
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random()}`;
      const res = await issueInstitutionCertificate(token, {
        studentId,
        certificateType,
        degreeTitle,
        department,
        institutionName,
        graduationDate,
        certificateCode,
        grade,
        status,
        idempotencyKey,
      });

      const cert = res.certificate;
      const anchored = cert.blockchainStatus === 'anchored';
      onNotify({
        type: anchored || status === 'pending' ? 'success' : 'info',
        message:
          status === 'pending'
            ? `Certificate ${cert.certificateCode} saved as Pending.`
            : anchored
              ? `Certificate ${cert.certificateCode} issued and anchored on-chain (${cert.blockchainTxHash.slice(0, 12)}...).`
              : `Certificate ${cert.certificateCode} saved in database (${cert.blockchainError || 'blockchain registration pending'}).`,
      });

      setCertificateCode(buildSuggestedCode(institutionProfile?.code));
      setGrade('');
      onIssuedSuccess?.();
    } catch (err) {
      setFormError(err.message || 'Failed to issue certificate.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-start gap-3 rounded-2xl border border-violet-200 bg-violet-50/70 p-4 text-xs text-slate-700">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-violet-600" aria-hidden="true" />
        <div>
          <p className="font-bold text-slate-900">
            Database Credential Issuance (Blockchain Integration Planned)
          </p>
          <p className="mt-0.5 text-slate-600">
            Issuing here stores an authoritative institution record in the database
            with <span className="font-mono font-semibold">blockchainStatus: not_anchored</span>.
            On-chain smart contract minting will be added in the blockchain phase.
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8"
      >
        <div className="flex items-center gap-3 border-b border-slate-100 pb-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-violet-600 text-white">
            <FilePlus2 className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-950">
              Issue Academic Credential
            </h2>
            <p className="text-xs text-slate-500">
              All fields are validated and scoped to {institutionProfile?.name || 'your institution'}.
            </p>
          </div>
        </div>

        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label
              htmlFor="issue-student"
              className="block text-xs font-semibold text-slate-700"
            >
              Select Registered Student *
            </label>
            <select
              id="issue-student"
              required
              disabled={loadingStudents}
              value={studentId}
              onChange={(e) => handleStudentChange(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
            >
              <option value="">
                {loadingStudents ? 'Loading students...' : '-- Choose a student --'}
              </option>
              {students.map((stu) => (
                <option key={stu.id} value={stu.id}>
                  {stu.fullName} ({stu.studentCode}) — {stu.department}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="issue-cert-type"
              className="block text-xs font-semibold text-slate-700"
            >
              Certificate Type *
            </label>
            <select
              id="issue-cert-type"
              required
              value={certificateType}
              onChange={(e) => setCertificateType(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
            >
              {CERTIFICATE_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="issue-cert-id"
              className="block text-xs font-semibold text-slate-700"
            >
              Unique Certificate ID *
            </label>
            <div className="mt-1.5 flex gap-2">
              <input
                id="issue-cert-id"
                type="text"
                required
                value={certificateCode}
                onChange={(e) => setCertificateCode(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 font-mono text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
              />
              <button
                type="button"
                onClick={() =>
                  setCertificateCode(buildSuggestedCode(institutionProfile?.code))
                }
                title="Generate new unique certificate ID"
                className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>New ID</span>
              </button>
            </div>
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="issue-degree-title"
              className="block text-xs font-semibold text-slate-700"
            >
              Degree or Qualification Title *
            </label>
            <input
              id="issue-degree-title"
              type="text"
              required
              value={degreeTitle}
              onChange={(e) => setDegreeTitle(e.target.value)}
              placeholder="e.g. Bachelor of Technology in Computer Science & Engineering"
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="issue-department"
              className="block text-xs font-semibold text-slate-700"
            >
              Department *
            </label>
            <input
              id="issue-department"
              type="text"
              required
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              placeholder="e.g. Computer Science"
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="issue-inst-name"
              className="block text-xs font-semibold text-slate-700"
            >
              Institution Name *
            </label>
            <input
              id="issue-inst-name"
              type="text"
              required
              value={institutionName}
              onChange={(e) => setInstitutionName(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="issue-grad-date"
              className="block text-xs font-semibold text-slate-700"
            >
              Graduation Date *
            </label>
            <input
              id="issue-grad-date"
              type="date"
              required
              value={graduationDate}
              onChange={(e) => setGraduationDate(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="issue-grade"
              className="block text-xs font-semibold text-slate-700"
            >
              Grade or CGPA *
            </label>
            <input
              id="issue-grade"
              type="text"
              required
              value={grade}
              onChange={(e) => setGrade(e.target.value)}
              placeholder="e.g. 9.15 CGPA or First Class"
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700">
              Issuance Status
            </label>
            <div className="mt-2 grid gap-3 sm:grid-cols-2">
              {[
                {
                  val: 'issued',
                  title: 'Issue Immediately (Database Issued)',
                  desc: 'Marks certificate active in the institution database.',
                },
                {
                  val: 'pending',
                  title: 'Save as Pending',
                  desc: 'Queue for final registrar review before issuance.',
                },
              ].map((opt) => (
                <label
                  key={opt.val}
                  className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 text-xs ${
                    status === opt.val
                      ? 'border-blue-400 bg-blue-50/70'
                      : 'border-slate-200 bg-slate-50'
                  }`}
                >
                  <input
                    type="radio"
                    name="issue-status"
                    value={opt.val}
                    checked={status === opt.val}
                    onChange={() => setStatus(opt.val)}
                    className="mt-0.5 accent-blue-600"
                  />
                  <div>
                    <p className="font-bold text-slate-900">{opt.title}</p>
                    <p className="text-slate-600">{opt.desc}</p>
                  </div>
                </label>
              ))}
            </div>
          </div>
        </div>

        {formError && (
          <div className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800">
            {formError}
          </div>
        )}

        <div className="mt-6 flex justify-end border-t border-slate-100 pt-5">
          <button
            type="submit"
            disabled={submitting || loadingStudents}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-6 py-3 text-sm font-semibold text-white shadow-md shadow-blue-600/20 transition hover:from-blue-500 hover:to-violet-500 disabled:opacity-60"
          >
            <FilePlus2 className="h-4 w-4" aria-hidden="true" />
            <span>{submitting ? 'Issuing Certificate...' : 'Issue Certificate'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
