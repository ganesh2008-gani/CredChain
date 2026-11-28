import {
  Activity,
  BarChart3,
  CheckCircle2,
  Clock,
  History,
  Info,
  QrCode,
  Search,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import VerificationResultBadge from '../common/VerificationResultBadge.jsx';

export default function EmployerOverviewTab({
  overview,
  loading,
  error,
  onRetry,
  onNavigateTab,
}) {
  if (loading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[1, 2, 3, 4].map((slot) => (
          <div
            key={slot}
            className="h-32 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
          />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-900">
        <p className="font-bold">Unable to load employer overview</p>
        <p className="mt-1 text-xs">{error}</p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 cursor-pointer rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700"
        >
          Retry
        </button>
      </div>
    );
  }

  const metrics = overview?.metrics || {
    totalRequests: 0,
    successfulVerifications: 0,
    failedVerifications: 0,
    pendingRequests: 0,
  };

  const breakdown = overview?.breakdown || {
    verified: 0,
    pending: 0,
    revoked: 0,
    invalid: 0,
    notFound: 0,
  };

  const recentActivity = overview?.recentActivity || [];
  const totalDenominator = Math.max(metrics.totalRequests, 1);

  const cards = [
    {
      label: 'Total Verification Requests',
      value: metrics.totalRequests,
      note: 'All logged checks',
      icon: ShieldCheck,
      accent: 'bg-blue-50 text-blue-600 ring-blue-200',
    },
    {
      label: 'Successful Verifications',
      value: metrics.successfulVerifications,
      note: 'Database-confirmed credentials',
      icon: CheckCircle2,
      accent: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    },
    {
      label: 'Failed Verifications',
      value: metrics.failedVerifications,
      note: 'Invalid, revoked, or not found',
      icon: XCircle,
      accent: 'bg-rose-50 text-rose-700 ring-rose-200',
    },
    {
      label: 'Pending Requests',
      value: metrics.pendingRequests,
      note: 'Awaiting registrar finalization',
      icon: Clock,
      accent: 'bg-amber-50 text-amber-700 ring-amber-200',
    },
  ];

  const analyticsBars = [
    { label: 'Verified (Database)', count: breakdown.verified, bar: 'bg-emerald-500' },
    { label: 'Pending', count: breakdown.pending, bar: 'bg-amber-500' },
    { label: 'Revoked', count: breakdown.revoked, bar: 'bg-rose-500' },
    { label: 'Invalid', count: breakdown.invalid, bar: 'bg-rose-700' },
    { label: 'Not Found', count: breakdown.notFound, bar: 'bg-slate-400' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-blue-200 bg-blue-50/70 p-4 text-xs text-slate-700">
        <div className="flex items-start gap-2.5">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" aria-hidden="true" />
          <span>
            <strong>Registry Verification &amp; Privacy Notice:</strong> Checks
            validate credentials against the institution database. Blockchain
            anchoring is planned for a later phase—credentials are not labeled as
            blockchain-verified. Candidate private records require candidate consent.
          </span>
        </div>
        <button
          type="button"
          onClick={() => onNavigateTab('verify')}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
        >
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Verify Credential</span>
        </button>
      </div>

      {/* Analytics Cards */}
      <section aria-label="Verification metrics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-blue-300"
            >
              <div className="flex items-center justify-between">
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-xl ring-1 ${card.accent}`}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                  Live Audit
                </span>
              </div>
              <p className="mt-4 text-3xl font-extrabold text-slate-950">
                {card.value}
              </p>
              <p className="mt-1 text-sm font-semibold text-slate-800">
                {card.label}
              </p>
              <p className="mt-0.5 text-xs text-slate-500">{card.note}</p>
            </div>
          );
        })}
      </section>

      {/* Verification Analytics & Quick Actions */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-7">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2.5">
              <BarChart3 className="h-5 w-5 text-blue-600" aria-hidden="true" />
              <h2 className="text-base font-bold text-slate-950">
                Verification Analytics Breakdown
              </h2>
            </div>
            <span className="text-xs font-medium text-slate-500">
              {metrics.totalRequests} requests
            </span>
          </div>

          <div className="mt-5 space-y-4">
            {analyticsBars.map((row) => {
              const pct = Math.round((row.count / totalDenominator) * 100);
              return (
                <div key={row.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800">{row.label}</span>
                    <span className="font-mono text-slate-500">
                      {row.count} ({metrics.totalRequests ? pct : 0}%)
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${row.bar}`}
                      style={{ width: `${row.count > 0 ? Math.max(pct, 6) : 0}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-5">
          <h2 className="border-b border-slate-100 pb-4 text-base font-bold text-slate-950">
            Recruiter Quick Actions
          </h2>

          <div className="mt-4 grid gap-3">
            {[
              {
                label: 'Verify by Certificate ID',
                desc: 'Check authenticity against institution registry',
                tab: 'verify',
                icon: ShieldCheck,
              },
              {
                label: 'Scan Candidate QR Code',
                desc: 'Decode camera or uploaded certificate QR',
                tab: 'verify',
                icon: QrCode,
              },
              {
                label: 'Search Candidates',
                desc: 'Lookup by name, Student ID, or Certificate ID',
                tab: 'candidates',
                icon: Search,
              },
              {
                label: 'Verification Audit History',
                desc: 'Inspect past checks and detailed outcomes',
                tab: 'history',
                icon: History,
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => onNavigateTab(item.tab)}
                  className="flex w-full cursor-pointer items-center gap-3.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-left transition hover:border-blue-300 hover:bg-blue-50/50"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-blue-600 ring-1 ring-slate-200">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-900">{item.label}</p>
                    <p className="text-[11px] text-slate-500">{item.desc}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* Recent Verification Activity */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <Activity className="h-5 w-5 text-violet-600" aria-hidden="true" />
            <h2 className="text-base font-bold text-slate-950">
              Recent Verification Activity
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('history')}
            className="cursor-pointer text-xs font-semibold text-blue-600 hover:text-violet-600"
          >
            View Full History &rarr;
          </button>
        </div>

        {recentActivity.length === 0 ? (
          <p className="py-8 text-center text-xs text-slate-500">
            No verification requests logged yet.
          </p>
        ) : (
          <div className="mt-4 divide-y divide-slate-100">
            {recentActivity.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs"
              >
                <div className="min-w-0">
                  <p className="font-bold text-slate-900">
                    {item.candidateName}{' '}
                    <span className="font-mono font-medium text-blue-700">
                      ({item.certificateCode})
                    </span>
                  </p>
                  <p className="mt-0.5 text-slate-500">
                    {item.institutionName} · {new Date(item.verifiedAt).toLocaleString()}
                  </p>
                </div>
                <VerificationResultBadge status={item.resultStatus} />
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
