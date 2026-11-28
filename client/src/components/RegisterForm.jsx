
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Loader2, UserPlus, Eye, EyeOff, ChevronDown } from 'lucide-react';
import Alert from './Alert';
import { useAuth } from '../context/AuthContext';
import { useToast } from './Toast';

export default function RegisterForm({ onSuccess, onSwitchMode }) {
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [roleOpen, setRoleOpen] = useState(false);
  const [activeRoleIndex, setActiveRoleIndex] = useState(0);
  const roleDropdownRef = useRef(null);

  const roles = [
    { value: 'operator', label: 'Grid Operator' },
    { value: 'manager', label: 'Plant Manager' },
  ];

  useEffect(() => {
    const handleOutsidePointerDown = (event) => {
      if (!roleDropdownRef.current?.contains(event.target)) {
        setRoleOpen(false);
      }
    };

    document.addEventListener('pointerdown', handleOutsidePointerDown);
    return () =>
      document.removeEventListener('pointerdown', handleOutsidePointerDown);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    if (!['operator', 'manager'].includes(role)) {
      setError('Please select a valid role.');
      return;
    }

    setSubmitting(true);

    try {
      await register({
        name: name.trim(),
        email: email.trim(),
        password,
        role,
      });

      showToast({
        variant: 'success',
        title: 'Account ready',
        message: 'Welcome to UrjaSetu!',
      });

      if (onSuccess) {
        onSuccess();
      } else {
        navigate('/dashboard', { replace: true });
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Registration failed. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    'w-full rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-400 focus:border-emerald-400/60 focus:outline-none focus:ring-2 focus:ring-emerald-400/30';
  const roleInputClass = inputClass.replace(
    'border-white/10',
    'border-emerald-500/30'
  );

  const labelClass =
    'mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-300';

  const openRoleDropdown = () => {
    const selectedIndex = roles.findIndex((option) => option.value === role);
    setActiveRoleIndex(selectedIndex >= 0 ? selectedIndex : 0);
    setRoleOpen(true);
  };

  const selectRole = (index) => {
    setRole(roles[index].value);
    setActiveRoleIndex(index);
    setRoleOpen(false);
  };

  const handleRoleKeyDown = (event) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!roleOpen) {
        openRoleDropdown();
        return;
      }

      const direction = event.key === 'ArrowDown' ? 1 : -1;
      setActiveRoleIndex(
        (currentIndex) => (currentIndex + direction + roles.length) % roles.length
      );
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (roleOpen) {
        selectRole(activeRoleIndex);
      } else {
        openRoleDropdown();
      }
    } else if (event.key === 'Escape' && roleOpen) {
      event.preventDefault();
      setRoleOpen(false);
    } else if (event.key === 'Home' && roleOpen) {
      event.preventDefault();
      setActiveRoleIndex(0);
    } else if (event.key === 'End' && roleOpen) {
      event.preventDefault();
      setActiveRoleIndex(roles.length - 1);
    }
  };

  return (
    <div>
      <div className="mb-6">
        <h1 id="auth-title" className="text-2xl font-bold text-white">
          Create your account
        </h1>

        <p className="mt-1 text-sm text-slate-400">
          Register as a Grid Operator or Plant Manager on UrjaSetu.
        </p>
      </div>

      <Alert
        variant="error"
        message={error}
        onDismiss={() => setError('')}
        className="mb-5"
      />

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Full Name */}
        <div>
          <label htmlFor="name" className={labelClass}>
            Full Name
          </label>

          <input
            id="name"
            type="text"
            required
            minLength={2}
            maxLength={80}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your full name"
            className={inputClass}
          />
        </div>

        {/* Email */}
        <div>
          <label htmlFor="reg-email" className={labelClass}>
            Email
          </label>

          <input
            id="reg-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className={inputClass}
          />
        </div>

        {/* Password */}
        <div>
          <label htmlFor="reg-password" className={labelClass}>
            Password
          </label>

          <div className="relative">
            <input
              id="reg-password"
              type={showPassword ? 'text' : 'password'}
              required
              minLength={8}
              maxLength={128}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters"
              className={`${inputClass} pr-12`}
            />

            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute inset-y-0 right-3 flex items-center text-slate-400 hover:text-white"
            >
              {showPassword ? (
                <EyeOff className="h-5 w-5" />
              ) : (
                <Eye className="h-5 w-5" />
              )}
            </button>
          </div>
        </div>

        {/* Confirm Password */}
        <div>
          <label htmlFor="confirm-password" className={labelClass}>
            Confirm Password
          </label>

          <input
            id="confirm-password"
            type="password"
            required
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Re-enter password"
            className={inputClass}
          />
        </div>

        {/* Role Selection */}
        <div>
          <label id="reg-role-label" htmlFor="reg-role" className={labelClass}>
            Select Role
          </label>

          <div ref={roleDropdownRef} className="relative">
            <button
              id="reg-role"
              type="button"
              name="role"
              role="combobox"
              aria-labelledby="reg-role-label"
              aria-haspopup="listbox"
              aria-expanded={roleOpen}
              aria-controls="reg-role-options"
              aria-activedescendant={
                roleOpen ? `reg-role-option-${activeRoleIndex}` : undefined
              }
              aria-required="true"
              onClick={() => (roleOpen ? setRoleOpen(false) : openRoleDropdown())}
              onKeyDown={handleRoleKeyDown}
              className={`${roleInputClass} flex items-center justify-between text-left focus:border-emerald-400/60 focus:ring-emerald-400/30`}
              onBlur={(event) => {
                if (!roleDropdownRef.current?.contains(event.relatedTarget)) {
                  setRoleOpen(false);
                }
              }}
            >
              <span className={role ? 'text-white' : 'text-slate-400'}>
                {roles.find((option) => option.value === role)?.label ||
                  'Select a role'}
              </span>
              <ChevronDown
                aria-hidden="true"
                className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 ${
                  roleOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            <ul
              id="reg-role-options"
              role="listbox"
              aria-labelledby="reg-role-label"
              aria-hidden={!roleOpen}
              className={`absolute left-0 right-0 z-20 mt-2 overflow-hidden rounded-xl border border-white/10 bg-slate-950/95 p-1.5 text-sm text-white shadow-xl shadow-black/40 backdrop-blur-xl transition-all duration-150 ease-out ${
                roleOpen
                  ? 'visible translate-y-0 opacity-100'
                  : 'invisible -translate-y-1 opacity-0'
              }`}
            >
              {roles.map((option, index) => (
                <li
                  key={option.value}
                  id={`reg-role-option-${index}`}
                  role="option"
                  aria-selected={role === option.value}
                  onMouseEnter={() => setActiveRoleIndex(index)}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => selectRole(index)}
                  className={`cursor-pointer rounded-lg px-3 py-2.5 transition-colors ${
                    activeRoleIndex === index
                      ? 'bg-emerald-500/15 text-emerald-300'
                      : 'text-white hover:bg-emerald-500/15 hover:text-emerald-300'
                  }`}
                >
                  {option.label}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Submit */}
        <button
          type="submit"
          disabled={submitting}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <UserPlus className="h-4 w-4" />
          )}

          <span>
            {submitting ? 'Creating account...' : 'Create Account'}
          </span>
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-400">
        Already have an account?{' '}

        {onSwitchMode ? (
          <button
            type="button"
            onClick={() => onSwitchMode('login')}
            className="font-semibold text-emerald-400 hover:text-emerald-300"
          >
            Sign in
          </button>
        ) : (
          <Link
            to="/login"
            className="font-semibold text-emerald-400 hover:text-emerald-300"
          >
            Sign in
          </Link>
        )}
      </p>
    </div>
  );
}
