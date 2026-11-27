import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, UserPlus } from 'lucide-react';
import Alert from './Alert';
import { useToast } from './Toast';
import { useAuth } from '../context/AuthContext';

export default function RegisterForm({
  onSuccess,
  onSwitchMode,
  nameInputRef,
  titleId = 'register-heading',
  glass = false,
}) {
  const { register } = useAuth();
  const { showToast } = useToast();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await register({ name, email, password });
      showToast({
        variant: 'success',
        title: 'Account ready',
        message: 'Welcome to UrjaSetu!',
      });
      onSuccess();
    } catch (err) {
      setError(
        err.response?.data?.message || 'Registration failed. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const inputClasses = glass
    ? 'w-full rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-400 focus:border-emerald-400/50 focus:outline-none focus:ring-2 focus:ring-emerald-400/50'
    : 'w-full rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none';

  return (
    <>
      <div className="mb-6">
        <h1
          id={titleId}
          className={`text-2xl font-bold text-white ${glass ? 'pr-10' : ''}`}
        >
          Create your operator account
        </h1>
        <p className="mt-1 text-sm text-slate-300">
          Register as a Grid Operator on UrjaSetu.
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
            htmlFor="name"
            className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-200"
          >
            Full Name
          </label>
          <input
            ref={nameInputRef}
            id="name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Aarav Sharma"
            className={inputClasses}
          />
        </div>

        <div>
          <label
            htmlFor="reg-email"
            className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-200"
          >
            Email
          </label>
          <input
            id="reg-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@techforce.dev"
            className={inputClasses}
          />
        </div>

        <div>
          <label
            htmlFor="reg-password"
            className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-200"
          >
            Password
          </label>
          <input
            id="reg-password"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 6 characters"
            className={inputClasses}
          />
        </div>

        <div>
          <label
            htmlFor="confirm-password"
            className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-200"
          >
            Confirm Password
          </label>
          <input
            id="confirm-password"
            type="password"
            required
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Re-enter password"
            className={inputClasses}
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <UserPlus className="h-4 w-4" />
          )}
          <span>{submitting ? 'Creating account...' : 'Create Account'}</span>
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-300">
        Already have an account?{' '}
        {onSwitchMode ? (
          <button
            type="button"
            onClick={() => onSwitchMode('login')}
            className="font-semibold text-indigo-300 hover:text-indigo-200"
          >
            Sign in
          </button>
        ) : (
          <Link
            to="/login"
            className="font-semibold text-indigo-300 hover:text-indigo-200"
          >
            Sign in
          </Link>
        )}
      </p>
    </>
  );
}
