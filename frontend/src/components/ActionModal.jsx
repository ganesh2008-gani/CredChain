import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Building2,
  GraduationCap,
  KeyRound,
  ShieldCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { loginUser, registerUser } from '../services/apiClient.js';

const DEMO_ACCOUNTS = [
  {
    label: 'Institution (Pacific Tech)',
    role: 'institution',
    email: 'registrar@pacifictech.edu',
    pass: 'Pacific123!',
  },
  {
    label: 'Institution 2 (Meridian)',
    role: 'institution',
    email: 'registrar@meridianuni.edu',
    pass: 'Meridian123!',
  },
  {
    label: 'Student (Aarav)',
    role: 'student',
    email: 'aarav.sharma@pacifictech.edu',
    pass: 'Student123!',
  },
  {
    label: 'Employer (Northstar)',
    role: 'employer',
    email: 'hiring@northstarcloud.io',
    pass: 'Employer123!',
  },
  {
    label: 'Admin',
    role: 'admin',
    email: 'admin@credchain.io',
    pass: 'Admin123!',
  },
];

export default function ActionModal({
  mode,
  onClose,
  onAuthSuccess,
  onEnterStudentDemo,
}) {
  const [authTab, setAuthTab] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState('institution');
  const [institutionName, setInstitutionName] = useState('');
  const [studentCode, setStudentCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!mode) return undefined;
    setAuthTab(mode === 'get-started' ? 'login' : 'login');
    setError('');

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mode, onClose]);

  if (!mode) return null;

  const handleQuickFill = (account) => {
    setAuthTab('login');
    setEmail(account.email);
    setPassword(account.pass);
    setError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      let result;
      if (authTab === 'login') {
        result = await loginUser({ email, password });
      } else {
        result = await registerUser({
          fullName,
          email,
          password,
          role,
          institutionName: role === 'institution' ? institutionName : undefined,
          studentCode: role === 'student' ? studentCode : undefined,
        });
      }
      onClose();
      onAuthSuccess(result.token, result.user);
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="action-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-violet-600 text-white">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2
                id="action-modal-title"
                className="text-lg font-bold text-slate-950"
              >
                CredChain Portal Access
              </h2>
              <p className="text-xs font-medium text-blue-600">
                Role-Based Authentication · Student, Institution, Employer, Admin
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="cursor-pointer rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Tabs */}
        <div className="mt-5 grid grid-cols-2 rounded-xl border border-slate-200 bg-slate-50 p-1">
          <button
            type="button"
            onClick={() => {
              setAuthTab('login');
              setError('');
            }}
            className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
              authTab === 'login'
                ? 'bg-[#070E24] text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Sign In</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthTab('register');
              setError('');
            }}
            className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
              authTab === 'register'
                ? 'bg-[#070E24] text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Register Account</span>
          </button>
        </div>

        {/* Quick Demo Credentials */}
        {authTab === 'login' && (
          <div className="mt-4 rounded-xl border border-blue-100 bg-blue-50/70 p-3.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-blue-800">
              Quick Fill Seeded Role Accounts (Testing)
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {DEMO_ACCOUNTS.map((acct) => (
                <button
                  key={acct.email}
                  type="button"
                  onClick={() => handleQuickFill(acct)}
                  className="cursor-pointer rounded-lg border border-blue-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 transition hover:border-blue-400 hover:text-blue-700"
                >
                  {acct.label}
                </button>
              ))}
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          {authTab === 'register' && (
            <>
              <div>
                <label
                  htmlFor="auth-fullname"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Full Name
                </label>
                <input
                  id="auth-fullname"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Dr. Meera Nair"
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="auth-role"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Account Role
                </label>
                <select
                  id="auth-role"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
                >
                  <option value="institution">Institution Administrator</option>
                  <option value="student">Student</option>
                  <option value="employer">Employer</option>
                </select>
              </div>

              {role === 'institution' && (
                <div>
                  <label
                    htmlFor="auth-inst-name"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Institution Name
                  </label>
                  <input
                    id="auth-inst-name"
                    type="text"
                    required
                    value={institutionName}
                    onChange={(e) => setInstitutionName(e.target.value)}
                    placeholder="e.g. Horizon Institute of Technology"
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
                  />
                </div>
              )}

              {role === 'student' && (
                <div>
                  <label
                    htmlFor="auth-student-code"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Student ID (Optional — links institution credentials)
                  </label>
                  <input
                    id="auth-student-code"
                    type="text"
                    value={studentCode}
                    onChange={(e) => setStudentCode(e.target.value)}
                    placeholder="e.g. STU-2026-0419"
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 font-mono text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
                  />
                </div>
              )}
            </>
          )}

          <div>
            <label
              htmlFor="auth-email"
              className="block text-xs font-semibold text-slate-700"
            >
              Email Address
            </label>
            <input
              id="auth-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="registrar@pacifictech.edu"
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="auth-password"
              className="block text-xs font-semibold text-slate-700"
            >
              Password
            </label>
            <input
              id="auth-password"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-4 py-3 text-sm font-semibold text-white shadow-md shadow-blue-600/20 transition hover:from-blue-500 hover:to-violet-500 disabled:opacity-60"
          >
            {authTab === 'login' ? (
              <>
                <Building2 className="h-4 w-4" aria-hidden="true" />
                <span>{submitting ? 'Signing In...' : 'Sign In to Portal'}</span>
              </>
            ) : (
              <>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
                <span>{submitting ? 'Creating Account...' : 'Create Account'}</span>
              </>
            )}
          </button>
        </form>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4 text-xs">
          <button
            type="button"
            onClick={() => {
              onClose();
              onEnterStudentDemo();
            }}
            className="inline-flex cursor-pointer items-center gap-1.5 font-semibold text-blue-600 hover:text-violet-600"
          >
            <GraduationCap className="h-4 w-4" aria-hidden="true" />
            <span>Preview Student Wallet (No Login)</span>
          </button>

          <a
            href="#verify"
            onClick={onClose}
            className="font-medium text-slate-500 hover:text-slate-800"
          >
            Verify Preview
          </a>
        </div>
      </div>
    </div>
  );
}
