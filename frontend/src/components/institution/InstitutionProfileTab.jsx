import { useEffect, useState } from 'react';
import { Building2, Save, ShieldCheck, UserCheck } from 'lucide-react';
import { updateInstitutionProfile } from '../../services/apiClient.js';

export default function InstitutionProfileTab({
  token,
  profile,
  loading,
  onProfileUpdated,
  onNotify,
}) {
  const [formData, setFormData] = useState({
    name: '',
    logoUrl: '',
    address: '',
    officialEmail: '',
    accreditationInfo: '',
    adminName: '',
    adminTitle: '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!profile) return;
    setFormData({
      name: profile.name || '',
      logoUrl: profile.logoUrl || '',
      address: profile.address || '',
      officialEmail: profile.officialEmail || '',
      accreditationInfo: profile.accreditationInfo || '',
      adminName: profile.administrator?.fullName || '',
      adminTitle: profile.administrator?.title || '',
    });
  }, [profile]);

  if (loading && !profile) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500">
        Loading institution profile...
      </div>
    );
  }

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    if (
      !formData.name.trim() ||
      !formData.officialEmail.trim() ||
      !formData.adminName.trim()
    ) {
      setError('Institution name, official email, and administrator name are required.');
      return;
    }

    setSaving(true);
    try {
      const res = await updateInstitutionProfile(token, formData);
      onProfileUpdated(res.profile);
      onNotify({
        type: 'success',
        message: 'Institution profile and administrator settings saved.',
      });
    } catch (err) {
      setError(err.message || 'Unable to update institution profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="mx-auto max-w-4xl space-y-6">
      {/* Institution Metadata */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-5">
          <div className="flex items-center gap-3">
            {formData.logoUrl ? (
              <img
                src={formData.logoUrl}
                alt="Institution logo preview"
                className="h-12 w-12 rounded-xl border border-slate-200 object-contain p-1"
              />
            ) : (
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-violet-600 text-white">
                <Building2 className="h-6 w-6" aria-hidden="true" />
              </div>
            )}
            <div>
              <h2 className="text-base font-bold text-slate-950">
                Institution Profile &amp; Accreditation
              </h2>
              <p className="text-xs text-slate-500">
                Institution Code:{' '}
                <span className="font-mono font-semibold text-blue-700">
                  {profile?.code || 'N/A'}
                </span>
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Authorized Issuer Account
          </span>
        </div>

        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Institution Name *
            </label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={(e) => setFormData((p) => ({ ...p, name: e.target.value }))}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Official Email *
            </label>
            <input
              type="email"
              required
              value={formData.officialEmail}
              onChange={(e) =>
                setFormData((p) => ({ ...p, officialEmail: e.target.value }))
              }
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700">
              Institution Logo URL (Optional)
            </label>
            <input
              type="url"
              value={formData.logoUrl}
              onChange={(e) =>
                setFormData((p) => ({ ...p, logoUrl: e.target.value }))
              }
              placeholder="https://example.edu/logo.png"
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700">
              Campus / Registrar Address
            </label>
            <input
              type="text"
              value={formData.address}
              onChange={(e) =>
                setFormData((p) => ({ ...p, address: e.target.value }))
              }
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700">
              Accreditation Information
            </label>
            <textarea
              rows={2}
              value={formData.accreditationInfo}
              onChange={(e) =>
                setFormData((p) => ({ ...p, accreditationInfo: e.target.value }))
              }
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:bg-white focus:outline-none"
            />
          </div>
        </div>
      </section>

      {/* Authorized Administrator & Account Settings */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-7">
        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
          <UserCheck className="h-5 w-5 text-violet-600" aria-hidden="true" />
          <h2 className="text-base font-bold text-slate-950">
            Authorized Administrator &amp; Account Settings
          </h2>
        </div>

        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Administrator Full Name *
            </label>
            <input
              type="text"
              required
              value={formData.adminName}
              onChange={(e) =>
                setFormData((p) => ({ ...p, adminName: e.target.value }))
              }
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Official Title / Designation
            </label>
            <input
              type="text"
              value={formData.adminTitle}
              onChange={(e) =>
                setFormData((p) => ({ ...p, adminTitle: e.target.value }))
              }
              placeholder="e.g. Chief University Registrar"
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Administrator Login Email
            </label>
            <input
              type="email"
              disabled
              value={profile?.administrator?.email || ''}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2.5 text-sm text-slate-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Access Role
            </label>
            <input
              type="text"
              disabled
              value={profile?.administrator?.role || 'institution'}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2.5 font-mono text-sm uppercase text-slate-500"
            />
          </div>
        </div>

        {error && (
          <div className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
            {error}
          </div>
        )}

        <div className="mt-6 flex justify-end border-t border-slate-100 pt-5">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-6 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:from-blue-500 hover:to-violet-500 disabled:opacity-60"
          >
            <Save className="h-4 w-4" aria-hidden="true" />
            <span>{saving ? 'Saving Profile...' : 'Save Institution Profile'}</span>
          </button>
        </div>
      </section>
    </form>
  );
}
