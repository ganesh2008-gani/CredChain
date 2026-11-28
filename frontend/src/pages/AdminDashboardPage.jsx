import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Cpu,
  Database,
  ExternalLink,
  LogOut,
  Menu,
  RefreshCw,
  Server,
  Settings,
  ShieldAlert,
  ShieldCheck,
  ShieldOff,
  Wallet,
  X,
} from 'lucide-react';
import {
  authorizeInstitutionWallet,
  emergencyRevokeCertificate,
  fetchAdminOverview,
  revokeInstitutionWallet,
} from '../services/apiClient.js';
import {
  getAddressExplorerUrl,
  getNetworkLabel,
  getTxExplorerUrl,
} from '../utils/explorer.js';

const ADMIN_TABS = [
  { id: 'health', label: 'System Health', icon: Activity },
  { id: 'governance', label: 'Blockchain Controls', icon: ShieldAlert },
  { id: 'settings', label: 'Platform Settings', icon: Settings },
];

export default function AdminDashboardPage({
  token,
  user,
  health,
  healthError,
  healthLoading,
  onRecheckHealth,
  onBackToLanding,
  onLogout,
}) {
  const [activeTab, setActiveTab] = useState('health');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [overview, setOverview] = useState(null);
  const [overviewLoading, setOverviewLoading] = useState(true);
  const [overviewError, setOverviewError] = useState('');

  const [authWallet, setAuthWallet] = useState('');
  const [authInstId, setAuthInstId] = useState('');
  const [revokeWallet, setRevokeWallet] = useState('');
  const [emergencyCertCode, setEmergencyCertCode] = useState('');
  const [emergencyReason, setEmergencyReason] = useState(
    'Emergency revocation by system administrator.'
  );
  const [submittingAction, setSubmittingAction] = useState('');
  const [actionBanner, setActionBanner] = useState(null);

  const loadAdminOverview = useCallback(async () => {
    if (!token) return;
    setOverviewLoading(true);
    setOverviewError('');
    try {
      const res = await fetchAdminOverview(token);
      setOverview(res.overview);
    } catch (err) {
      setOverviewError(err.message || 'Unable to load admin blockchain telemetry.');
    } finally {
      setOverviewLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadAdminOverview();
  }, [loadAdminOverview]);

  const handleAuthorizeSubmit = async (e) => {
    e.preventDefault();
    setSubmittingAction('authorize');
    setActionBanner(null);
    try {
      const res = await authorizeInstitutionWallet(token, {
        walletAddress: authWallet,
        institutionId: authInstId,
      });
      setActionBanner({
        type: 'success',
        message: `Authorized institution wallet ${res.authorization.walletAddress} (tx: ${res.authorization.txHash})`,
      });
      setAuthWallet('');
      await loadAdminOverview();
    } catch (err) {
      setActionBanner({
        type: 'error',
        message: err.message || 'Failed to authorize institution wallet.',
      });
      await loadAdminOverview();
    } finally {
      setSubmittingAction('');
    }
  };

  const handleRevokeWalletSubmit = async (e) => {
    e.preventDefault();
    setSubmittingAction('revokeWallet');
    setActionBanner(null);
    try {
      const res = await revokeInstitutionWallet(token, {
        walletAddress: revokeWallet,
      });
      setActionBanner({
        type: 'success',
        message: `Revoked authorization for wallet ${res.revocation.walletAddress} (tx: ${res.revocation.txHash})`,
      });
      setRevokeWallet('');
      await loadAdminOverview();
    } catch (err) {
      setActionBanner({
        type: 'error',
        message: err.message || 'Failed to revoke institution wallet.',
      });
      await loadAdminOverview();
    } finally {
      setSubmittingAction('');
    }
  };

  const handleEmergencyRevokeSubmit = async (e) => {
    e.preventDefault();
    setSubmittingAction('emergencyRevoke');
    setActionBanner(null);
    try {
      const res = await emergencyRevokeCertificate(token, {
        certificateCode: emergencyCertCode,
        reason: emergencyReason,
      });
      setActionBanner({
        type: 'success',
        message: `Emergency revoked ${res.revocation.certificateCode}${
          res.revocation.txHash ? ` (tx: ${res.revocation.txHash})` : ''
        }`,
      });
      setEmergencyCertCode('');
      await loadAdminOverview();
    } catch (err) {
      setActionBanner({
        type: 'error',
        message: err.message || 'Emergency certificate revocation failed.',
      });
      await loadAdminOverview();
    } finally {
      setSubmittingAction('');
    }
  };

  const currentTabMeta =
    ADMIN_TABS.find((t) => t.id === activeTab) || ADMIN_TABS[0];

  const bc = overview?.blockchain;

  const renderSidebar = () => (
    <div className="flex h-full flex-col justify-between bg-[#060B18] text-slate-200">
      <div>
        <div className="flex items-center justify-between border-b border-slate-800/80 px-5 py-4">
          <button
            type="button"
            onClick={onBackToLanding}
            className="flex cursor-pointer items-center gap-2.5 text-left"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-violet-600 text-white shadow-md shadow-blue-600/25">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <span className="block text-base font-bold tracking-tight text-white">
                CredChain
              </span>
              <span className="block text-[11px] font-medium text-blue-300/80">
                Admin Console
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
            className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="mx-4 mt-5 rounded-xl border border-white/10 bg-white/[0.04] p-3.5">
          <p className="truncate text-sm font-semibold text-white">
            {user?.fullName || 'Platform Administrator'}
          </p>
          <p className="truncate text-[11px] text-blue-300">{user?.email}</p>
          <span className="mt-3 inline-flex w-full items-center justify-center rounded-md border border-violet-400/30 bg-violet-500/15 px-2 py-1 font-mono text-[11px] font-semibold uppercase text-violet-200">
            Role: Admin
          </span>
        </div>

        <nav aria-label="Admin navigation" className="mt-6 space-y-1 px-3">
          {ADMIN_TABS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setSidebarOpen(false);
                }}
                className={`flex w-full cursor-pointer items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  active
                    ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-white shadow-md shadow-blue-900/40'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="space-y-1.5 border-t border-slate-800/80 p-3">
        <button
          type="button"
          onClick={onBackToLanding}
          className="flex w-full cursor-pointer items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-300 transition hover:bg-white/5 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Landing Page</span>
        </button>

        <button
          type="button"
          onClick={onLogout}
          className="flex w-full cursor-pointer items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-rose-300 transition hover:bg-rose-500/15 hover:text-rose-200"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      <aside className="hidden w-68 shrink-0 lg:block">
        <div className="sticky top-0 h-screen">{renderSidebar()}</div>
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 h-full w-72 max-w-[85vw] shadow-2xl">
            {renderSidebar()}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
          <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Open sidebar"
                className="cursor-pointer rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-100 lg:hidden"
              >
                <Menu className="h-5 w-5" aria-hidden="true" />
              </button>
              <div>
                <h1 className="text-lg font-bold text-slate-950 sm:text-xl">
                  {currentTabMeta.label}
                </h1>
                <p className="text-xs text-slate-500">
                  CredChain Infrastructure, Smart Contract &amp; Security Governance
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={loadAdminOverview}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Refresh Blockchain</span>
              </button>

              <button
                type="button"
                onClick={onLogout}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Logout</span>
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {overviewError && (
            <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
              {overviewError}
            </div>
          )}

          {activeTab === 'health' && (
            <div className="space-y-6">
              {/* Live Platform API Connection */}
              <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
                  <div className="flex items-center gap-2.5">
                    <Server className="h-5 w-5 text-violet-600" aria-hidden="true" />
                    <div>
                      <h2 className="text-base font-bold text-slate-950">
                        Platform API Connection
                      </h2>
                      <p className="text-xs text-slate-500">
                        Live status probed from <span className="font-mono">/api/health</span>
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={onRecheckHealth}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
                  >
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Refresh Backend Status</span>
                  </button>
                </div>

                <div className="mt-5">
                  {healthLoading && (
                    <p className="text-sm text-slate-600">Checking backend health...</p>
                  )}
                  {!healthLoading && health && (
                    <div className="grid gap-4 rounded-xl border border-emerald-200 bg-emerald-50/70 p-5 sm:grid-cols-3">
                      <div>
                        <span className="text-xs font-medium text-emerald-800">
                          Backend API Status
                        </span>
                        <p className="mt-1 flex items-center gap-2 text-sm font-bold text-emerald-900">
                          <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                          Connected to {health.service}
                        </p>
                      </div>
                      <div>
                        <span className="text-xs font-medium text-emerald-800">
                          Environment
                        </span>
                        <p className="mt-1 font-mono text-sm font-bold text-emerald-900">
                          {health.environment}
                        </p>
                      </div>
                      <div>
                        <span className="flex items-center gap-1 text-xs font-medium text-emerald-800">
                          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                          Last Connection Timestamp
                        </span>
                        <p className="mt-1 font-mono text-xs font-semibold text-emerald-900">
                          {new Date(health.timestamp).toLocaleString()}
                        </p>
                      </div>
                    </div>
                  )}
                  {!healthLoading && healthError && (
                    <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800">
                      Unable to reach backend API: {healthError}
                    </div>
                  )}
                </div>
              </section>

              {/* Subsystem Readiness Grid */}
              <section className="grid gap-5 md:grid-cols-3">
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                  <div className="flex items-center justify-between">
                    <Cpu className="h-5 w-5 text-blue-600" aria-hidden="true" />
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        bc?.connected
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-rose-50 text-rose-700'
                      }`}
                    >
                      {overviewLoading
                        ? 'Checking...'
                        : bc?.connected
                          ? getNetworkLabel(bc.chainId)
                          : 'Disconnected'}
                    </span>
                  </div>
                  <h3 className="mt-4 text-sm font-bold text-slate-950">
                    Blockchain RPC Status
                  </h3>
                  <p className="mt-1 break-all font-mono text-[11px] leading-relaxed text-slate-600">
                    {bc?.connected
                      ? `Contract: ${bc.contractAddress} (${bc.totalCertificates ?? 0} anchored)`
                      : bc?.error || 'Smart contract RPC not connected.'}
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                  <div className="flex items-center justify-between">
                    <Wallet className="h-5 w-5 text-violet-600" aria-hidden="true" />
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        bc?.signerAuthorized && bc?.adminSignerMatchesContract
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-amber-50 text-amber-800'
                      }`}
                    >
                      {bc?.connected
                        ? bc?.signerAuthorized
                          ? 'Issuer Authorized'
                          : 'Issuer Unauthorized'
                        : 'Pending'}
                    </span>
                  </div>
                  <h3 className="mt-4 text-sm font-bold text-slate-950">
                    Backend Signer Status
                  </h3>
                  <p className="mt-1 break-all font-mono text-[11px] leading-relaxed text-slate-600">
                    Institution: {bc?.signerAddress || 'Not configured'}
                    <br />
                    Contract Admin: {bc?.contractAdmin || 'N/A'}
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                  <div className="flex items-center justify-between">
                    <Database className="h-5 w-5 text-emerald-600" aria-hidden="true" />
                    <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700">
                      SQLite Active
                    </span>
                  </div>
                  <h3 className="mt-4 text-sm font-bold text-slate-950">
                    Database Persistence Status
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    Relational registry active with schema migrations, audit logs, and
                    on-chain block reconciliation.
                  </p>
                </div>
              </section>
            </div>
          )}

          {activeTab === 'governance' && (
            <div className="space-y-6">
              {actionBanner && (
                <div
                  className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-xs font-medium ${
                    actionBanner.type === 'success'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                      : 'border-rose-200 bg-rose-50 text-rose-800'
                  }`}
                >
                  {actionBanner.type === 'success' ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  )}
                  <span className="break-all">{actionBanner.message}</span>
                </div>
              )}

              <div className="grid gap-6 lg:grid-cols-3">
                {/* Authorize Institution */}
                <form
                  onSubmit={handleAuthorizeSubmit}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4"
                >
                  <div>
                    <h2 className="text-sm font-bold text-slate-950">
                      Authorize Institution Wallet
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Calls <span className="font-mono">authorizeInstitution()</span> on
                      CredChainRegistry.
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="admin-auth-inst"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Bind to Institution (Optional)
                    </label>
                    <select
                      id="admin-auth-inst"
                      value={authInstId}
                      onChange={(e) => setAuthInstId(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900"
                    >
                      <option value="">-- Any Wallet Only --</option>
                      {(overview?.institutions || []).map((inst) => (
                        <option key={inst.id} value={inst.id}>
                          {inst.name} ({inst.code})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="admin-auth-wallet"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Ethereum Wallet Address *
                    </label>
                    <input
                      id="admin-auth-wallet"
                      type="text"
                      required
                      value={authWallet}
                      onChange={(e) => setAuthWallet(e.target.value)}
                      placeholder="0x70997970C51812dc3A010C7d01b50e0d17dc79C8"
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-900"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submittingAction === 'authorize'}
                    className="w-full cursor-pointer rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:from-blue-500 hover:to-violet-500 disabled:opacity-60"
                  >
                    {submittingAction === 'authorize'
                      ? 'Confirming On-Chain...'
                      : 'Authorize Wallet On-Chain'}
                  </button>
                </form>

                {/* Revoke Institution Authorization */}
                <form
                  onSubmit={handleRevokeWalletSubmit}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4"
                >
                  <div>
                    <h2 className="text-sm font-bold text-slate-950">
                      Revoke Institution Authorization
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Calls <span className="font-mono">revokeInstitution()</span> to block
                      future issuance.
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="admin-revoke-wallet"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Institution Wallet Address *
                    </label>
                    <input
                      id="admin-revoke-wallet"
                      type="text"
                      required
                      value={revokeWallet}
                      onChange={(e) => setRevokeWallet(e.target.value)}
                      placeholder="0x..."
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-900"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submittingAction === 'revokeWallet'}
                    className="w-full cursor-pointer rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs font-semibold text-amber-900 transition hover:bg-amber-100 disabled:opacity-60"
                  >
                    {submittingAction === 'revokeWallet'
                      ? 'Confirming On-Chain...'
                      : 'Revoke Institution Privileges'}
                  </button>
                </form>

                {/* Emergency Revoke Certificate */}
                <form
                  onSubmit={handleEmergencyRevokeSubmit}
                  className="rounded-2xl border border-rose-200 bg-white p-5 shadow-xs space-y-4"
                >
                  <div>
                    <h2 className="flex items-center gap-1.5 text-sm font-bold text-rose-900">
                      <ShieldOff className="h-4 w-4 text-rose-600" aria-hidden="true" />
                      <span>Emergency Certificate Revocation</span>
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Calls <span className="font-mono">adminRevokeCertificate()</span> and
                      updates DB after confirmation.
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="admin-emergency-code"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Certificate ID *
                    </label>
                    <input
                      id="admin-emergency-code"
                      type="text"
                      required
                      value={emergencyCertCode}
                      onChange={(e) => setEmergencyCertCode(e.target.value)}
                      placeholder="CRED-PIT01-2026-..."
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-900"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="admin-emergency-reason"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Audit Reason
                    </label>
                    <input
                      id="admin-emergency-reason"
                      type="text"
                      value={emergencyReason}
                      onChange={(e) => setEmergencyReason(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submittingAction === 'emergencyRevoke'}
                    className="w-full cursor-pointer rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-rose-500 disabled:opacity-60"
                  >
                    {submittingAction === 'emergencyRevoke'
                      ? 'Confirming On-Chain...'
                      : 'Emergency Revoke Certificate'}
                  </button>
                </form>
              </div>

              {/* Admin Audit Log */}
              <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
                <h2 className="border-b border-slate-100 pb-3 text-sm font-bold text-slate-950">
                  Admin Blockchain Audit History
                </h2>
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-100 text-[11px] uppercase text-slate-500">
                        <th className="py-2 pr-4">Action</th>
                        <th className="py-2 pr-4">Target</th>
                        <th className="py-2 pr-4">Status</th>
                        <th className="py-2 pr-4">Summary</th>
                        <th className="py-2">Transaction</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(overview?.auditLogs || []).length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-4 text-center text-slate-500">
                            No admin blockchain governance actions recorded yet.
                          </td>
                        </tr>
                      ) : (
                        overview.auditLogs.map((log) => {
                          const txUrl = getTxExplorerUrl(bc?.chainId, log.txHash);
                          return (
                            <tr key={log.id}>
                              <td className="py-2.5 pr-4 font-mono font-semibold text-slate-800">
                                {log.action}
                              </td>
                              <td className="py-2.5 pr-4 font-mono text-slate-700">
                                {log.targetIdentifier}
                              </td>
                              <td className="py-2.5 pr-4">
                                <span
                                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                                    log.status === 'confirmed'
                                      ? 'bg-emerald-50 text-emerald-700'
                                      : 'bg-rose-50 text-rose-700'
                                  }`}
                                >
                                  {log.status}
                                </span>
                              </td>
                              <td className="py-2.5 pr-4 text-slate-600">{log.summary}</td>
                              <td className="py-2.5 font-mono text-[11px] text-slate-500">
                                {txUrl ? (
                                  <a
                                    href={txUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-blue-600 hover:underline"
                                  >
                                    <span>{log.txHash.slice(0, 12)}...</span>
                                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                                  </a>
                                ) : (
                                  log.txHash || '-'
                                )}
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          )}

          {activeTab === 'settings' && (
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <h2 className="border-b border-slate-100 pb-4 text-base font-bold text-slate-950">
                Platform Settings &amp; Configuration Overview
              </h2>
              <div className="mt-5 grid gap-4 text-xs sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <span className="text-slate-500">API Base Path</span>
                  <p className="mt-1 font-mono font-semibold text-slate-900">
                    {import.meta.env.VITE_API_BASE_URL || '/api'}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <span className="text-slate-500">Application Name</span>
                  <p className="mt-1 font-semibold text-slate-900">
                    {import.meta.env.VITE_APP_NAME || 'CredChain'}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <span className="text-slate-500">Active Blockchain Network</span>
                  <p className="mt-1 font-semibold text-slate-900">
                    {bc?.connected ? getNetworkLabel(bc.chainId) : 'Not Connected'}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <span className="text-slate-500">CredChainRegistry Contract</span>
                  <p className="mt-1 break-all font-mono font-semibold text-slate-900">
                    {bc?.contractAddress ? (
                      getAddressExplorerUrl(bc.chainId, bc.contractAddress) ? (
                        <a
                          href={getAddressExplorerUrl(bc.chainId, bc.contractAddress)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-blue-600 hover:underline"
                        >
                          <span>{bc.contractAddress}</span>
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
                      ) : (
                        bc.contractAddress
                      )
                    ) : (
                      'Not configured'
                    )}
                  </p>
                </div>
              </div>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
