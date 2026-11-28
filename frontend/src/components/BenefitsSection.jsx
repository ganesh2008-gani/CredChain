import { useState } from 'react';
import { Briefcase, CheckCircle2, GraduationCap, Landmark } from 'lucide-react';
import { BENEFIT_GROUPS } from '../data/landingContent.js';

const ROLE_ICONS = {
  students: GraduationCap,
  institutions: Landmark,
  employers: Briefcase,
};

export default function BenefitsSection({
  onOpenModal,
  onEnterStudentDashboard,
}) {
  const [selectedRole, setSelectedRole] = useState('all');

  const visibleGroups =
    selectedRole === 'all'
      ? BENEFIT_GROUPS
      : BENEFIT_GROUPS.filter((g) => g.id === selectedRole);

  return (
    <section
      id="benefits"
      aria-labelledby="benefits-heading"
      className="border-t border-slate-200 bg-slate-50 py-20 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <span className="inline-block rounded-full border border-blue-200 bg-blue-50 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-blue-700">
              Ecosystem Benefits
            </span>
            <h2
              id="benefits-heading"
              className="mt-4 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl"
            >
              Designed for every stakeholder in academic trust
            </h2>
          </div>

          {/* Interactive Role Filter */}
          <div
            role="group"
            aria-label="Filter benefits by stakeholder"
            className="inline-flex flex-wrap gap-2 rounded-xl border border-slate-200 bg-white p-1.5 shadow-sm"
          >
            {[
              { id: 'all', label: 'All Roles' },
              { id: 'students', label: 'Students' },
              { id: 'institutions', label: 'Institutions' },
              { id: 'employers', label: 'Employers' },
            ].map((tab) => {
              const active = selectedRole === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSelectedRole(tab.id)}
                  className={`cursor-pointer rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                    active
                      ? 'bg-[#070E24] text-white shadow-sm'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div
          className={`mt-12 grid gap-6 ${
            visibleGroups.length === 1 ? 'max-w-2xl' : 'lg:grid-cols-3'
          }`}
        >
          {visibleGroups.map((group) => {
            const Icon = ROLE_ICONS[group.id] || GraduationCap;
            return (
              <article
                key={group.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-7 shadow-sm transition duration-200 hover:-translate-y-1 hover:border-violet-300 hover:shadow-xl hover:shadow-slate-900/5"
              >
                <div>
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600/10 to-violet-600/10 text-blue-600 ring-1 ring-blue-200">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <span className="text-xs font-bold uppercase tracking-wider text-violet-700">
                      For {group.role}
                    </span>
                  </div>

                  <h3 className="mt-5 text-xl font-bold text-slate-950">
                    {group.headline}
                  </h3>
                  <p className="mt-2 text-sm text-slate-600">{group.summary}</p>

                  <ul className="mt-5 space-y-3 border-t border-slate-100 pt-5">
                    {group.points.map((point) => (
                      <li
                        key={point}
                        className="flex items-start gap-2.5 text-sm text-slate-700"
                      >
                        <CheckCircle2
                          className="mt-0.5 h-4 w-4 shrink-0 text-blue-600"
                          aria-hidden="true"
                        />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    group.id === 'students' && onEnterStudentDashboard
                      ? onEnterStudentDashboard()
                      : onOpenModal('get-started')
                  }
                  className="mt-7 inline-flex w-fit cursor-pointer items-center gap-1.5 text-sm font-semibold text-blue-600 transition hover:text-violet-600"
                >
                  <span>
                    {group.id === 'students'
                      ? 'Open Student Dashboard'
                      : `Explore ${group.role} Portal`}
                  </span>
                  <span aria-hidden="true">&rarr;</span>
                </button>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
