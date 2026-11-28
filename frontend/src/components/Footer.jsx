import { ShieldCheck } from 'lucide-react';
import { NAV_LINKS } from '../data/landingContent.js';

export default function Footer({ onOpenModal }) {
  return (
    <footer className="border-t border-slate-800 bg-[#060B18] text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4 lg:col-span-2">
            <a href="#home" className="inline-flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-violet-600 text-white">
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="text-lg font-bold text-white">CredChain</span>
            </a>
            <p className="max-w-md text-sm leading-relaxed text-slate-400">
              Tamper-proof student credential infrastructure connecting
              educational institutions, graduates, and employers through
              verifiable digital proof.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">
              Navigation
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {NAV_LINKS.map((item) => (
                <li key={item.href}>
                  <a
                    href={item.href}
                    className="text-slate-400 transition hover:text-white"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">
              Portals &amp; Access
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <a
                  href="#benefits"
                  className="text-slate-400 transition hover:text-white"
                >
                  For Institutions
                </a>
              </li>
              <li>
                <a
                  href="#benefits"
                  className="text-slate-400 transition hover:text-white"
                >
                  For Students
                </a>
              </li>
              <li>
                <a
                  href="#benefits"
                  className="text-slate-400 transition hover:text-white"
                >
                  For Employers
                </a>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenModal('login')}
                  className="cursor-pointer text-blue-400 transition hover:text-blue-300"
                >
                  Portal Login Preview
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-slate-800/80 pt-8 text-xs text-slate-500 sm:flex-row sm:items-center">
          <p>
            &copy; {new Date().getFullYear()} CredChain. Tamper-Proof Student
            Credentials Platform.
          </p>
          <p>Phase 1 · React, Tailwind CSS &amp; Express Foundation</p>
        </div>
      </div>
    </footer>
  );
}
