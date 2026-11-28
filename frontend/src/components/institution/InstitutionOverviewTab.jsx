import {
  Activity,
  Award,
  BarChart3,
  Building2,
  Clock,
  FilePlus2,
  Info,
  ShieldOff,
  UserPlus,
  Users,
} from 'lucide-react';

export default function InstitutionOverviewTab({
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
        <p className="font-bold">Unable to load institution overview</p>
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
    totalStudents: 0,
    totalCertificates: 0,
    issuedCertificates: 0,
    pendingCertificates: 0,
    revokedCertificates: 0,
  };

  const statCards = [
    {
      label: 'Total Registered Students',
      value: metrics.totalStudents,
      note: 'Scoped to your institution',
      icon: Users,
      accent: 'bg-blue-50 text-blue-600 ring-blue-200',
    },
    {
      label: 'Certificates Issued',
      value: metrics.issuedCertificates,
      note: 'Database-issued (awaiting chain)',
      icon: Award,
      accent: 'bg-violet-50 text-violet-600 ring-violet-200',
    },
    {
      label: 'Pending Certificates',
      value: metrics.pendingCertificates,
      note: 'Awaiting final issuance',
      icon: Clock,
      accent: 'bg-amber-50 text-amber-700 ring-amber-200',
    },
    {
      label: 'Revoked Certificates',
      value: metrics.revokedCertificates,
      note: 'Invalidated by administrator',
      icon: ShieldOff,
      accent: 'bg-rose-50 text-rose-700 ring-rose-200',
    },
  ];

  const departments = overview?.analyticsByDepartment || [];
  const activities = overview?.recentActivities || [];
  const totalCerts = Math.max(metrics.totalCertificates, 1);

  return (
    <div className="space-y-6">
      {/* Blockchain vs Database Notice */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-blue-200 bg-blue-50/70 p-4 text-xs text-slate-700">
        <div className="flex items-start gap-2.5">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" aria-hidden="true" />
          <span>
            <strong>Database-Backed Operations:</strong> Student records and
            issued certificates are persisted in the CredChain backend database.
            Blockchain anchoring &amp; on-chain verification will connect in a later phase.
          </span>
        </div>
        <button
          type="button"
          onClick={() => onNavigateTab('issue')}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
        >
          <FilePlus2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Issue Certificate</span>
        </button>
      </div>

      {/* Stat Cards */}
      <section aria-label="Institution metrics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((card) => {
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
                  Live DB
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

      {/* Analytics + Quick Actions */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-7">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2.5">
              <BarChart3 className="h-5 w-5 text-blue-600" aria-hidden="true" />
              <h2 className="text-base font-bold text-slate-950">
                Certificate Issuance Analytics by Department
              </h2>
            </div>
            <span className="text-xs font-medium text-slate-500">
              {metrics.totalCertificates} total records
            </span>
          </div>

          {departments.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500">
              No certificates recorded yet. Issue your first certificate to view analytics.
            </p>
          ) : (
            <div className="mt-5 space-y-4">
              {departments.map((dept) => {
                const pct = Math.round((dept.total / totalCerts) * 100);
                return (
                  <div key={dept.department} className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-slate-900">
                        {dept.department}
                      </span>
                      <span className="text-slate-500">
                        {dept.issued} issued · {dept.pending} pending · {dept.revoked} revoked
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-blue-600 to-violet-600 transition-all duration-300"
                        style={{ width: `${Math.max(pct, 6)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Quick Actions */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-5">
          <h2 className="border-b border-slate-100 pb-4 text-base font-bold text-slate-950">
            Quick Actions
          </h2>

          <div className="mt-4 grid gap-3">
            {[
              {
                label: 'Register New Student',
                desc: 'Add student profile & academic program',
                tab: 'students',
                icon: UserPlus,
              },
              {
                label: 'Issue New Credential',
                desc: 'Create database-issued certificate ID',
                tab: 'issue',
                icon: FilePlus2,
              },
              {
                label: 'Manage & Revoke Certificates',
                desc: 'Review issued, pending & revoked statuses',
                tab: 'certificates',
                icon: Award,
              },
              {
                label: 'Institution Profile & Settings',
                desc: 'Update accreditation & registrar info',
                tab: 'profile',
                icon: Building2,
              },
            ].map((action) => {
              const Icon = action.icon;
              return (
                <button
                  key={action.label}
                  type="button"
                  onClick={() => onNavigateTab(action.tab)}
                  className="flex w-full cursor-pointer items-center gap-3.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-left transition hover:border-blue-300 hover:bg-blue-50/50"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-blue-600 ring-1 ring-slate-200">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-900">
                      {action.label}
                    </p>
                    <p className="text-[11px] text-slate-500">{action.desc}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* Recent Activities */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
          <Activity className="h-5 w-5 text-violet-600" aria-hidden="true" />
          <h2 className="text-base font-bold text-slate-950">
            Recent Institution Activity
          </h2>
        </div>

        {activities.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-500">
            No institution activity logged yet.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-slate-100">
            {activities.map((item) => (
              <li
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-2 py-3 text-xs"
              >
                <div className="flex items-center gap-2.5">
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-bold text-slate-700">
                    {item.action}
                  </span>
                  <span className="font-medium text-slate-800">{item.summary}</span>
                </div>
                <span className="font-mono text-[11px] text-slate-400">
                  {new Date(item.createdAt).toLocaleString()}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
