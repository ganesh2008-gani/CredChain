import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ShieldAlert,
  ShieldOff,
} from 'lucide-react';

const DB_BADGES = {
  issued: {
    label: 'Database Issued',
    classes: 'border-blue-200 bg-blue-50 text-blue-800',
    icon: CheckCircle2,
  },
  pending: {
    label: 'Pending',
    classes: 'border-amber-200 bg-amber-50 text-amber-800',
    icon: Clock,
  },
  revoked: {
    label: 'Revoked',
    classes: 'border-rose-200 bg-rose-50 text-rose-800',
    icon: ShieldOff,
  },
};

const BLOCKCHAIN_BADGES = {
  anchored: {
    label: 'Anchored On-Chain',
    classes: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    icon: CheckCircle2,
  },
  revoked_onchain: {
    label: 'Revoked On-Chain',
    classes: 'border-rose-200 bg-rose-50 text-rose-800',
    icon: ShieldOff,
  },
  pending_blockchain: {
    label: 'Pending Blockchain',
    classes: 'border-amber-200 bg-amber-50 text-amber-800',
    icon: Clock,
  },
  failed: {
    label: 'Blockchain Failed',
    classes: 'border-rose-200 bg-rose-50 text-rose-800',
    icon: AlertTriangle,
  },
  not_anchored: {
    label: 'Not Anchored',
    classes: 'border-violet-200 bg-violet-50 text-violet-800',
    icon: ShieldAlert,
  },
};

export function DatabaseStatusBadge({ status }) {
  const cfg = DB_BADGES[status] || DB_BADGES.pending;
  const Icon = cfg.icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${cfg.classes}`}
    >
      <Icon className="h-3 w-3" aria-hidden="true" />
      <span>{cfg.label}</span>
    </span>
  );
}

export function BlockchainStatusBadge({ blockchainStatus }) {
  const cfg = BLOCKCHAIN_BADGES[blockchainStatus] || BLOCKCHAIN_BADGES.not_anchored;
  const Icon = cfg.icon;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${cfg.classes}`}
    >
      <Icon className="h-3 w-3" aria-hidden="true" />
      <span>{cfg.label}</span>
    </span>
  );
}
