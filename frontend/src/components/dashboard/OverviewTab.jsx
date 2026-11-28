import {
  ArrowRight,
  Award,
  Bell,
  Building2,
  CheckCircle2,
  Download,
  History,
  Info,
  Mail,
  User,
  Wallet,
} from 'lucide-react';
import { downloadCertificateFile } from '../../utils/certificateDownload.js';

export default function OverviewTab({
  studentProfile,
  certificates,
  verificationHistory,
  unreadCount,
  onNavigateTab,
}) {
  const issuedCount = certificates.filter((c) => c.statusKey === 'issued').length;

  const stats = [
    {
      label: 'Credentials in Wallet',
      value: certificates.length,
      note: 'Academic records available',
      icon: Award,
      accent: 'text-blue-600 bg-blue-50 ring-blue-200',
    },
    {
      label: 'Issued Certificates',
      value: issuedCount,
      note: 'Ready to view and download',
      icon: CheckCircle2,
      accent: 'text-emerald-700 bg-emerald-50 ring-emerald-200',
    },
    {
      label: 'Verification Checks Logged',
      value: verificationHistory.length,
      note: 'Demo audit entries',
      icon: History,
      accent: 'text-violet-600 bg-violet-50 ring-violet-200',
    },
    {
      label: 'Unread Notifications',
      value: unreadCount,
      note: 'Workspace alerts',
      icon: Bell,
      accent: 'text-blue-700 bg-slate-100 ring-slate-200',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Student Workspace Banner */}
      <div className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-blue-200 bg-blue-50/70 p-4 text-sm text-slate-700">
        <div className="flex items-start gap-3">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-blue-600" aria-hidden="true" />
          <div>
            <p className="font-semibold text-slate-900">
              Student Credential Wallet · Preview
            </p>
            <p className="mt-0.5 text-xs text-slate-600">
              View your academic profile, inspect credential status, download
              certificate summaries, and track verification activity in one place.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onNavigateTab('certificates')}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-blue-700"
        >
          <span>Open My Certificates</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      {/* Credential Statistics */}
      <section aria-label="Credential statistics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-blue-300"
            >
              <div className="flex items-center justify-between">
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-xl ring-1 ${stat.accent}`}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                  Demo Data
                </span>
              </div>
              <p className="mt-4 text-3xl font-extrabold text-slate-950">
                {stat.value}
              </p>
              <p className="mt-1 text-sm font-semibold text-slate-800">
                {stat.label}
              </p>
              <p className="mt-0.5 text-xs text-slate-500">{stat.note}</p>
            </div>
          );
        })}
      </section>

      {/* Student Profile & Account Information */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <User className="h-5 w-5 text-blue-600" aria-hidden="true" />
            <h2 className="text-base font-bold text-slate-950">
              Student Profile &amp; Account Information
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('settings')}
            className="cursor-pointer text-xs font-semibold text-blue-600 hover:text-violet-600"
          >
            Edit Profile &rarr;
          </button>
        </div>

        <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <span className="text-xs font-medium text-slate-500">Full Name</span>
            <p className="mt-0.5 text-sm font-semibold text-slate-900">
              {studentProfile.fullName}
            </p>
          </div>
          <div>
            <span className="text-xs font-medium text-slate-500">Student ID</span>
            <p className="mt-0.5 font-mono text-sm font-semibold text-slate-900">
              {studentProfile.id}
            </p>
          </div>
          <div>
            <span className="flex items-center gap-1 text-xs font-medium text-slate-500">
              <Mail className="h-3.5 w-3.5" aria-hidden="true" />
              Academic Email
            </span>
            <p className="mt-0.5 text-sm font-medium text-slate-800">
              {studentProfile.email}
            </p>
          </div>
          <div>
            <span className="flex items-center gap-1 text-xs font-medium text-slate-500">
              <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
              Institution
            </span>
            <p className="mt-0.5 text-sm font-medium text-slate-800">
              {studentProfile.institution}
            </p>
          </div>
          <div>
            <span className="text-xs font-medium text-slate-500">Degree Program</span>
            <p className="mt-0.5 text-sm font-medium text-slate-800">
              {studentProfile.degreeProgram}
            </p>
          </div>
          <div>
            <span className="flex items-center gap-1 text-xs font-medium text-slate-500">
              <Wallet className="h-3.5 w-3.5" aria-hidden="true" />
              Linked Wallet
            </span>
            <p className="mt-0.5 font-mono text-xs font-semibold text-violet-700">
              {studentProfile.walletAddress}
            </p>
          </div>
        </div>
      </section>

      {/* Recent Certificates + Recent Verification History */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-7">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <h2 className="text-base font-bold text-slate-950">
              Recent Certificates (Demo)
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab('certificates')}
              className="cursor-pointer text-xs font-semibold text-blue-600 hover:text-violet-600"
            >
              View All &rarr;
            </button>
          </div>

          <div className="mt-4 divide-y divide-slate-100">
            {certificates.map((cert) => (
              <div
                key={cert.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-900">
                    {cert.title}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    <span className="font-mono">{cert.id}</span> · {cert.verificationLabel}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => downloadCertificateFile(cert, studentProfile)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Download</span>
                </button>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <h2 className="text-base font-bold text-slate-950">
              Recent Verification Activity (Demo)
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab('history')}
              className="cursor-pointer text-xs font-semibold text-blue-600 hover:text-violet-600"
            >
              Full History &rarr;
            </button>
          </div>

          <div className="mt-4 space-y-3">
            {verificationHistory.slice(0, 3).map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-slate-100 bg-slate-50 p-3.5"
              >
                <p className="text-xs font-bold text-slate-900">{item.verifier}</p>
                <p className="mt-0.5 font-mono text-[11px] text-slate-600">
                  {item.certificateId} · {item.checkedAt}
                </p>
                <span className="mt-2 inline-block rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                  {item.outcome}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
