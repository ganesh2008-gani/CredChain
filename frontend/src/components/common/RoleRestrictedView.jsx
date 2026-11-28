import { ArrowLeft, LogOut, ShieldAlert } from 'lucide-react';

export default function RoleRestrictedView({
  user,
  attemptedArea = 'Restricted Portal',
  onBackToLanding,
  onOpenOwnPortal,
  onLogout,
}) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#060B18] p-4 text-slate-100">
      <div className="w-full max-w-lg rounded-2xl border border-white/15 bg-[#0B132B] p-8 shadow-2xl">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-rose-500/20 text-rose-300 ring-1 ring-rose-400/30">
            <ShieldAlert className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-rose-300">
              Role-Based Access Control
            </p>
            <h1 className="text-xl font-bold text-white">
              Access Restricted · {attemptedArea}
            </h1>
          </div>
        </div>

        <p className="mt-5 text-sm leading-relaxed text-slate-300">
          {user ? (
            <>
              You are signed in as{' '}
              <span className="font-semibold text-white">{user.fullName}</span>{' '}
              with role{' '}
              <span className="rounded bg-blue-500/20 px-2 py-0.5 font-mono text-xs font-semibold uppercase text-blue-200">
                {user.role}
              </span>
              . Only authorized accounts for this workspace may access{' '}
              <strong className="text-white">{attemptedArea}</strong>.
            </>
          ) : (
            <>
              Authentication with an authorized account is required to access the{' '}
              {attemptedArea}.
            </>
          )}
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={onBackToLanding}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/10"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Landing Page</span>
          </button>

          {user && onOpenOwnPortal && (
            <button
              type="button"
              onClick={onOpenOwnPortal}
              className="cursor-pointer rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-500"
            >
              Open My Portal
            </button>
          )}

          {user && (
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-rose-600/20 px-4 py-2.5 text-xs font-semibold text-rose-200 ring-1 ring-rose-400/30 hover:bg-rose-600/30"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Logout &amp; Switch Account</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
