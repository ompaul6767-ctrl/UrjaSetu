import { useEffect, useRef } from 'react';
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from 'framer-motion';

const TONES = {
  good: {
    accent: 'from-emerald-400 to-teal-300',
    glow: 'rgba(16, 185, 129, 0.14)',
    icon: 'border-emerald-400/20 bg-emerald-500/10 text-emerald-300',
    border: 'hover:border-emerald-400/30',
  },
  warning: {
    accent: 'from-amber-400 to-yellow-300',
    glow: 'rgba(245, 158, 11, 0.14)',
    icon: 'border-amber-400/20 bg-amber-500/10 text-amber-300',
    border: 'hover:border-amber-400/30',
  },
  danger: {
    accent: 'from-rose-400 to-pink-300',
    glow: 'rgba(244, 63, 94, 0.14)',
    icon: 'border-rose-400/20 bg-rose-500/10 text-rose-300',
    border: 'hover:border-rose-400/30',
  },
  info: {
    accent: 'from-indigo-400 to-cyan-300',
    glow: 'rgba(99, 102, 241, 0.14)',
    icon: 'border-indigo-400/20 bg-indigo-500/10 text-indigo-300',
    border: 'hover:border-indigo-400/30',
  },
};

const CHIP_TONES = {
  good: 'border-emerald-400/20 bg-emerald-500/10 text-emerald-300',
  warning: 'border-amber-400/20 bg-amber-500/10 text-amber-300',
  danger: 'border-rose-400/20 bg-rose-500/10 text-rose-300',
  info: 'border-indigo-400/20 bg-indigo-500/10 text-indigo-300',
};

const SEVERITY_DOTS = {
  critical: 'bg-rose-400',
  warning: 'bg-amber-400',
  info: 'bg-cyan-400',
};

const clampPercent = (value) => Math.min(100, Math.max(0, Number(value) || 0));

export default function KpiCard({
  label,
  value,
  unit = '',
  icon: Icon,
  tone = 'good',
  chip,
  chipTone = tone,
  subtext,
  progress,
  loading = false,
}) {
  const reducedMotion = useReducedMotion();
  const count = useMotionValue(0);
  const animatedOnce = useRef(false);
  const textValue = String(value ?? '');
  const hasNumericValue = /^[+-]?\d+(?:\.\d+)?$/.test(textValue);
  const numericValue = Number(textValue);
  const decimalPlaces = textValue.includes('.')
    ? textValue.length - textValue.indexOf('.') - 1
    : 0;
  const prefix = textValue.startsWith('+') ? '+' : '';
  const displayCount = useTransform(
    count,
    (current) => `${prefix}${current.toFixed(decimalPlaces)}`
  );
  const colors = TONES[tone] || TONES.good;
  const chipClasses = CHIP_TONES[chipTone] || CHIP_TONES.good;

  useEffect(() => {
    if (!hasNumericValue || loading) return undefined;

    if (reducedMotion || animatedOnce.current) {
      count.set(numericValue);
      animatedOnce.current = true;
      return undefined;
    }

    animatedOnce.current = true;
    const controls = animate(count, numericValue, {
      duration: 0.8,
      ease: 'easeOut',
    });
    return () => controls.stop();
  }, [count, hasNumericValue, loading, numericValue, reducedMotion]);

  const renderProgress = () => {
    if (!progress) return null;

    if (progress.type === 'balance') {
      const balance = Number(progress.value) || 0;
      const reference = Math.max(Number(progress.reference) || 0, 1);
      const width = `${Math.min((Math.abs(balance) / reference) * 50, 50)}%`;
      const isSurplus = balance >= 0;
      return (
        <div
          className="relative h-1.5 overflow-hidden rounded-full bg-white/10"
          aria-hidden="true"
        >
          <span className="absolute left-1/2 top-0 h-full w-px bg-white/40" />
          <motion.span
            className={`absolute top-0 h-full rounded-full ${
              isSurplus ? 'bg-gradient-to-r from-emerald-500 to-emerald-300' : 'bg-gradient-to-l from-rose-500 to-rose-300'
            }`}
            initial={{ width: 0 }}
            animate={{ width }}
            style={{
              ...(reducedMotion ? { width } : {}),
              ...(isSurplus ? { left: '50%' } : { right: '50%' }),
            }}
            transition={{ duration: reducedMotion ? 0 : 0.8, ease: 'easeOut' }}
          />
        </div>
      );
    }

    if (progress.type === 'dots') {
      return (
        <div className="flex min-h-1.5 flex-wrap items-center gap-1" aria-hidden="true">
          {progress.dots.map((severity, index) => (
            <span
              key={`${severity}-${index}`}
              className={`h-1.5 w-1.5 rounded-full ${SEVERITY_DOTS[severity] || 'bg-slate-400'}`}
            />
          ))}
        </div>
      );
    }

    const percent = clampPercent(progress.value);
    return (
      <div className="h-1.5 overflow-hidden rounded-full bg-white/10" aria-hidden="true">
        <motion.div
          className={`h-full rounded-full bg-gradient-to-r ${colors.accent}`}
          initial={{ width: 0 }}
          animate={{ width: `${percent}%` }}
          transition={{ duration: reducedMotion ? 0 : 0.8, ease: 'easeOut' }}
        />
      </div>
    );
  };

  return (
    <article
      aria-label={`${label}: ${textValue}${unit ? ` ${unit}` : ''}, ${chip || ''}`}
      aria-busy={loading}
      className={`relative flex h-full min-h-[168px] flex-col overflow-hidden rounded-2xl border border-white/10 bg-slate-900/60 p-4 sm:p-5 shadow-lg shadow-black/10 backdrop-blur-xl transition-[transform,border-color,box-shadow] duration-200 motion-safe:hover:-translate-y-0.5 hover:shadow-xl ${colors.border}`}
      style={{
        backgroundImage: `radial-gradient(circle at top right, ${colors.glow}, transparent 48%)`,
      }}
    >
      <div className={`absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r ${colors.accent}`} />
      <div className="flex items-start justify-between gap-2">
        {loading ? (
          <span className="h-3 w-2/3 rounded bg-white/10 motion-safe:animate-pulse" />
        ) : (
          <p className="min-w-0 truncate text-[11px] font-medium uppercase tracking-wider text-slate-400">
            {label}
          </p>
        )}
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${colors.icon}`}
          aria-hidden="true"
        >
          {Icon && <Icon className="h-5 w-5" aria-hidden="true" />}
        </div>
      </div>

      <div className="mt-4 flex min-w-0 items-end whitespace-nowrap">
        {loading ? (
          <span className="h-8 w-3/4 rounded-md bg-white/10 motion-safe:animate-pulse" />
        ) : (
          <>
            <span className="min-w-0 whitespace-nowrap text-[clamp(1.5rem,2.2vw,2.25rem)] font-semibold leading-none tabular-nums text-white">
              {hasNumericValue ? (
                <motion.span>{displayCount}</motion.span>
              ) : (
                textValue
              )}
            </span>
            {unit && (
              <span className="ml-1 shrink-0 self-end pb-1 text-sm text-slate-400">
                {unit}
              </span>
            )}
          </>
        )}
      </div>

      <div className="mt-4 min-h-1.5">
        {loading ? (
          <div className="h-1.5 rounded-full bg-white/10 motion-safe:animate-pulse" />
        ) : (
          renderProgress()
        )}
      </div>

      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-3">
        {loading ? (
          <span className="h-3 w-2/5 rounded bg-white/10 motion-safe:animate-pulse" />
        ) : (
          <span className="min-w-[6rem] flex-1 truncate text-xs text-slate-400">
            {subtext}
          </span>
        )}
        {loading ? (
          <span className="h-6 w-20 shrink-0 rounded-full bg-white/10 motion-safe:animate-pulse" />
        ) : (
          <span
            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-medium ${chipClasses}`}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
            {chip}
          </span>
        )}
      </div>
    </article>
  );
}
