import { Info } from 'lucide-react';
import { DEMO_STATS } from '../data/landingContent.js';

export default function TrustStats() {
  return (
    <section
      aria-labelledby="trust-stats-heading"
      className="border-b border-slate-200 bg-white py-12 sm:py-16"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2
              id="trust-stats-heading"
              className="text-sm font-bold uppercase tracking-wider text-blue-600"
            >
              Platform Scale &amp; Readiness
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Illustrative demo metrics representing target institutional verification volume.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-200 bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-700">
            <Info className="h-3.5 w-3.5" aria-hidden="true" />
            Demo Statistics (Live data connects in Phase 2+)
          </span>
        </div>

        <div className="grid gap-6 sm:grid-cols-3">
          {DEMO_STATS.map((stat) => (
            <div
              key={stat.id}
              className="group rounded-2xl border border-slate-200 bg-slate-50/70 p-6 transition duration-200 hover:-translate-y-0.5 hover:border-blue-300 hover:bg-white hover:shadow-lg hover:shadow-blue-900/5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-slate-700">
                  {stat.label}
                </span>
                <span className="rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700">
                  {stat.badge}
                </span>
              </div>
              <p className="mt-3 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
                {stat.value}
              </p>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">
                {stat.detail}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
