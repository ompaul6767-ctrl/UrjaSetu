import { Link, useNavigate } from 'react-router-dom';
import { Activity, LogOut, Menu, User as UserIcon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Navbar({
  onToggleSidebar,
  showSidebarToggle = false,
  onSignInClick,
  onGetStartedClick,
}) {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-slate-950/85 backdrop-blur-md">
      <div className="flex h-16 w-full max-w-none items-center justify-between px-4 sm:px-6 lg:px-10">
        <div className="flex items-center gap-3">
          {showSidebarToggle && (
            <button
              type="button"
              onClick={onToggleSidebar}
              className="rounded-lg border border-slate-800 p-2 text-slate-300 transition hover:bg-slate-900 hover:text-white lg:hidden"
              aria-label="Toggle navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
          )}
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-lg shadow-emerald-600/25">
              <Activity className="h-5 w-5" />
            </div>
            <div>
              <span className="text-sm font-bold tracking-tight text-white">
                UrjaSetu
              </span>
              <span className="block text-[11px] font-medium text-slate-400">
                Renewable Grid Operations
              </span>
            </div>
          </Link>
        </div>

        <nav className="flex items-center gap-3">
          {isAuthenticated ? (
            <>
              <div className="hidden items-center gap-2 rounded-full border border-slate-800 bg-slate-900/90 px-3 py-1.5 text-xs text-slate-300 sm:flex">
                <UserIcon className="h-3.5 w-3.5 text-emerald-400" />
                <span className="font-medium text-white">{user?.name}</span>
                <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-emerald-300">
                  {user?.role}
                </span>
              </div>
              <Link
                to="/dashboard"
                className="hidden rounded-lg px-3 py-1.5 text-sm font-medium text-slate-300 transition hover:bg-slate-900 hover:text-white sm:inline-flex"
              >
                Control Room
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-sm font-medium text-slate-200 transition hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-200"
              >
                <LogOut className="h-4 w-4" />
                <span>Logout</span>
              </button>
            </>
          ) : (
            <>
              {onSignInClick ? (
                <button
                  type="button"
                  onClick={onSignInClick}
                  className="rounded-lg px-3 py-1.5 text-sm font-medium text-slate-300 transition hover:bg-slate-900 hover:text-white"
                >
                  Sign In
                </button>
              ) : (
                <Link
                  to="/login"
                  className="rounded-lg px-3 py-1.5 text-sm font-medium text-slate-300 transition hover:bg-slate-900 hover:text-white"
                >
                  Sign In
                </Link>
              )}
              {onGetStartedClick ? (
                <button
                  type="button"
                  onClick={onGetStartedClick}
                  className="rounded-lg bg-emerald-600 px-4 py-1.5 text-sm font-semibold text-white transition hover:bg-emerald-500"
                >
                  Get Started
                </button>
              ) : (
                <Link
                  to="/register"
                  className="rounded-lg bg-emerald-600 px-4 py-1.5 text-sm font-semibold text-white transition hover:bg-emerald-500"
                >
                  Get Started
                </Link>
              )}
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
