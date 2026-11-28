import { useEffect, useState } from 'react';
import { CheckCircle2, RotateCcw, Save, Settings, Wallet } from 'lucide-react';

export default function ProfileSettingsTab({
  studentProfile,
  onSaveProfile,
  onResetDemoProfile,
}) {
  const [formData, setFormData] = useState(studentProfile);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setFormData(studentProfile);
  }, [studentProfile]);

  const handleFieldChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setSavedNotice(false);
  };

  const handlePrefChange = (prefKey) => {
    setFormData((prev) => ({
      ...prev,
      preferences: {
        ...prev.preferences,
        [prefKey]: !prev.preferences[prefKey],
      },
    }));
    setSavedNotice(false);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    onSaveProfile(formData);
    setSavedNotice(true);
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <Settings className="h-5 w-5 text-blue-600" aria-hidden="true" />
            <div>
              <h2 className="text-base font-bold text-slate-950">
                Profile &amp; Notification Settings
              </h2>
              <p className="text-xs text-slate-500">
                Saved in browser demo storage until PostgreSQL user profiles are connected.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              onResetDemoProfile();
              setSavedNotice(false);
            }}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset Demo Defaults</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-6">
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="profile-fullname"
                className="block text-xs font-semibold text-slate-700"
              >
                Full Name
              </label>
              <input
                id="profile-fullname"
                type="text"
                required
                value={formData.fullName}
                onChange={(e) => handleFieldChange('fullName', e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="profile-email"
                className="block text-xs font-semibold text-slate-700"
              >
                Academic Email
              </label>
              <input
                id="profile-email"
                type="email"
                required
                value={formData.email}
                onChange={(e) => handleFieldChange('email', e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="profile-phone"
                className="block text-xs font-semibold text-slate-700"
              >
                Contact Phone
              </label>
              <input
                id="profile-phone"
                type="text"
                value={formData.phone}
                onChange={(e) => handleFieldChange('phone', e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="profile-student-id"
                className="block text-xs font-semibold text-slate-700"
              >
                Student ID (Read-Only Demo)
              </label>
              <input
                id="profile-student-id"
                type="text"
                disabled
                value={formData.id}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2.5 font-mono text-sm text-slate-500"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="profile-headline"
              className="block text-xs font-semibold text-slate-700"
            >
              Academic Headline
            </label>
            <textarea
              id="profile-headline"
              rows={2}
              value={formData.headline}
              onChange={(e) => handleFieldChange('headline', e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
            />
          </div>

          {/* Wallet Placeholder Info */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Wallet className="h-4 w-4 text-violet-600" aria-hidden="true" />
                <div>
                  <p className="text-xs font-bold text-slate-900">
                    Connected Wallet Address
                  </p>
                  <p className="font-mono text-xs text-slate-600">
                    {formData.walletAddress}
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-violet-100 px-3 py-1 text-[11px] font-semibold text-violet-800">
                MetaMask Integration Upcoming
              </span>
            </div>
          </div>

          {/* Preferences */}
          <div className="space-y-3 border-t border-slate-100 pt-5">
            <h3 className="text-sm font-bold text-slate-900">
              Workspace Preferences (Demo)
            </h3>

            {[
              {
                key: 'verificationAlerts',
                label: 'Notify me when an employer checks a credential',
              },
              {
                key: 'certificateIssuedAlerts',
                label: 'Notify me when my institution issues a new certificate',
              },
              {
                key: 'publicPortfolioPreview',
                label: 'Allow shareable portfolio preview link',
              },
            ].map((pref) => (
              <label
                key={pref.key}
                className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 px-4 py-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <span>{pref.label}</span>
                <input
                  type="checkbox"
                  checked={Boolean(formData.preferences[pref.key])}
                  onChange={() => handlePrefChange(pref.key)}
                  className="h-4 w-4 accent-blue-600"
                />
              </label>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-5">
            {savedNotice ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                Profile preferences saved locally for this demo session.
              </span>
            ) : (
              <span className="text-xs text-slate-500">
                Changes persist locally in your browser during Phase 2.
              </span>
            )}

            <button
              type="submit"
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:from-blue-500 hover:to-violet-500"
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              <span>Save Settings</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
