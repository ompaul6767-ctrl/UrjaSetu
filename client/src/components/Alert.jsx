import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

const VARIANTS = {
  success: {
    container: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200',
    icon: CheckCircle2,
  },
  error: {
    container: 'border-rose-500/30 bg-rose-500/10 text-rose-200',
    icon: AlertCircle,
  },
  info: {
    container: 'border-indigo-500/30 bg-indigo-500/10 text-indigo-200',
    icon: Info,
  },
};

export default function Alert({ variant = 'info', title, message, onDismiss, className = '' }) {
  if (!message && !title) return null;

  const config = VARIANTS[variant] || VARIANTS.info;
  const Icon = config.icon;

  return (
    <div
      role="alert"
      className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm ${config.container} ${className}`}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" />
      <div className="flex-1">
        {title && <p className="font-semibold">{title}</p>}
        {message && <p className="opacity-90">{message}</p>}
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="rounded-lg p-1 opacity-70 transition hover:bg-white/10 hover:opacity-100"
          aria-label="Dismiss alert"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
