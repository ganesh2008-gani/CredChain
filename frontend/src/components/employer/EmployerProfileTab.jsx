import { useEffect, useState } from 'react';
import { Briefcase, Building2, Save, UserCheck } from 'lucide-react';
import { updateEmployerProfile } from '../../services/apiClient.js';

export default function EmployerProfileTab({
  token,
  profile,
  loading,
  onProfileUpdated,
  onNotify,
}) {
  const [formData, setFormData] = useState({
    companyName: '',
    companyEmail: '',
    industry: '',
    companyAddress: '',
    recruiterName: '',
    recruiterTitle: '',
    recruiterPhone: '',
    notifyOnPendingUpdate: true,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!profile) return;
    setFormData({
      companyName: profile.companyName || '',
      companyEmail: profile.companyEmail || '',
      industry: profile.industry || '',
      companyAddress: profile.companyAddress || '',
      recruiterName: profile.recruiterName || '',
      recruiterTitle: profile.recruiterTitle || '',
      recruiterPhone: profile.recruiterPhone || '',
      notifyOnPendingUpdate: Boolean(profile.notifyOnPendingUpdate),
    });
  }, [profile]);

  if (loading && !profile) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500">
        Loading employer profile...
      </div>
    );
  }

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    if (
      !formData.companyName.trim() ||
      !formData.companyEmail.trim() ||
      !formData.recruiterName.trim()
    ) {
      setError('Company name, company email, and recruiter name are required.');
      return;
    }

    setSaving(true);
    try {
      const res = await updateEmployerProfile(token, formData);
      onProfileUpdated(res.profile);
      onNotify({
        type: 'success',
        message: 'Employer profile and account settings updated.',
      });
    } catch (err) {
      setError(err.message || 'Unable to update employer profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="mx-auto max-w-4xl space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-7">
        <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-violet-600 text-white">
            <Building2 className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-950">
              Company Information
            </h2>
            <p className="text-xs text-slate-500">
              Verified employer organization details
            </p>
          </div>
        </div>

        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Company Name *
            </label>
            <input
              type="text"
              required
              value={formData.companyName}
              onChange={(e) =>
                setFormData((p) => ({ ...p, companyName: e.target.value }))
              }
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Company Email *
            </label>
            <input
              type="email"
              required
              value={formData.companyEmail}
              onChange={(e) =>
                setFormData((p) => ({ ...p, companyEmail: e.target.value }))
              }
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Industry
            </label>
            <input
              type="text"
              value={formData.industry}
              onChange={(e) =>
                setFormData((p) => ({ ...p, industry: e.target.value }))
              }
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Company Address
            </label>
            <input
              type="text"
              value={formData.companyAddress}
              onChange={(e) =>
                setFormData((p) => ({ ...p, companyAddress: e.target.value }))
              }
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:bg-white focus:outline-none"
            />
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-7">
        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
          <UserCheck className="h-5 w-5 text-violet-600" aria-hidden="true" />
          <h2 className="text-base font-bold text-slate-950">
            Recruiter Information &amp; Account Settings
          </h2>
        </div>

        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Recruiter Name *
            </label>
            <input
              type="text"
              required
              value={formData.recruiterName}
              onChange={(e) =>
                setFormData((p) => ({ ...p, recruiterName: e.target.value }))
              }
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Recruiter Title
            </label>
            <input
              type="text"
              value={formData.recruiterTitle}
              onChange={(e) =>
                setFormData((p) => ({ ...p, recruiterTitle: e.target.value }))
              }
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Contact Phone
            </label>
            <input
              type="text"
              value={formData.recruiterPhone}
              onChange={(e) =>
                setFormData((p) => ({ ...p, recruiterPhone: e.target.value }))
              }
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Account Role &amp; Login Email
            </label>
            <div className="mt-1.5 flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2.5 text-xs text-slate-600">
              <Briefcase className="h-4 w-4 text-slate-500" aria-hidden="true" />
              <span className="truncate">{profile?.accountEmail}</span>
            </div>
          </div>
        </div>

        <label className="mt-5 flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 px-4 py-3 text-xs font-medium text-slate-700 hover:bg-slate-50">
          <span>Notify me when a pending candidate credential or consent updates</span>
          <input
            type="checkbox"
            checked={formData.notifyOnPendingUpdate}
            onChange={(e) =>
              setFormData((p) => ({
                ...p,
                notifyOnPendingUpdate: e.target.checked,
              }))
            }
            className="h-4 w-4 accent-blue-600"
          />
        </label>

        {error && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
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
            <span>{saving ? 'Saving...' : 'Save Employer Profile'}</span>
          </button>
        </div>
      </section>
    </form>
  );
}
