import {
  BadgeCheck,
  FileLock2,
  ShieldAlert,
  Wallet,
  Zap,
} from 'lucide-react';
import { FEATURES } from '../data/landingContent.js';

const FEATURE_ICONS = {
  'tamper-evident': ShieldAlert,
  'instant-verification': Zap,
  'secure-certificates': FileLock2,
  'institution-auth': BadgeCheck,
  'student-wallet': Wallet,
};

export default function FeaturesSection() {
  return (
    <section
      id="features"
      aria-labelledby="features-heading"
      className="bg-white py-20 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <span className="inline-block rounded-full border border-violet-200 bg-violet-50 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-violet-700">
            Platform Features
          </span>
          <h2
            id="features-heading"
            className="mt-4 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl"
          >
            Built for cryptographic certainty and usability
          </h2>
          <p className="mt-4 text-base text-slate-600">
            Every layer of CredChain is designed to prevent academic fraud while
            keeping issuance and verification effortless for non-technical users.
          </p>
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature) => {
            const Icon = FEATURE_ICONS[feature.id] || ShieldAlert;
            const isViolet = feature.accent === 'violet';

            return (
              <div
                key={feature.id}
                className="group rounded-2xl border border-slate-200 bg-white p-7 transition duration-200 hover:-translate-y-1 hover:border-blue-300 hover:shadow-xl hover:shadow-blue-950/5"
              >
                <div
                  className={`flex h-12 w-12 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105 ${
                    isViolet
                      ? 'bg-violet-50 text-violet-600 ring-1 ring-violet-200'
                      : 'bg-blue-50 text-blue-600 ring-1 ring-blue-200'
                  }`}
                >
                  <Icon className="h-6 w-6" aria-hidden="true" />
                </div>

                <h3 className="mt-5 text-lg font-bold text-slate-950">
                  {feature.title}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                  {feature.description}
                </p>
              </div>
            );
          })}

          {/* Architectural Summary Card to balance 6-slot desktop grid */}
          <div className="flex flex-col justify-between rounded-2xl bg-[#070E24] p-7 text-white shadow-lg">
            <div>
              <span className="inline-block rounded-full border border-blue-400/30 bg-blue-500/15 px-3 py-1 text-xs font-semibold text-blue-300">
                Modular Architecture
              </span>
              <h3 className="mt-4 text-lg font-bold text-white">
                Ready for Smart Contracts &amp; IPFS
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                Built on a decoupled React and Express foundation prepared for
                PostgreSQL, Solidity contracts, Pinata IPFS storage, and QR verification.
              </p>
            </div>
            <a
              href="#verify"
              className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-blue-400 transition hover:text-blue-300"
            >
              <span>Explore Verification Preview</span>
              <span aria-hidden="true">&rarr;</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
