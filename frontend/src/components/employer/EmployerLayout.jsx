import { useState } from 'react';
import {
  ArrowLeft,
  Briefcase,
  Building2,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  RefreshCw,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'candidates', label: 'Candidate Search', icon: Search },
  { id: 'verify', label: 'Verify Certificate', icon: ShieldCheck },
  { id: 'history', label: 'Verification History', icon: History },
  { id: 'profile', label: 'Employer Profile', icon: Building2 },
];

export default function EmployerLayout({
  activeTab,
  onSelectTab,
  user,
  employerProfile,
  health,
  healthError,
  healthLoading,
  onRecheckHealth,
  onBackToLanding,
  onLogout,
  children,
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const companyName = employerProfile?.companyName || 'Employer Workspace';
  const recruiterName = employerProfile?.recruiterName || user?.fullName || 'Recruiter';
  const initials = companyName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');

  const currentTab =
    NAV_ITEMS.find((item) => item.id === activeTab) || NAV_ITEMS[0];

  const handleNav = (id) => {
    onSelectTab(id);
    setSidebarOpen(false);
  };

  const renderSidebar = () => (
    <div className="flex h-full flex-col justify-between bg-[#060B18] text-slate-200">
      <div>
        <div className="flex items-center justify-between border-b border-slate-800/80 px-5 py-4">
          <button
            type="button"
            onClick={onBackToLanding}
            className="flex cursor-pointer items-center gap-2.5 text-left"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-violet-600 text-white shadow-md shadow-blue-600/25">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <span className="block text-base font-bold tracking-tight text-white">
                CredChain
              </span>
              <span className="block text-[11px] font-medium text-blue-300/80">
                Employer Portal
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
            className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="mx-4 mt-5 rounded-xl border border-white/10 bg-white/[0.04] p-3.5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-violet-600 text-xs font-bold text-white">
              {initials || <Briefcase className="h-4 w-4" />}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">
                {companyName}
              </p>
              <p className="truncate text-[11px] text-blue-300">{recruiterName}</p>
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between rounded-lg bg-blue-500/15 px-2.5 py-1 text-[11px]">
            <span className="font-semibold text-blue-200">Role: Employer</span>
            <span className="text-violet-200">Read &amp; Verify</span>
          </div>
        </div>

        <nav aria-label="Employer dashboard navigation" className="mt-6 space-y-1 px-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`flex w-full cursor-pointer items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  active
                    ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-white shadow-md shadow-blue-900/40'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="space-y-1.5 border-t border-slate-800/80 p-3">
        <button
          type="button"
          onClick={onBackToLanding}
          className="flex w-full cursor-pointer items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-300 transition hover:bg-white/5 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Landing Page</span>
        </button>

        <button
          type="button"
          onClick={onLogout}
          className="flex w-full cursor-pointer items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-rose-300 transition hover:bg-rose-500/15 hover:text-rose-200"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      <aside className="hidden w-68 shrink-0 lg:block">
        <div className="sticky top-0 h-screen">{renderSidebar()}</div>
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 h-full w-72 max-w-[85vw] shadow-2xl">
            {renderSidebar()}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
          <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Open sidebar navigation"
                className="cursor-pointer rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-100 lg:hidden"
              >
                <Menu className="h-5 w-5" aria-hidden="true" />
              </button>

              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-lg font-bold text-slate-950 sm:text-xl">
                    {currentTab.label}
                  </h1>
                  <span className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700">
                    Registry Check Active
                  </span>
                  <span className="rounded-full border border-violet-200 bg-violet-50 px-2.5 py-0.5 text-[11px] font-semibold text-violet-700">
                    Blockchain Planned
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  {companyName} · Recruiter: {recruiterName}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <div className="hidden items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs sm:inline-flex">
                {healthLoading && <span className="text-slate-600">Checking API...</span>}
                {!healthLoading && health && (
                  <span className="flex items-center gap-1.5 font-medium text-emerald-700">
                    <span className="h-2 w-2 rounded-full bg-emerald-500" />
                    API Online
                  </span>
                )}
                {!healthLoading && healthError && (
                  <span className="flex items-center gap-1.5 font-medium text-rose-700">
                    <span className="h-2 w-2 rounded-full bg-rose-500" />
                    API Offline
                  </span>
                )}
                <button
                  type="button"
                  onClick={onRecheckHealth}
                  title="Refresh API status"
                  className="cursor-pointer text-blue-600 hover:text-blue-800"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => onSelectTab('verify')}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:from-blue-500 hover:to-violet-500"
              >
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Verify Certificate</span>
              </button>

              <button
                type="button"
                onClick={onLogout}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden md:inline">Logout</span>
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
