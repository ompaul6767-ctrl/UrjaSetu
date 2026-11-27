import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { SOURCE_META } from '../utils/energyTheme';

export default function EnergyMixPanel({ energyMix = [], plants = [] }) {
  const nonZeroMix = energyMix.filter((item) => item.outputMW > 0);

  return (
    <div className="flex flex-col justify-between rounded-2xl border border-slate-800/80 bg-slate-900/70 p-5">
      <div>
        <h2 className="text-base font-semibold text-white">
          Energy Mix & Efficiency
        </h2>
        <p className="text-xs text-slate-400">
          Live generation share by source and unit conversion efficiency
        </p>
      </div>

      <div className="mt-3 grid grid-cols-1 items-center gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
        <div className="h-44 w-full">
          {nonZeroMix.length === 0 ? (
            <div className="flex h-full items-center justify-center text-xs text-slate-500">
              No active output
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={nonZeroMix}
                  dataKey="outputMW"
                  nameKey="name"
                  innerRadius={42}
                  outerRadius={68}
                  paddingAngle={3}
                  stroke="none"
                >
                  {nonZeroMix.map((entry) => (
                    <Cell
                      key={entry.type}
                      fill={SOURCE_META[entry.type]?.color || '#6366f1'}
                    />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value) => [`${value} MW`, 'Output']}
                  contentStyle={{
                    backgroundColor: '#020617',
                    borderColor: '#334155',
                    borderRadius: '0.75rem',
                    fontSize: '12px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="space-y-2">
          {energyMix.map((item) => {
            const meta = SOURCE_META[item.type] || SOURCE_META.solar;
            return (
              <div
                key={item.type}
                className="flex items-center justify-between text-xs"
              >
                <div className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: meta.color }}
                  />
                  <span className="font-medium text-slate-200">{item.name}</span>
                </div>
                <span className="font-mono text-slate-300">
                  {item.outputMW} MW ({item.sharePercent}%)
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-5 space-y-2.5 border-t border-slate-800/80 pt-4">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Unit Efficiency
        </p>
        {plants.slice(0, 6).map((plant) => {
          const meta = SOURCE_META[plant.type] || SOURCE_META.solar;
          const eff = Math.round(plant.efficiencyPercent || 0);
          return (
            <div key={plant.id} className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="truncate pr-2 text-slate-300">{plant.name}</span>
                <span
                  className={`font-mono ${
                    eff < 60 ? 'text-rose-400' : 'text-slate-200'
                  }`}
                >
                  {eff}%
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    eff < 60 ? 'bg-rose-500' : meta.barClass
                  }`}
                  style={{ width: `${Math.min(100, Math.max(0, eff))}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
