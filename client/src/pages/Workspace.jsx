import { useState } from 'react';
import { BarChart3, Code2, Loader2, Send, Sparkles } from 'lucide-react';
import api from '../api/axios';
import Alert from '../components/Alert';
import { useToast } from '../components/Toast';

export default function Workspace() {
  const { showToast } = useToast();
  const [prompt, setPrompt] = useState(
    'Give 3 concise architectural tips for shipping a 24-hour hackathon MVP.'
  );
  const [jsonMode, setJsonMode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const handleRunTest = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const { data } = await api.post('/ai/test', { prompt, jsonMode });
      setResult(data);
      showToast({
        variant: 'success',
        title: 'AI response received',
        message: `Model: ${data.model}`,
      });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Failed to invoke /api/ai/test. Verify GEMINI_API_KEY in server/.env.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white">
          Workspace & AI Sandbox
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Domain-agnostic analytics placeholder + live{' '}
          <code className="rounded bg-slate-800 px-1.5 py-0.5 text-xs text-indigo-300">
            @google/genai
          </code>{' '}
          endpoint tester.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <section className="rounded-2xl border border-slate-800/80 bg-slate-900/60 p-6 lg:col-span-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-indigo-400" />
              <h2 className="text-base font-semibold text-white">
                Gemini Service Test (/api/ai/test)
              </h2>
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-300">
              <input
                type="checkbox"
                checked={jsonMode}
                onChange={(e) => setJsonMode(e.target.checked)}
                className="h-4 w-4 rounded border-slate-700 bg-slate-950 text-indigo-600 focus:ring-indigo-500"
              />
              <Code2 className="h-3.5 w-3.5 text-indigo-400" />
              <span>Structured JSON</span>
            </label>
          </div>

          <Alert
            variant="error"
            message={error}
            onDismiss={() => setError('')}
            className="mt-4"
          />

          <form onSubmit={handleRunTest} className="mt-4 space-y-4">
            <textarea
              rows={4}
              required
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Enter a prompt to test server-side Gemini integration..."
              className="w-full rounded-xl border border-slate-800 bg-slate-950 p-3.5 text-sm text-white placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              <span>{loading ? 'Generating...' : 'Run Gemini Test'}</span>
            </button>
          </form>

          {result && (
            <div className="mt-6 rounded-xl border border-slate-800 bg-slate-950 p-4">
              <div className="mb-2 flex items-center justify-between text-xs text-slate-400">
                <span>Mode: {result.mode}</span>
                <span>Model: {result.model}</span>
              </div>
              <pre className="max-h-72 overflow-auto whitespace-pre-wrap text-xs leading-relaxed text-slate-200">
                {typeof result.output === 'string'
                  ? result.output
                  : JSON.stringify(result.output, null, 2)}
              </pre>
            </div>
          )}
        </section>

        <section className="flex flex-col justify-between rounded-2xl border border-dashed border-slate-800 bg-slate-900/30 p-6 lg:col-span-2">
          <div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-800 bg-slate-950 text-indigo-400">
              <BarChart3 className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-base font-semibold text-white">
              Analytics Module Placeholder
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              Reserve this panel for domain KPIs, real-time visualizations, or
              workflow queues once your problem statement is revealed.
            </p>
          </div>

          <div className="mt-6 space-y-2.5 rounded-xl border border-slate-800/80 bg-slate-950/70 p-4 text-xs text-slate-400">
            <div className="flex justify-between">
              <span>Chart Slot</span>
              <span className="text-slate-300">Ready</span>
            </div>
            <div className="flex justify-between">
              <span>Table / Feed Slot</span>
              <span className="text-slate-300">Ready</span>
            </div>
            <div className="flex justify-between">
              <span>Export / Report Hook</span>
              <span className="text-slate-300">Ready</span>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
