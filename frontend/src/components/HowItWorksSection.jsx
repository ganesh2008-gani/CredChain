import { ArrowRight, Building2, Cpu, UserCheck } from 'lucide-react';
import { HOW_IT_WORKS_STEPS } from '../data/landingContent.js';

const STEP_ICONS = [Building2, Cpu, UserCheck];

export default function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      aria-labelledby="how-it-works-heading"
      className="bg-slate-50 py-20 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-block rounded-full border border-blue-200 bg-blue-50 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-blue-700">
            How It Works
          </span>
          <h2
            id="how-it-works-heading"
            className="mt-4 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl"
          >
            Three simple steps from issuance to trust
          </h2>
          <p className="mt-4 text-base text-slate-600">
            CredChain streamlines credential issuance and verification without
            exposing private student documents publicly on-chain.
          </p>
        </div>

        <div className="mt-14 grid gap-8 lg:grid-cols-3">
          {HOW_IT_WORKS_STEPS.map((item, idx) => {
            const Icon = STEP_ICONS[idx] || Building2;
            const isLast = idx === HOW_IT_WORKS_STEPS.length - 1;
            return (
              <div key={item.step} className="relative flex flex-col">
                <div className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-7 shadow-sm transition duration-200 hover:-translate-y-1 hover:border-blue-300 hover:shadow-xl hover:shadow-slate-900/5">
                  <div className="flex items-center justify-between">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-violet-600 text-white shadow-md shadow-blue-600/20">
                      <Icon className="h-6 w-6" aria-hidden="true" />
                    </div>
                    <span className="font-mono text-sm font-bold text-slate-400">
                      STEP {item.step}
                    </span>
                  </div>

                  <span className="mt-5 inline-flex w-fit rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                    {item.tag}
                  </span>

                  <h3 className="mt-3 text-xl font-bold text-slate-950">
                    {item.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                    {item.description}
                  </p>
                </div>

                {!isLast && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-5 top-1/2 z-10 hidden -translate-y-1/2 rounded-full border border-slate-200 bg-white p-1.5 text-blue-600 shadow-sm lg:flex"
                  >
                    <ArrowRight className="h-4 w-4" />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
