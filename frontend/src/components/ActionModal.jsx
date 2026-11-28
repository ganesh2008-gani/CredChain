import { useEffect } from 'react';
import {
  ArrowRight,
  Briefcase,
  GraduationCap,
  Landmark,
  ShieldCheck,
  X,
} from 'lucide-react';

const PORTALS = [
  {
    id: 'student',
    title: 'Student Wallet',
    description: 'Store earned certificates, inspect demo proofs, and download records.',
    icon: GraduationCap,
    available: true,
  },
  {
    id: 'institution',
    title: 'Institution Portal',
    description: 'Issue official digital credentials and manage student records.',
    icon: Landmark,
    available: false,
  },
  {
    id: 'employer',
    title: 'Employer Verifier',
    description: 'Validate academic certificates and QR proofs in seconds.',
    icon: Briefcase,
    available: false,
  },
];

export default function ActionModal({
  mode,
  onClose,
  onEnterStudentDashboard,
}) {
  useEffect(() => {
    if (!mode) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mode, onClose]);

  if (!mode) return null;

  const isLogin = mode === 'login';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="action-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl sm:p-7"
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
                {isLogin ? 'CredChain Portal Sign-In' : 'Get Started with CredChain'}
              </h2>
              <p className="text-xs font-medium text-blue-600">
                Phase 2 · Student Dashboard Preview Ready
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

        <p className="mt-4 text-sm leading-relaxed text-slate-600">
          {isLogin
            ? 'Enter the Student Dashboard demo workspace right away. Role-based authentication and MetaMask sign-in will connect in upcoming phases.'
            : 'Explore the Student Dashboard demo workspace now, or preview upcoming Institution and Employer portals below:'}
        </p>

        <div className="mt-5 space-y-3">
          {PORTALS.map((portal) => {
            const Icon = portal.icon;
            return (
              <div
                key={portal.title}
                className={`flex items-start justify-between gap-3.5 rounded-xl border p-3.5 ${
                  portal.available
                    ? 'border-blue-200 bg-blue-50/60'
                    : 'border-slate-200 bg-slate-50'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                      portal.available
                        ? 'bg-blue-600 text-white'
                        : 'bg-blue-600/10 text-blue-600'
                    }`}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-slate-900">
                        {portal.title}
                      </h3>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          portal.available
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {portal.available ? 'Demo Ready' : 'Upcoming'}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-600">
                      {portal.description}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
          <a
            href="#verify"
            onClick={onClose}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
          >
            Verify Preview
          </a>
          <button
            type="button"
            onClick={() => {
              onClose();
              onEnterStudentDashboard();
            }}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-gradient-to-r from-blue-600 to-violet-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:from-blue-500 hover:to-violet-500"
          >
            <span>Open Student Dashboard (Demo)</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
