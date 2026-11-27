export default function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  badge,
  badgeTone = 'neutral',
}) {
  const badgeClasses = {
    success: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    warning: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    danger: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    info: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
    neutral: 'bg-slate-800 text-slate-300 border-slate-700',
  };

  return (
    <div className="rounded-2xl border border-slate-800/80 bg-slate-900/70 p-5 shadow-sm transition hover:border-slate-700">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
            {title}
          </p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-white">
            {value}
          </p>
        </div>
        {Icon && (
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-800 bg-slate-950 text-indigo-400">
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>

      {(subtitle || badge) && (
        <div className="mt-4 flex items-center justify-between gap-2 text-xs">
          <span className="text-slate-400">{subtitle}</span>
          {badge && (
            <span
              className={`rounded-full border px-2.5 py-0.5 font-medium ${
                badgeClasses[badgeTone] || badgeClasses.neutral
              }`}
            >
              {badge}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
