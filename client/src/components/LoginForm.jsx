import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, LogIn, ShieldCheck, Wrench } from 'lucide-react';
import Alert from './Alert';
import { useToast } from './Toast';
import { useAuth } from '../context/AuthContext';

export default function LoginForm({
  onSuccess,
  onSwitchMode,
  emailInputRef,
  titleId = 'login-heading',
  glass = false,
}) {
  const { login } = useAuth();
  const { showToast } = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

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
      onSuccess();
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

  const inputClasses = glass
    ? 'w-full rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-400 focus:border-emerald-400/50 focus:outline-none focus:ring-2 focus:ring-emerald-400/50'
    : 'w-full rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none';
  const demoClasses = glass
    ? 'flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium transition hover:bg-white/10'
    : 'flex items-center justify-center gap-1.5 rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs font-medium transition';

  return (
    <>
      <div className="mb-6">
        <h1
          id={titleId}
          className={`text-2xl font-bold text-white ${glass ? 'pr-10' : ''}`}
        >
          Sign in to UrjaSetu
        </h1>
        <p className="mt-1 text-sm text-slate-300">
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
            className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-200"
          >
            Email
          </label>
          <input
            ref={emailInputRef}
            id="email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="operator@techforce.dev"
            className={inputClasses}
          />
        </div>

        <div>
          <label
            htmlFor="password"
            className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-200"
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
            className={inputClasses}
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

      <div className={`mt-5 border-t pt-4 ${glass ? 'border-white/10' : 'border-slate-800'}`}>
        <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-300">
          1-Click Judge Demo Accounts
        </p>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => fillCredentials('operator@techforce.dev', 'Operator@1234')}
            className={`${demoClasses} text-cyan-300 hover:border-cyan-500/40 hover:bg-cyan-500/10`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Grid Operator</span>
          </button>

          <button
            type="button"
            onClick={() => fillCredentials('manager@techforce.dev', 'Manager@1234')}
            className={`${demoClasses} text-amber-300 hover:border-amber-500/40 hover:bg-amber-500/10`}
          >
            <Wrench className="h-3.5 w-3.5" />
            <span>Plant Manager</span>
          </button>
        </div>
      </div>

      <p className="mt-6 text-center text-sm text-slate-300">
        Need an operator account?{' '}
        {onSwitchMode ? (
          <button
            type="button"
            onClick={() => onSwitchMode('register')}
            className="font-semibold text-emerald-400 hover:text-emerald-300"
          >
            Register here
          </button>
        ) : (
          <Link
            to="/register"
            className="font-semibold text-emerald-400 hover:text-emerald-300"
          >
            Register here
          </Link>
        )}
      </p>
    </>
  );
}
