import {
  Edit3,
  MapPin,
  RefreshCw,
  SlidersHorizontal,
  Sun,
  Thermometer,
  Wind,
} from 'lucide-react';
import { SOURCE_META, STATUS_META } from '../utils/energyTheme';

const ORIGIN_BADGES = {
  weather_api: {
    label: 'Weather API',
    className: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
  },
  diurnal_fallback: {
    label: 'Weather API (Model)',
    className: 'border-cyan-500/30 bg-cyan-500/10 text-cyan-300',
  },
  manual_entry: {
    label: 'Manual Override',
    className: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
  },
  simulated: {
    label: 'Simulated',
    className: 'border-violet-500/35 bg-violet-500/15 text-violet-300',
  },
};

export default function PlantCard({
  plant,
  canEdit = false,
  onEdit,
  onManualLog,
  onResumeSync,
}) {
  const sourceMeta = SOURCE_META[plant.type] || SOURCE_META.solar;
  const statusMeta = STATUS_META[plant.status] || STATUS_META.optimal;
  const originMeta =
    ORIGIN_BADGES[plant.lastReadingSource] || ORIGIN_BADGES.weather_api;
  const Icon = sourceMeta.icon;

  const utilizationPct =
    plant.ratedCapacityMW > 0
      ? Math.min(
          100,
          Number(
            (((plant.currentOutputMW || 0) / plant.ratedCapacityMW) * 100).toFixed(1)
          )
        )
      : 0;

  const isManualOverride = plant.lastReadingSource === 'manual_entry';

  return (
    <div className="flex flex-col justify-between rounded-2xl border border-slate-800/80 bg-slate-900/70 p-5 transition hover:border-slate-700">
      <div>
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-800 bg-slate-950 ${sourceMeta.iconClass}`}
            >
              <Icon className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-white">{plant.name}</h3>
              <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-400">
                <MapPin className="h-3 w-3" />
                <span>
                  {plant.location?.city}, {plant.location?.state}
                </span>
              </p>
            </div>
          </div>

          <div className="flex flex-col items-end gap-1.5">
            <span
              className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${statusMeta.className}`}
            >
              {statusMeta.label}
            </span>
            <span
              className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-medium ${originMeta.className}`}
            >
              {originMeta.label}
            </span>
          </div>
        </div>

        <div className="mt-4">
          <div className="flex items-baseline justify-between">
            <div>
              <span className="text-2xl font-bold text-white">
                {plant.currentOutputMW}
              </span>
              <span className="ml-1 text-xs font-medium text-slate-400">
                / {plant.ratedCapacityMW} MW rated
              </span>
            </div>
            <span className="font-mono text-xs text-slate-300">
              {utilizationPct}% util
            </span>
          </div>

          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                plant.status === 'fault'
                  ? 'bg-rose-500'
                  : plant.status === 'degraded'
                  ? 'bg-amber-500'
                  : sourceMeta.barClass
              }`}
              style={{ width: `${utilizationPct}%` }}
            />
          </div>

          <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400">
            <span>
              Expected:{' '}
              <strong className="font-mono text-slate-300">
                {plant.expectedOutputMW ?? plant.currentOutputMW} MW
              </strong>
            </span>
            <span>
              Rated:{' '}
              <strong className="font-mono text-slate-300">
                {plant.ratedCapacityMW} MW
              </strong>
            </span>
          </div>
        </div>
      </div>

      <div className="mt-4 space-y-2.5 border-t border-slate-800/80 pt-3 text-xs text-slate-400">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1" title="Irradiance">
            <Sun className="h-3.5 w-3.5 text-amber-400" />
            {Math.round(plant.weatherContext?.irradianceWm2 ?? 0)} W/m²
          </span>
          <span className="inline-flex items-center gap-1" title="Wind Speed">
            <Wind className="h-3.5 w-3.5 text-cyan-400" />
            {plant.weatherContext?.windSpeedMs ?? 0} m/s
          </span>
          <span className="inline-flex items-center gap-1" title="Temperature">
            <Thermometer className="h-3.5 w-3.5 text-rose-400" />
            {Math.round(plant.weatherContext?.temperatureC ?? 25)}°C
          </span>
        </div>

        {canEdit && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => onManualLog?.(plant)}
              className="inline-flex items-center gap-1 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-[11px] font-medium text-amber-200 transition hover:bg-amber-500/20"
            >
              <SlidersHorizontal className="h-3 w-3" />
              <span>Manual Log</span>
            </button>

            <button
              type="button"
              onClick={() => onEdit?.(plant)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1 text-[11px] font-medium text-slate-300 transition hover:border-indigo-500/40 hover:text-indigo-300"
            >
              <Edit3 className="h-3 w-3" />
              <span>Edit</span>
            </button>

            {isManualOverride && (
              <button
                type="button"
                onClick={() => onResumeSync?.(plant)}
                className="inline-flex items-center gap-1 rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-1 text-[11px] font-medium text-cyan-200 transition hover:bg-cyan-500/20"
              >
                <RefreshCw className="h-3 w-3" />
                <span>Resume Auto-Sync</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
