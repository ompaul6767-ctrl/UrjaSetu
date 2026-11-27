import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Loader2, LogIn, ShieldCheck, Wrench } from 'lucide-react';
import Alert from '../components/Alert';
import Navbar from '../components/Navbar';
import { useToast } from '../components/Toast';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const destination = location.state?.from?.pathname || '/dashboard';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      await login({ email, password });
      showToast({
        variant: 'success',
        title: 'Control Room Access Granted',
        message: 'Signed in successfully.',
      });
      navigate(destination, { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to sign in. Check your credentials.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const fillCredentials = (demoEmail, demoPassword) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError('');
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <Navbar />
      <div className="mx-auto flex max-w-md flex-col justify-center px-4 py-14 sm:px-6">
        <div className="rounded-2xl border border-slate-800/80 bg-slate-900/70 p-7 shadow-xl">
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-white">Sign in to UrjaSetu</h1>
            <p className="mt-1 text-sm text-slate-400">
              Monitor live renewable plants, alerts, and AI dispatch.
            </p>
          </div>

          <Alert
            variant="error"
            message={error}
            onDismiss={() => setError('')}
            className="mb-5"
          />

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="email"
                className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-300"
              >
                Email
              </label>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="operator@techforce.dev"
                className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-300"
              >
                Password
              </label>
              <input
                id="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <LogIn className="h-4 w-4" />
              )}
              <span>{submitting ? 'Signing in...' : 'Sign In'}</span>
            </button>
          </form>

          <div className="mt-5 border-t border-slate-800 pt-4">
            <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              1-Click Judge Demo Accounts
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() =>
                  fillCredentials('operator@techforce.dev', 'Operator@1234')
                }
                className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs font-medium text-cyan-300 transition hover:border-cyan-500/40 hover:bg-cyan-500/10"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>Grid Operator</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  fillCredentials('manager@techforce.dev', 'Manager@1234')
                }
                className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs font-medium text-amber-300 transition hover:border-amber-500/40 hover:bg-amber-500/10"
              >
                <Wrench className="h-3.5 w-3.5" />
                <span>Plant Manager</span>
              </button>
            </div>
          </div>

          <p className="mt-6 text-center text-sm text-slate-400">
            Need an operator account?{' '}
            <Link
              to="/register"
              className="font-semibold text-emerald-400 hover:text-emerald-300"
            >
              Register here
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
