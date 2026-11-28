import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  HelpCircle,
  ShieldOff,
  XCircle,
} from 'lucide-react';

const RESULT_CONFIG = {
  VERIFIED: {
    label: 'Verified (Blockchain)',
    classes: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    icon: CheckCircle2,
  },
  INVALID_HASH: {
    label: 'Invalid Hash / Mismatch',
    classes: 'border-rose-200 bg-rose-50 text-rose-800',
    icon: XCircle,
  },
  NOT_FOUND: {
    label: 'Not Found',
    classes: 'border-slate-300 bg-slate-100 text-slate-800',
    icon: HelpCircle,
  },
  REVOKED: {
    label: 'Revoked',
    classes: 'border-rose-300 bg-rose-100 text-rose-900',
    icon: ShieldOff,
  },
  PENDING_BLOCKCHAIN: {
    label: 'Pending Blockchain',
    classes: 'border-amber-200 bg-amber-50 text-amber-800',
    icon: Clock,
  },
  BLOCKCHAIN_ERROR: {
    label: 'Blockchain Error',
    classes: 'border-rose-200 bg-rose-50 text-rose-900',
    icon: AlertTriangle,
  },
  // Legacy seeded log values
  verified: {
    label: 'Verified (Registry)',
    classes: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    icon: CheckCircle2,
  },
  invalid: {
    label: 'Invalid',
    classes: 'border-rose-200 bg-rose-50 text-rose-800',
    icon: XCircle,
  },
  revoked: {
    label: 'Revoked',
    classes: 'border-rose-300 bg-rose-100 text-rose-900',
    icon: ShieldOff,
  },
  not_found: {
    label: 'Not Found',
    classes: 'border-slate-300 bg-slate-100 text-slate-800',
    icon: HelpCircle,
  },
  pending: {
    label: 'Pending',
    classes: 'border-amber-200 bg-amber-50 text-amber-800',
    icon: Clock,
  },
};

export default function VerificationResultBadge({ status }) {
  const cfg = RESULT_CONFIG[status] || {
    label: status || 'Unknown',
    classes: 'border-slate-200 bg-slate-100 text-slate-700',
    icon: AlertTriangle,
  };
  const Icon = cfg.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${cfg.classes}`}
    >
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      <span>{cfg.label}</span>
    </span>
  );
}
