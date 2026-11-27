import { useCallback, useEffect, useState } from 'react';
import {
  Edit3,
  Loader2,
  Plus,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import api from '../api/axios';
import Alert from '../components/Alert';
import PlantModal from '../components/PlantModal';
import { useToast } from '../components/Toast';
import { useAuth } from '../context/AuthContext';
import { SOURCE_META, STATUS_META } from '../utils/energyTheme';

export default function Workspace() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const canManagePlants = user?.role === 'manager' || user?.role === 'admin';

  const [plants, setPlants] = useState([]);
  const [loadingPlants, setLoadingPlants] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPlant, setEditingPlant] = useState(null);

  const [prompt, setPrompt] = useState(
    'Summarize how Hydro and Biomass units stabilize evening solar ramps in a hybrid renewable grid.'
  );
  const [jsonMode, setJsonMode] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');
  const [aiResult, setAiResult] = useState(null);

  const loadPlants = useCallback(async () => {
    setLoadingPlants(true);
    try {
      const { data } = await api.get('/plants');
      setPlants(data.plants || []);
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Load failed',
        message: err.response?.data?.message || 'Failed to fetch plant fleet.',
      });
    } finally {
      setLoadingPlants(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadPlants();
  }, [loadPlants]);

  const handleSavePlant = async (payload, plantId) => {
    if (plantId) {
      await api.patch(`/plants/${plantId}`, payload);
      showToast({
        variant: 'success',
        title: 'Unit updated',
        message: `${payload.name} saved.`,
      });
    } else {
      await api.post('/plants', payload);
      showToast({
        variant: 'success',
        title: 'Unit created',
        message: `${payload.name} added to grid.`,
      });
    }
    await loadPlants();
  };

  const handleDeletePlant = async (plant) => {
    try {
      await api.delete(`/plants/${plant.id}`);
      showToast({
        variant: 'info',
        title: 'Unit removed',
        message: `${plant.name} decommissioned.`,
      });
      await loadPlants();
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Delete failed',
        message: err.response?.data?.message || 'Permission denied.',
      });
    }
  };

  const handleRunTest = async (e) => {
    e.preventDefault();
    setAiError('');
    setAiLoading(true);
    try {
      const { data } = await api.post('/ai/test', { prompt, jsonMode });
      setAiResult(data);
    } catch (err) {
      setAiError(
        err.response?.data?.message ||
          'Failed to invoke /api/ai/test. Verify GEMINI_API_KEY in server/.env.'
      );
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Fleet Registry & AI Lab
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Manage renewable plant assets (Manager role) and test{' '}
            <code className="rounded bg-slate-800 px-1.5 py-0.5 text-xs text-emerald-300">
              @google/genai
            </code>{' '}
            endpoints directly.
          </p>
        </div>

        {canManagePlants && (
          <button
            type="button"
            onClick={() => {
              setEditingPlant(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-2 self-start rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-500"
          >
            <Plus className="h-4 w-4" />
            <span>Add Plant Unit</span>
          </button>
        )}
      </div>

      {/* Fleet Table */}
      <section className="overflow-hidden rounded-2xl border border-slate-800/80 bg-slate-900/60">
        <div className="border-b border-slate-800/80 px-5 py-4">
          <h2 className="text-base font-semibold text-white">
            Registered Generation Units
          </h2>
        </div>

        {loadingPlants ? (
          <div className="flex items-center justify-center py-12 text-sm text-slate-400">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Loading fleet...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-800 bg-slate-950/60 text-xs uppercase text-slate-400">
                <tr>
                  <th className="px-5 py-3">Unit Name</th>
                  <th className="px-4 py-3">Source</th>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3">Output / Rated</th>
                  <th className="px-4 py-3">Efficiency</th>
                  <th className="px-4 py-3">Status</th>
                  {canManagePlants && <th className="px-5 py-3 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {plants.map((plant) => {
                  const sMeta = SOURCE_META[plant.type] || SOURCE_META.solar;
                  const stMeta = STATUS_META[plant.status] || STATUS_META.optimal;
                  return (
                    <tr key={plant.id} className="hover:bg-slate-900/80">
                      <td className="px-5 py-3.5 font-medium text-white">
                        {plant.name}
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${sMeta.badgeClass}`}
                        >
                          {sMeta.label}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-400">
                        {plant.location?.city}, {plant.location?.state}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs text-slate-200">
                        {plant.currentOutputMW} / {plant.ratedCapacityMW} MW
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs text-slate-300">
                        {plant.efficiencyPercent}%
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${stMeta.className}`}
                        >
                          {stMeta.label}
                        </span>
                      </td>
                      {canManagePlants && (
                        <td className="px-5 py-3.5 text-right">
                          <div className="inline-flex gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingPlant(plant);
                                setModalOpen(true);
                              }}
                              className="rounded-lg border border-slate-700 p-1.5 text-slate-300 hover:bg-slate-800 hover:text-white"
                              title="Edit unit"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeletePlant(plant)}
                              className="rounded-lg border border-rose-500/30 p-1.5 text-rose-300 hover:bg-rose-500/15"
                              title="Delete unit"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Gemini Sandbox */}
      <section className="rounded-2xl border border-slate-800/80 bg-slate-900/60 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-indigo-400" />
            <h2 className="text-base font-semibold text-white">
              Gemini Prompt Sandbox (/api/ai/test)
            </h2>
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-300">
            <input
              type="checkbox"
              checked={jsonMode}
              onChange={(e) => setJsonMode(e.target.checked)}
              className="h-4 w-4 rounded border-slate-700 bg-slate-950 text-indigo-600"
            />
            <span>Structured JSON</span>
          </label>
        </div>

        <Alert
          variant="error"
          message={aiError}
          onDismiss={() => setAiError('')}
          className="mt-4"
        />

        <form onSubmit={handleRunTest} className="mt-4 space-y-4">
          <textarea
            rows={3}
            required
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            className="w-full rounded-xl border border-slate-800 bg-slate-950 p-3.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={aiLoading}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-60"
          >
            {aiLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            <span>{aiLoading ? 'Generating...' : 'Run Prompt'}</span>
          </button>
        </form>

        {aiResult && (
          <pre className="mt-5 max-h-64 overflow-auto whitespace-pre-wrap rounded-xl border border-slate-800 bg-slate-950 p-4 text-xs text-slate-200">
            {typeof aiResult.output === 'string'
              ? aiResult.output
              : JSON.stringify(aiResult.output, null, 2)}
          </pre>
        )}
      </section>

      <PlantModal
        isOpen={modalOpen}
        plant={editingPlant}
        onClose={() => setModalOpen(false)}
        onSave={handleSavePlant}
      />
    </div>
  );
}
