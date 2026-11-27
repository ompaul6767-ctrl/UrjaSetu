import { useState } from 'react';
import { Loader2, Save, Server, UserCheck } from 'lucide-react';
import Alert from '../components/Alert';
import { useToast } from '../components/Toast';
import { useAuth } from '../context/AuthContext';

export default function Settings() {
  const { user, updateUser } = useAuth();
  const { showToast } = useToast();

  const [name, setName] = useState(user?.name || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const apiBaseUrl =
    import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);

    try {
      await updateUser({ name });
      showToast({
        variant: 'success',
        title: 'Profile updated',
        message: 'Your display name has been saved.',
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to update profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white">Settings</h1>
        <p className="mt-1 text-sm text-slate-400">
          Manage your account profile and inspect runtime environment metadata.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-800/80 bg-slate-900/60 p-6">
          <div className="flex items-center gap-2">
            <UserCheck className="h-5 w-5 text-indigo-400" />
            <h2 className="text-base font-semibold text-white">
              Account Profile
            </h2>
          </div>

          <Alert
            variant="error"
            message={error}
            onDismiss={() => setError('')}
            className="mt-4"
          />

          <form onSubmit={handleSave} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="settings-name"
                className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-300"
              >
                Display Name
              </label>
              <input
                id="settings-name"
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-300">
                Email Address
              </label>
              <input
                type="email"
                disabled
                value={user?.email || ''}
                className="w-full cursor-not-allowed rounded-xl border border-slate-800/70 bg-slate-950/60 px-3.5 py-2.5 text-sm text-slate-400"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-60"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              <span>{saving ? 'Saving...' : 'Save Changes'}</span>
            </button>
          </form>
        </section>

        <section className="rounded-2xl border border-slate-800/80 bg-slate-900/60 p-6">
          <div className="flex items-center gap-2">
            <Server className="h-5 w-5 text-indigo-400" />
            <h2 className="text-base font-semibold text-white">
              Environment & Session Info
            </h2>
          </div>

          <dl className="mt-5 space-y-3 text-sm">
            <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/70 px-4 py-3">
              <dt className="text-slate-400">User ID</dt>
              <dd className="font-mono text-xs text-slate-200">{user?.id}</dd>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/70 px-4 py-3">
              <dt className="text-slate-400">Role</dt>
              <dd className="rounded-md bg-indigo-500/15 px-2.5 py-0.5 text-xs font-semibold uppercase text-indigo-300">
                {user?.role}
              </dd>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/70 px-4 py-3">
              <dt className="text-slate-400">Member Since</dt>
              <dd className="text-slate-200">
                {user?.createdAt
                  ? new Date(user.createdAt).toLocaleDateString()
                  : 'N/A'}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/70 px-4 py-3">
              <dt className="shrink-0 text-slate-400">API Base URL</dt>
              <dd className="truncate font-mono text-xs text-indigo-300">
                {apiBaseUrl}
              </dd>
            </div>
          </dl>
        </section>
      </div>
    </div>
  );
}
