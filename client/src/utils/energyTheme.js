import { BatteryCharging, Droplets, Flame, Sun, ThermometerSun, Wind } from 'lucide-react';

export const SOURCE_META = {
  solar: {
    label: 'Solar',
    color: '#f59e0b',
    icon: Sun,
    badgeClass: 'border-amber-500/30 bg-amber-500/15 text-amber-300',
    barClass: 'bg-amber-400',
    iconClass: 'text-amber-400',
  },
  wind: {
    label: 'Wind',
    color: '#06b6d4',
    icon: Wind,
    badgeClass: 'border-cyan-500/30 bg-cyan-500/15 text-cyan-300',
    barClass: 'bg-cyan-400',
    iconClass: 'text-cyan-400',
  },
  hydro: {
    label: 'Hydro',
    color: '#10b981',
    icon: Droplets,
    badgeClass: 'border-emerald-500/30 bg-emerald-500/15 text-emerald-300',
    barClass: 'bg-emerald-400',
    iconClass: 'text-emerald-400',
  },
  biomass: {
    label: 'Biomass',
    color: '#8b5cf6',
    icon: Flame,
    badgeClass: 'border-violet-500/30 bg-violet-500/15 text-violet-300',
    barClass: 'bg-violet-400',
    iconClass: 'text-violet-400',
  },
  geothermal: {
    label: 'Geothermal',
    color: '#f43f5e',
    icon: ThermometerSun,
    badgeClass: 'border-rose-500/30 bg-rose-500/15 text-rose-300',
    barClass: 'bg-rose-400',
    iconClass: 'text-rose-400',
  },
  other: {
    label: 'Other Renewable',
    color: '#14b8a6',
    icon: BatteryCharging,
    badgeClass: 'border-teal-500/30 bg-teal-500/15 text-teal-300',
    barClass: 'bg-teal-400',
    iconClass: 'text-teal-400',
  },
};

export const STATUS_META = {
  optimal: {
    label: 'Optimal',
    className: 'border-emerald-500/30 bg-emerald-500/15 text-emerald-300',
  },
  degraded: {
    label: 'Degraded',
    className: 'border-amber-500/30 bg-amber-500/15 text-amber-300',
  },
  fault: {
    label: 'Fault',
    className: 'border-rose-500/30 bg-rose-500/15 text-rose-300',
  },
  offline: {
    label: 'Offline',
    className: 'border-slate-700 bg-slate-800 text-slate-400',
  },
};

export const SEVERITY_META = {
  critical: 'border-rose-500/40 bg-rose-500/15 text-rose-300',
  warning: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
  info: 'border-cyan-500/40 bg-cyan-500/15 text-cyan-300',
};
