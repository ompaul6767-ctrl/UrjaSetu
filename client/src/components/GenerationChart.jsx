import { useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { SOURCE_META } from '../utils/energyTheme';

const SOURCE_KEYS = ['solar', 'wind', 'hydro', 'biomass'];

export default function GenerationChart({ timeSeries = [] }) {
  const [visibleSources, setVisibleSources] = useState({
    solar: true,
    wind: true,
    hydro: true,
    biomass: true,
  });

  const toggleSource = (key) => {
    setVisibleSources((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      if (Object.values(next).every((v) => !v)) {
        return prev;
      }
      return next;
    });
  };

  return (
    <div className="rounded-2xl border border-slate-800/80 bg-slate-900/70 p-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-base font-semibold text-white">
            Unified 24h Multi-Source Generation
          </h2>
          <p className="text-xs text-slate-400">
            Stacked generation output (MW) across solar, wind, hydro, and biomass
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {SOURCE_KEYS.map((key) => {
            const meta = SOURCE_META[key];
            const active = visibleSources[key];
            return (
              <button
                key={key}
                type="button"
                onClick={() => toggleSource(key)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                  active
                    ? meta.badgeClass
                    : 'border-slate-800 bg-slate-950 text-slate-500 opacity-60'
                }`}
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: meta.color }}
                />
                <span>{meta.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-5 h-72 w-full">
        {timeSeries.length === 0 ? (
          <div className="flex h-full items-center justify-center text-sm text-slate-500">
            Waiting for telemetry snapshots...
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={timeSeries}
              margin={{ top: 10, right: 12, left: -12, bottom: 0 }}
            >
              <defs>
                {SOURCE_KEYS.map((key) => (
                  <linearGradient
                    key={key}
                    id={`grad-${key}`}
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop
                      offset="5%"
                      stopColor={SOURCE_META[key].color}
                      stopOpacity={0.55}
                    />
                    <stop
                      offset="95%"
                      stopColor={SOURCE_META[key].color}
                      stopOpacity={0.05}
                    />
                  </linearGradient>
                ))}
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis
                dataKey="label"
                stroke="#64748b"
                tick={{ fontSize: 11 }}
                minTickGap={24}
              />
              <YAxis
                stroke="#64748b"
                tick={{ fontSize: 11 }}
                unit=" MW"
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#020617',
                  borderColor: '#334155',
                  borderRadius: '0.75rem',
                  fontSize: '12px',
                }}
                labelStyle={{ color: '#e2e8f0', fontWeight: 600 }}
              />
              {SOURCE_KEYS.map(
                (key) =>
                  visibleSources[key] && (
                    <Area
                      key={key}
                      type="monotone"
                      dataKey={key}
                      name={SOURCE_META[key].label}
                      stackId="1"
                      stroke={SOURCE_META[key].color}
                      strokeWidth={2}
                      fill={`url(#grad-${key})`}
                    />
                  )
              )}
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
