import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Cpu,
  Database,
  Lock,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import api from '../api/axios';
import Navbar from '../components/Navbar';
import { useAuth } from '../context/AuthContext';

const PILLARS = [
  {
    icon: Lock,
    title: 'JWT & Role-Based Auth',
    description:
      'Bcrypt password hashing, stateless JWT bearer tokens, Axios interceptors, and protected React Router guards.',
  },
  {
    icon: Database,
    title: 'MongoDB Atlas & Mongoose',
    description:
      'Resilient database connector with bounded startup retries, clean schema validation, and one-command demo seeding.',
  },
  {
    icon: Sparkles,
    title: 'Modular Gemini AI Layer',
    description:
      'Server-side @google/genai wrapper with both plain-text and structured JSON helpers ready for any domain prompt.',
  },
];

export default function Landing() {
  const { isAuthenticated } = useAuth();
  const [health, setHealth] = useState(null);

  useEffect(() => {
    let active = true;
    api
      .get('/health')
      .then(({ data }) => {
        if (active) setHealth(data);
      })
      .catch(() => {
        if (active) setHealth({ status: 'offline' });
      });
    return () => {
      active = false;
    };
  }, []);

  const isHealthy = health?.status === 'ok';

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <Navbar />

      <main className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-24">
        <div className="mx-auto max-w-3xl text-center">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-slate-800 bg-slate-900/80 px-3.5 py-1.5 text-xs font-medium text-slate-300">
            <span
              className={`h-2 w-2 rounded-full ${
                isHealthy
                  ? 'bg-emerald-400'
                  : health?.status === 'offline'
                  ? 'bg-rose-400'
                  : 'bg-amber-400 animate-pulse'
              }`}
            />
            <span>
              {isHealthy
                ? `API Online • DB: ${health.database}`
                : health?.status === 'offline'
                ? 'Backend Offline (start server on port 5000)'
                : 'Checking API status...'}
            </span>
          </div>

          <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-6xl">
            Hackathon Base Stack for{' '}
            <span className="bg-gradient-to-r from-indigo-400 via-violet-400 to-cyan-400 bg-clip-text text-transparent">
              Team TechForce
            </span>
          </h1>

          <p className="mt-6 text-base leading-relaxed text-slate-400 sm:text-lg">
            A clean, domain-agnostic full-stack foundation built for Avishkaar
            Season 4. Authentication, MongoDB persistence, and the official
            Gemini SDK are pre-wired so domain features plug in immediately.
          </p>

          <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
            <Link
              to={isAuthenticated ? '/dashboard' : '/register'}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-500"
            >
              <span>{isAuthenticated ? 'Open Dashboard' : 'Create Account'}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/login"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900 px-6 py-3 text-sm font-semibold text-slate-200 transition hover:border-slate-700 hover:bg-slate-800"
            >
              <ShieldCheck className="h-4 w-4 text-indigo-400" />
              <span>Sign In</span>
            </Link>
          </div>
        </div>

        <section className="mt-20 grid gap-6 md:grid-cols-3">
          {PILLARS.map(({ icon: Icon, title, description }) => (
            <div
              key={title}
              className="rounded-2xl border border-slate-800/80 bg-slate-900/60 p-6 transition hover:border-indigo-500/40"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-indigo-500/20 bg-indigo-500/10 text-indigo-400">
                <Icon className="h-5 w-5" />
              </div>
              <h2 className="mt-4 text-lg font-semibold text-white">{title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">
                {description}
              </p>
            </div>
          ))}
        </section>

        <footer className="mt-20 flex flex-col items-center justify-between gap-4 border-t border-slate-800/80 pt-8 text-xs text-slate-500 sm:flex-row">
          <div className="flex items-center gap-2">
            <Cpu className="h-4 w-4 text-indigo-400" />
            <span>React + Vite + Tailwind • Express + MongoDB + @google/genai</span>
          </div>
          <span>Avishkaar Season 4 • Base Version v1.0</span>
        </footer>
      </main>
    </div>
  );
}
