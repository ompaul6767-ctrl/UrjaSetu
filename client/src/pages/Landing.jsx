import { lazy, Suspense, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Cpu,
  ShieldCheck,
  Sparkles,
  SunMedium,
  Wind,
} from 'lucide-react';
import api from '../api/axios';
import Navbar from '../components/Navbar';
import AuthModal from '../components/AuthModal';
import { useAuth } from '../context/AuthContext';
import SparkleCursor from '../components/SparkleCursor';
import RenewableShowcase from '../components/RenewableShowcase';

// lazy-loaded so three.js doesn't block first paint
const Background3D = lazy(() => import('../components/Background3D'));

const HIGHLIGHTS = [
  {
    icon: SunMedium,
    title: 'Multi-Source Telemetry',
    description:
      'Consolidates Solar, Wind, Hydro, Biomass, and Geothermal generation units into a single 24-hour control room curve.',
  },
  {
    icon: Wind,
    title: 'Live Open-Meteo Physics',
    description:
      'Pulls real-time shortwave irradiance & 10m wind speeds per plant coordinates with diurnal fallback.',
  },
  {
    icon: Sparkles,
    title: 'Gemini AI Grid Copilot',
    description:
      'Delivers structured dispatch recommendations, CO₂ impact estimates, and 1-click alert root-cause diagnosis.',
  },
];

export default function Landing() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [auth, setAuth] = useState({ open: false, mode: 'login' });
  const [health, setHealth] = useState(null);

  const openAuth = (mode) => {
    if (mode === 'login' && isAuthenticated) {
      navigate('/dashboard');
      return;
    }
    setAuth({ open: true, mode });
  };

  useEffect(() => {
    let active = true;
    const checkHealth = async () => {
      try {
        const { data } = await api.get('/health');
        if (active) setHealth(data);
      } catch {
        // Retry once after 3s in case Render free instance is waking from cold start
        setTimeout(async () => {
          if (!active) return;
          try {
            const { data } = await api.get('/health');
            if (active) setHealth(data);
          } catch {
            if (active) setHealth({ status: 'offline' });
          }
        }, 3000);
      }
    };
    checkHealth();
    return () => {
      active = false;
    };
  }, []);

  const isHealthy = health?.status === 'ok';

  return (
    <div className="relative min-h-screen text-slate-100">
      <Suspense fallback={null}>
        <Background3D />
      </Suspense>
      <SparkleCursor />
      <Navbar
        onSignInClick={() => openAuth('login')}
        onGetStartedClick={() => openAuth('register')}
      />
       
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
                ? `Grid Telemetry API Online • DB: ${health.database}`
                : health?.status === 'offline'
                ? import.meta.env.PROD
                  ? 'Backend Offline — set VITE_API_URL to your Render API'
                  : 'Backend Offline (start server on port 5000)'
                : 'Checking Grid API status...'}
            </span>
          </div>

          <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-6xl">
            <span className="bg-gradient-to-r from-emerald-400 via-cyan-400 to-amber-400 bg-clip-text text-transparent">
              UrjaSetu
            </span>{' '}
            Multi-Source Grid Monitor
          </h1>

          <p className="mt-6 text-base leading-relaxed text-slate-400 sm:text-lg">
            Centralized visibility across Solar, Wind, Hydro, Biomass, and
            Geothermal assets with live weather-driven generation modeling,
            grid balance analytics, anomaly detection, and AI-assisted dispatch.
          </p>

          <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => openAuth('login')}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-600/25 transition hover:bg-emerald-500"
            >
              <Activity className="h-4 w-4" />
              <span>{isAuthenticated ? 'Open Control Room' : 'Enter Control Room'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => openAuth('register')}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900 px-6 py-3 text-sm font-semibold text-slate-200 transition hover:border-slate-700 hover:bg-slate-800"
            >
              <ShieldCheck className="h-4 w-4 text-cyan-400" />
              <span>Operator Sign Up</span>
            </button>
          </div>
        </div>

        <section className="mt-20 grid gap-6 md:grid-cols-3">
          {HIGHLIGHTS.map(({ icon: Icon, title, description }) => (
            <div
              key={title}
              className="rounded-2xl border border-slate-800/80 bg-slate-900/60 p-6 transition hover:border-emerald-500/40"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-emerald-500/20 bg-emerald-500/10 text-emerald-400">
                <Icon className="h-5 w-5" />
              </div>
              <h2 className="mt-4 text-lg font-semibold text-white">{title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">
                {description}
              </p>
            </div>
          ))}
        </section>

        <RenewableShowcase />

        <footer className="mt-24 border-t border-slate-800/80 pt-8 text-xs text-slate-500">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2.5">
              <Cpu className="h-4 w-4 text-emerald-400" />
              <span className="font-medium text-slate-300">
                UrjaSetu Energy Systems
              </span>
              <span className="hidden text-slate-700 sm:inline">|</span>
              <span className="hidden sm:inline">
                Integrated Multi-Source Renewable Grid Telemetry
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-slate-500">
              <span>Solar • Wind • Hydro • Biomass • Geothermal</span>
              <span>© {new Date().getFullYear()} UrjaSetu</span>
            </div>
          </div>
        </footer>
      </main>
      <AuthModal
        open={auth.open}
        onClose={() => setAuth((current) => ({ ...current, open: false }))}
        initialMode={auth.mode}
      />
    </div>
  );
}
