import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowUpRight,
  Database,
  Layers,
  Shield,
  Sparkles,
} from 'lucide-react';
import api from '../api/axios';
import Alert from '../components/Alert';
import StatCard from '../components/StatCard';
import { useAuth } from '../context/AuthContext';

const EXTENSION_SLOTS = [
  {
    title: 'Domain Models & Routes',
    path: 'server/models/ + server/routes/',
    description:
      'Add Mongoose schemas and Express routers once the problem statement is locked in.',
  },
  {
    title: 'Gemini AI Pipelines',
    path: 'server/services/gemini.service.js',
    description:
      'Call generateText or generateStructuredJSON with your domain-specific prompt and JSON schema.',
  },
  {
    title: 'Feature Views & Widgets',
    path: 'client/src/pages/ + client/src/components/',
    description:
      'Register new protected routes inside App.jsx and add links in Sidebar.jsx.',
  },
];

export default function Dashboard() {
  const { user } = useAuth();
  const [health, setHealth] = useState(null);
  const [aiStatus, setAiStatus] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    Promise.all([api.get('/health'), api.get('/ai/status')])
      .then(([healthRes, aiRes]) => {
        if (!active) return;
        setHealth(healthRes.data);
        setAiStatus(aiRes.data);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err.response?.data?.message ||
            'Could not reach backend telemetry endpoints.'
        );
      });

    return () => {
      active = false;
    };
  }, []);

  const dbConnected = health?.database === 'connected';
  const aiReady = aiStatus?.configured;

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Welcome, {user?.name || 'Builder'}
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            System telemetry and modular plug-in overview for Avishkaar Season 4.
          </p>
        </div>

        <Link
          to="/workspace"
          className="inline-flex items-center gap-2 self-start rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500"
        >
          <Sparkles className="h-4 w-4" />
          <span>Open AI Workspace</span>
          <ArrowUpRight className="h-4 w-4" />
        </Link>
      </div>

      <Alert variant="error" message={error} onDismiss={() => setError('')} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="API Gateway"
          value={health ? 'Online' : 'Checking...'}
          subtitle={
            health ? `Uptime: ${health.uptimeSeconds}s` : 'Polling /api/health'
          }
          icon={Activity}
          badge={health?.environment || 'pending'}
          badgeTone={health ? 'success' : 'neutral'}
        />
        <StatCard
          title="MongoDB Atlas"
          value={health?.database || 'Checking...'}
          subtitle="Mongoose primary connection"
          icon={Database}
          badge={dbConnected ? 'Healthy' : 'Check URI'}
          badgeTone={dbConnected ? 'success' : 'warning'}
        />
        <StatCard
          title="Gemini SDK"
          value={aiStatus ? (aiReady ? 'Configured' : 'Key Missing') : '...'}
          subtitle={aiStatus?.model || '@google/genai'}
          icon={Sparkles}
          badge={aiReady ? 'Ready' : 'Set GEMINI_API_KEY'}
          badgeTone={aiReady ? 'info' : 'warning'}
        />
        <StatCard
          title="Active Session"
          value={user?.role?.toUpperCase() || 'USER'}
          subtitle={user?.email}
          icon={Shield}
          badge="JWT Verified"
          badgeTone="success"
        />
      </div>

      <section className="rounded-2xl border border-slate-800/80 bg-slate-900/60 p-6">
        <div className="flex items-center gap-2.5">
          <Layers className="h-5 w-5 text-indigo-400" />
          <h2 className="text-lg font-semibold text-white">
            Ready-to-Plug Domain Slots
          </h2>
        </div>
        <p className="mt-1 text-sm text-slate-400">
          Drop your problem-statement entities and workflows directly into these
          extension points without touching core auth or layout code.
        </p>

        <div className="mt-5 grid gap-4 md:grid-cols-3">
          {EXTENSION_SLOTS.map((slot) => (
            <div
              key={slot.title}
              className="rounded-xl border border-slate-800 bg-slate-950/70 p-4"
            >
              <h3 className="text-sm font-semibold text-white">{slot.title}</h3>
              <p className="mt-1 font-mono text-xs text-indigo-300">{slot.path}</p>
              <p className="mt-2 text-xs leading-relaxed text-slate-400">
                {slot.description}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
