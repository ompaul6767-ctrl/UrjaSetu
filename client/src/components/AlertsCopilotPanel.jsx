import { useState } from 'react';
import {
  AlertTriangle,
  Bot,
  Check,
  CheckCheck,
  Loader2,
  Send,
  Sparkles,
} from 'lucide-react';
import api from '../api/axios';
import { SEVERITY_META } from '../utils/energyTheme';
import { useToast } from './Toast';

const QUICK_QUESTIONS = [
  'Why did solar output drop?',
  'Which source is most efficient right now?',
  'How should we balance load for the next 2 hours?',
];

export default function AlertsCopilotPanel({
  alerts = [],
  onAlertsUpdated,
}) {
  const { showToast } = useToast();

  const [diagnosingId, setDiagnosingId] = useState(null);
  const [updatingAlertId, setUpdatingAlertId] = useState(null);

  const [analyzingGrid, setAnalyzingGrid] = useState(false);
  const [gridAnalysis, setGridAnalysis] = useState(null);

  const [question, setQuestion] = useState('');
  const [asking, setAsking] = useState(false);
  const [qaAnswer, setQaAnswer] = useState('');

  const handleUpdateAlert = async (alertId, status) => {
    setUpdatingAlertId(alertId);
    try {
      await api.patch(`/alerts/${alertId}`, { status });
      showToast({
        variant: 'success',
        title: `Alert ${status}`,
        message: 'Operational alert feed updated.',
      });
      onAlertsUpdated?.();
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Update failed',
        message: err.response?.data?.message || 'Could not update alert.',
      });
    } finally {
      setUpdatingAlertId(null);
    }
  };

  const handleDiagnoseAlert = async (alertId) => {
    setDiagnosingId(alertId);
    try {
      await api.post(`/alerts/${alertId}/diagnose`);
      showToast({
        variant: 'info',
        title: 'Gemini Diagnosis Ready',
        message: 'Root-cause analysis attached to alert.',
      });
      onAlertsUpdated?.();
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'AI Diagnosis Unavailable',
        message:
          err.response?.data?.message ||
          'Check GEMINI_API_KEY in server/.env.',
      });
    } finally {
      setDiagnosingId(null);
    }
  };

  const handleAnalyzeGrid = async () => {
    setAnalyzingGrid(true);
    try {
      const { data } = await api.post('/ai/analyze-grid');
      setGridAnalysis(data.analysis);
      showToast({
        variant: 'success',
        title: 'Grid Analysis Complete',
        message: `Optimization Score: ${data.analysis?.optimizationScore ?? '--'}/100`,
      });
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Gemini Analysis Failed',
        message:
          err.response?.data?.message ||
          'Ensure GEMINI_API_KEY is configured in server/.env.',
      });
    } finally {
      setAnalyzingGrid(false);
    }
  };

  const handleAsk = async (customQuestion) => {
    const q = (customQuestion ?? question).trim();
    if (!q) return;
    if (customQuestion) setQuestion(customQuestion);

    setAsking(true);
    try {
      const { data } = await api.post('/ai/ask', { question: q });
      setQaAnswer(data.answer);
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Copilot Unavailable',
        message:
          err.response?.data?.message ||
          'Ensure GEMINI_API_KEY is configured in server/.env.',
      });
    } finally {
      setAsking(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Live Operational Alerts Feed */}
      <section className="rounded-2xl border border-slate-800/80 bg-slate-900/70 p-5 lg:col-span-6">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-amber-400" />
            <div>
              <h2 className="text-base font-semibold text-white">
                Operational Alerts & Anomaly Feed
              </h2>
              <p className="text-xs text-slate-400">
                Real-time fault detection with 1-click Gemini root-cause diagnosis
              </p>
            </div>
          </div>
          <span className="rounded-full border border-slate-700 bg-slate-950 px-2.5 py-0.5 text-xs font-mono text-slate-300">
            {alerts.filter((a) => a.status !== 'resolved').length} open
          </span>
        </div>

        <div className="mt-4 max-h-[470px] space-y-3 overflow-y-auto pr-1">
          {alerts.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-800 p-8 text-center text-sm text-slate-500">
              No operational alerts recorded. Grid operating nominally.
            </div>
          ) : (
            alerts.map((alert) => {
              const sevClass =
                SEVERITY_META[alert.severity] || SEVERITY_META.info;
              const isResolved = alert.status === 'resolved';
              return (
                <div
                  key={alert.id}
                  className={`rounded-xl border p-4 transition ${
                    isResolved
                      ? 'border-slate-800/60 bg-slate-950/40 opacity-65'
                      : 'border-slate-800 bg-slate-950/80'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase ${sevClass}`}
                      >
                        {alert.severity}
                      </span>
                      <span className="text-xs font-medium text-slate-400">
                        {alert.sourceId?.name || 'Grid Unit'}
                      </span>
                    </div>
                    <span className="text-[11px] uppercase tracking-wider text-slate-500">
                      {alert.status}
                    </span>
                  </div>

                  <h3 className="mt-2 text-sm font-semibold text-white">
                    {alert.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">
                    {alert.description}
                  </p>

                  {alert.aiDiagnosis && (
                    <div className="mt-3 rounded-lg border border-indigo-500/30 bg-indigo-500/10 p-3 text-xs leading-relaxed text-indigo-100">
                      <p className="mb-1 flex items-center gap-1.5 font-semibold text-indigo-300">
                        <Sparkles className="h-3.5 w-3.5" />
                        <span>Gemini AI Diagnosis</span>
                      </p>
                      <p className="whitespace-pre-line">{alert.aiDiagnosis}</p>
                    </div>
                  )}

                  {!isResolved && (
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={diagnosingId === alert.id}
                        onClick={() => handleDiagnoseAlert(alert.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-500/40 bg-indigo-500/15 px-2.5 py-1 text-xs font-medium text-indigo-200 transition hover:bg-indigo-500/25 disabled:opacity-60"
                      >
                        {diagnosingId === alert.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Sparkles className="h-3.5 w-3.5" />
                        )}
                        <span>Diagnose with Gemini AI</span>
                      </button>

                      {alert.status === 'active' && (
                        <button
                          type="button"
                          disabled={updatingAlertId === alert.id}
                          onClick={() =>
                            handleUpdateAlert(alert.id, 'acknowledged')
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs font-medium text-slate-300 hover:bg-slate-800"
                        >
                          <Check className="h-3.5 w-3.5" />
                          <span>Acknowledge</span>
                        </button>
                      )}

                      <button
                        type="button"
                        disabled={updatingAlertId === alert.id}
                        onClick={() => handleUpdateAlert(alert.id, 'resolved')}
                        className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-300 hover:bg-emerald-500/20"
                      >
                        <CheckCheck className="h-3.5 w-3.5" />
                        <span>Resolve</span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* AI Grid Operations Copilot */}
      <section className="flex flex-col justify-between rounded-2xl border border-slate-800/80 bg-slate-900/70 p-5 lg:col-span-6">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-indigo-500/30 bg-indigo-500/15 text-indigo-300">
                <Bot className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-white">
                  AI Grid Operations Copilot
                </h2>
                <p className="text-xs text-slate-400">
                  Powered by server-side @google/genai grounded in live MongoDB telemetry
                </p>
              </div>
            </div>

            <button
              type="button"
              disabled={analyzingGrid}
              onClick={handleAnalyzeGrid}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-lg shadow-indigo-600/20 transition hover:bg-indigo-500 disabled:opacity-60"
            >
              {analyzingGrid ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              <span>{analyzingGrid ? 'Analyzing...' : 'Analyze Live Grid'}</span>
            </button>
          </div>

          {gridAnalysis ? (
            <div className="mt-4 space-y-3 rounded-xl border border-slate-800 bg-slate-950/80 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-indigo-300">
                    Structured Dispatch Report
                  </span>
                  {gridAnalysis.factCheck?.verified && (
                    <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-300">
                      Totals Verified
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-3 text-xs">
                  <span className="rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-0.5 font-mono text-emerald-300">
                    Score: {gridAnalysis.optimizationScore}/100
                  </span>
                  <span className="font-mono text-slate-300">
                    CO₂ Saved: {gridAnalysis.estimatedCO2SavedTons} t/day
                  </span>
                </div>
              </div>

              <div>
                <p className="text-[11px] font-semibold uppercase text-slate-400">
                  Executive Summary
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-200">
                  {gridAnalysis.gridHealthSummary}
                </p>
              </div>

              <div>
                <p className="text-[11px] font-semibold uppercase text-slate-400">
                  Root Cause Analysis
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-300">
                  {gridAnalysis.rootCauseAnalysis}
                </p>
              </div>

              <div>
                <p className="text-[11px] font-semibold uppercase text-slate-400">
                  Dispatch Recommendations
                </p>
                <ul className="mt-1.5 space-y-1.5">
                  {(gridAnalysis.dispatchRecommendations || []).map(
                    (step, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2 text-xs text-emerald-200"
                      >
                        <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                        <span>{step}</span>
                      </li>
                    )
                  )}
                </ul>
              </div>
            </div>
          ) : (
            <div className="mt-4 rounded-xl border border-dashed border-slate-800 bg-slate-950/40 p-5 text-center text-xs text-slate-400">
              Click <strong className="text-slate-200">Analyze Live Grid</strong>{' '}
              for a structured Gemini assessment of generation balance, active
              faults, and dispatch actions.
            </div>
          )}
        </div>

        {/* Natural-Language Operator Q&A */}
        <div className="mt-5 border-t border-slate-800/80 pt-4">
          <p className="text-xs font-semibold text-slate-300">
            Ask Grid Copilot
          </p>

          <div className="mt-2 flex flex-wrap gap-1.5">
            {QUICK_QUESTIONS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => handleAsk(q)}
                className="rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1 text-[11px] text-slate-400 transition hover:border-indigo-500/40 hover:text-indigo-300"
              >
                {q}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleAsk();
            }}
            className="mt-3 flex gap-2"
          >
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask about live output, faults, or dispatch..."
              className="flex-1 rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={asking || !question.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-600 disabled:opacity-50"
            >
              {asking ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              <span>Ask</span>
            </button>
          </form>

          {qaAnswer && (
            <div className="mt-3 rounded-xl border border-indigo-500/30 bg-indigo-500/10 p-3.5 text-xs leading-relaxed text-slate-100">
              <p className="whitespace-pre-line">{qaAnswer}</p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
