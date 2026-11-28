import {
  ArrowRight,
  Award,
  CheckCircle2,
  Database,
  Lock,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { SAMPLE_CERTIFICATE } from '../data/landingContent.js';

const CHAIN_NODES = [
  {
    id: 'node-1',
    title: 'Block #01 · Issuer Signed',
    meta: 'Authorized University Key',
    icon: Award,
    accent: 'text-blue-400 bg-blue-500/15 border-blue-400/30',
  },
  {
    id: 'node-2',
    title: 'Block #02 · Proof Anchored',
    meta: 'Cryptographic Document Hash',
    icon: Database,
    accent: 'text-violet-400 bg-violet-500/15 border-violet-400/30',
  },
  {
    id: 'node-3',
    title: 'Block #03 · Ready to Verify',
    meta: 'Tamper-Evident Status',
    icon: Lock,
    accent: 'text-emerald-400 bg-emerald-500/15 border-emerald-400/30',
  },
];

export default function HeroSection({ onOpenModal }) {
  return (
    <section
      id="home"
      className="relative overflow-hidden bg-[#060B18] text-white"
    >
      {/* Subtle Navy Grid & Ambient Electric Blue / Violet Glows */}
      <div className="bg-grid-navy pointer-events-none absolute inset-0" />
      <div className="animate-pulse-glow pointer-events-none absolute -top-28 left-1/4 h-96 w-96 rounded-full bg-blue-600/25 blur-[120px]" />
      <div className="animate-pulse-glow pointer-events-none absolute -bottom-24 right-1/5 h-96 w-96 rounded-full bg-violet-600/25 blur-[120px]" />

      <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-12 lg:gap-10 lg:px-8 lg:py-24">
        {/* Hero Copy */}
        <div className="space-y-7 lg:col-span-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-blue-500/30 bg-blue-500/10 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-blue-300">
            <Sparkles className="h-3.5 w-3.5 text-violet-400" aria-hidden="true" />
            <span>Tamper-Evident Academic Credential Platform</span>
          </div>

          <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-[3.4rem] lg:leading-[1.1]">
            Your Achievements.{' '}
            <span className="bg-gradient-to-r from-blue-400 via-blue-300 to-violet-400 bg-clip-text text-transparent">
              Verified Forever.
            </span>
          </h1>

          <p className="max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
            CredChain empowers accredited institutions to issue tamper-evident
            academic credentials, gives students lifelong ownership in a secure
            digital wallet, and lets employers verify authenticity in seconds.
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-1">
            <button
              type="button"
              onClick={() => onOpenModal('get-started')}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/30 transition hover:-translate-y-0.5 hover:from-blue-500 hover:to-violet-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
            >
              <span>Get Started</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>

            <a
              href="#verify"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-white/5 px-6 py-3.5 text-sm font-semibold text-white transition hover:border-blue-400/60 hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
            >
              <ShieldCheck className="h-4 w-4 text-blue-400" aria-hidden="true" />
              <span>Verify Certificate</span>
            </a>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs font-medium text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-blue-400" aria-hidden="true" />
              Zero manual transcript delays
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-violet-400" aria-hidden="true" />
              Role-authorized institutional issuance
            </span>
          </div>
        </div>

        {/* Digital Certificate & Blockchain Proof Visualization */}
        <div className="lg:col-span-6">
          <div className="relative mx-auto max-w-lg">
            {/* Digital Certificate Card */}
            <div className="animate-float-slow rounded-2xl border border-white/15 bg-gradient-to-br from-[#0F172A] via-[#0B132B] to-[#131B3A] p-6 shadow-2xl shadow-blue-950/70">
              <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-violet-600 text-white">
                    <Award className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-300">
                      Sample Digital Credential
                    </p>
                    <h2 className="text-base font-bold text-white">
                      {SAMPLE_CERTIFICATE.institution}
                    </h2>
                  </div>
                </div>
                <span className="rounded-full border border-violet-400/30 bg-violet-500/15 px-2.5 py-1 text-[11px] font-semibold text-violet-200">
                  UI Preview
                </span>
              </div>

              <div className="mt-5 space-y-3">
                <div>
                  <p className="text-xs text-slate-400">Awarded To</p>
                  <p className="text-xl font-bold tracking-tight text-white">
                    {SAMPLE_CERTIFICATE.studentName}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">Credential Title</p>
                  <p className="text-sm font-semibold text-blue-200">
                    {SAMPLE_CERTIFICATE.program}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3 text-xs">
                  <div>
                    <span className="block text-slate-400">Certificate ID</span>
                    <span className="font-mono font-medium text-slate-100">
                      {SAMPLE_CERTIFICATE.id}
                    </span>
                  </div>
                  <div>
                    <span className="block text-slate-400">Issued Date</span>
                    <span className="font-medium text-slate-100">
                      {SAMPLE_CERTIFICATE.issuedDate}
                    </span>
                  </div>
                </div>
              </div>

              {/* Connected Blockchain Proof Chain Visualization */}
              <div className="mt-5 border-t border-white/10 pt-4">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                    Verification Proof Architecture
                  </span>
                  <span className="font-mono text-[11px] text-blue-300">
                    {SAMPLE_CERTIFICATE.proofPreview}
                  </span>
                </div>

                <div className="space-y-2.5">
                  {CHAIN_NODES.map((node, index) => {
                    const Icon = node.icon;
                    return (
                      <div key={node.id} className="relative flex items-center gap-3">
                        {index < CHAIN_NODES.length - 1 && (
                          <span
                            aria-hidden="true"
                            className="absolute left-4 top-8 h-4 w-px bg-gradient-to-b from-blue-500/60 to-violet-500/60"
                          />
                        )}
                        <div
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${node.accent}`}
                        >
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </div>
                        <div className="flex flex-1 items-center justify-between rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2">
                          <span className="text-xs font-semibold text-slate-100">
                            {node.title}
                          </span>
                          <span className="text-[11px] text-slate-400">
                            {node.meta}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
