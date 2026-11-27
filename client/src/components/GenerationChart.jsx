import { useMemo, useState } from 'react';
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { SOURCE_META } from '../utils/energyTheme';

const ALL_SOURCE_KEYS = ['solar', 'wind', 'hydro', 'biomass', 'geothermal', 'other'];

export default function GenerationChart({ timeSeries = [], energyMix = [] }) {
  const activeSourceKeys = useMemo(() => {
    const mixTypes = new Set(energyMix.map((item) => item.type));
    const filtered = ALL_SOURCE_KEYS.filter(
      (key) =>
        ['solar', 'wind', 'hydro', 'biomass'].includes(key) ||
        mixTypes.has(key) ||
        timeSeries.some((pt) => (pt[key] || 0) > 0)
    );
    return filtered.length > 0 ? filtered : ['solar', 'wind', 'hydro', 'biomass'];
  }, [energyMix, timeSeries]);

  const [visibleSources, setVisibleSources] = useState({
    solar: true,
    wind: true,
    hydro: true,
    biomass: true,
    geothermal: true,
    other: true,
    demandMW: true,
  });

  const toggleSeries = (key) => {
    setVisibleSources((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const latestPoint = timeSeries[timeSeries.length - 1];

  return (
    <div className="rounded-2xl border border-slate-800/80 bg-slate-900/70 p-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-base font-semibold text-white">
              Unified 24h Generation & Grid Balance
            </h2>
            {latestPoint && (
              <span className="rounded-full border border-slate-700 bg-slate-950 px-2.5 py-0.5 font-mono text-[11px] text-slate-300">
                Now: {latestPoint.total} MW vs {latestPoint.demandMW} MW load
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs text-slate-400">
            Stacked multi-source output (MW) overlaid with regional grid demand (IST)
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {activeSourceKeys.map((key) => {
            const meta = SOURCE_META[key];
            const active = visibleSources[key];
            return (
              <button
                key={key}
                type="button"
                onClick={() => toggleSeries(key)}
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
          <button
            type="button"
            onClick={() => toggleSeries('demandMW')}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
              visibleSources.demandMW
                ? 'border-slate-500/40 bg-slate-800 text-slate-100'
                : 'border-slate-800 bg-slate-950 text-slate-500 opacity-60'
            }`}
          >
            <span className="h-0.5 w-3 border-t-2 border-dashed border-white" />
            <span>Demand</span>
          </button>
        </div>
      </div>

      <div className="mt-5 h-72 w-full">
        {timeSeries.length === 0 ? (
          <div className="flex h-full items-center justify-center text-sm text-slate-500">
            Waiting for telemetry snapshots...
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={timeSeries}
              margin={{ top: 10, right: 12, left: -12, bottom: 0 }}
            >
              <defs>
                {activeSourceKeys.map((key) => (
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
              <YAxis stroke="#64748b" tick={{ fontSize: 11 }} unit=" MW" />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#020617',
                  borderColor: '#334155',
                  borderRadius: '0.75rem',
                  fontSize: '12px',
                }}
                labelStyle={{ color: '#e2e8f0', fontWeight: 600 }}
              />
              {activeSourceKeys.map(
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
              {visibleSources.demandMW && (
                <Line
                  type="monotone"
                  dataKey="demandMW"
                  name="Grid Demand"
                  stroke="#f8fafc"
                  strokeWidth={2}
                  strokeDasharray="5 4"
                  dot={false}
                />
              )}
            </ComposedChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
