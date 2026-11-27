import { useEffect, useState } from 'react';
import { Loader2, X } from 'lucide-react';

export default function ManualReadingModal({ isOpen, plant, onClose, onSubmit }) {
  const [outputMW, setOutputMW] = useState('0');
  const [status, setStatus] = useState('optimal');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (plant) {
      setOutputMW(String(plant.currentOutputMW ?? 0));
      setStatus(plant.status || 'optimal');
    }
    setError('');
  }, [plant, isOpen]);

  if (!isOpen || !plant) return null;

  const isDown = status === 'fault' || status === 'offline';

  const handleStatusChange = (nextStatus) => {
    setStatus(nextStatus);
    if (nextStatus === 'fault' || nextStatus === 'offline') {
      setOutputMW('0');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const numeric = isDown ? 0 : Number(outputMW);
    if (Number.isNaN(numeric) || numeric < 0 || numeric > plant.ratedCapacityMW) {
      setError(
        `Output must be between 0 and ${plant.ratedCapacityMW} MW.`
      );
      return;
    }

    setSaving(true);
    try {
      await onSubmit({
        sourceId: plant.id,
        outputMW: numeric,
        status,
      });
      onClose();
    } catch (err) {
      setError(
        err.response?.data?.message || 'Failed to record manual reading.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div>
            <h2 className="text-base font-bold text-white">
              Manual Telemetry Override
            </h2>
            <p className="text-xs text-slate-400">
              {plant.name} • Rated {plant.ratedCapacityMW} MW
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && (
          <p className="mt-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
            {error}
          </p>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Unit Status
            </label>
            <select
              value={status}
              onChange={(e) => handleStatusChange(e.target.value)}
              className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-white focus:border-amber-500 focus:outline-none"
            >
              <option value="optimal">Optimal</option>
              <option value="degraded">Degraded</option>
              <option value="fault">Fault (Forces 0 MW)</option>
              <option value="offline">Offline (Forces 0 MW)</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Current Output (0 – {plant.ratedCapacityMW} MW)
            </label>
            <input
              type="number"
              step="0.1"
              min="0"
              max={plant.ratedCapacityMW}
              disabled={isDown}
              required
              value={isDown ? '0' : outputMW}
              onChange={(e) => setOutputMW(e.target.value)}
              className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-white focus:border-amber-500 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
            />
            <p className="mt-1.5 text-[11px] text-slate-400">
              Auto-sync from Open-Meteo will pause on this unit for 10 minutes
              unless you click &ldquo;Resume Auto-Sync&rdquo;.
            </p>
          </div>

          <div className="flex justify-end gap-3 border-t border-slate-800 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-700 px-4 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-amber-600 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-500 disabled:opacity-60"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>Save Override</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
