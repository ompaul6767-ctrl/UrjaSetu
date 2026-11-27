import { Edit3, MapPin, Sun, Thermometer, Wind } from 'lucide-react';
import { SOURCE_META, STATUS_META } from '../utils/energyTheme';

export default function PlantCard({ plant, canEdit = false, onEdit }) {
  const sourceMeta = SOURCE_META[plant.type] || SOURCE_META.solar;
  const statusMeta = STATUS_META[plant.status] || STATUS_META.optimal;
  const Icon = sourceMeta.icon;

  const capacityPct =
    plant.ratedCapacityMW > 0
      ? Math.min(
          100,
          Math.round(((plant.currentOutputMW || 0) / plant.ratedCapacityMW) * 100)
        )
      : 0;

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

          <span
            className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${statusMeta.className}`}
          >
            {statusMeta.label}
          </span>
        </div>

        <div className="mt-5">
          <div className="flex items-baseline justify-between">
            <div>
              <span className="text-2xl font-bold text-white">
                {plant.currentOutputMW}
              </span>
              <span className="ml-1 text-xs font-medium text-slate-400">
                / {plant.ratedCapacityMW} MW
              </span>
            </div>
            <span className="font-mono text-xs text-slate-300">
              {capacityPct}% cap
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
              style={{ width: `${capacityPct}%` }}
            />
          </div>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-slate-800/80 pt-3 text-xs text-slate-400">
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
          <button
            type="button"
            onClick={() => onEdit?.(plant)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-950 px-2 py-1 text-[11px] font-medium text-slate-300 transition hover:border-indigo-500/40 hover:text-indigo-300"
          >
            <Edit3 className="h-3 w-3" />
            <span>Edit</span>
          </button>
        )}
      </div>
    </div>
  );
}
