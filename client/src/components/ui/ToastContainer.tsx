import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useToast, type ToastType } from '../../context/ToastContext';

const TOAST_STYLES: Record<ToastType, { border: string; icon: typeof CheckCircle2; iconColor: string }> = {
  success: {
    border: 'border-emerald-200 bg-white',
    icon: CheckCircle2,
    iconColor: 'text-emerald-600'
  },
  error: {
    border: 'border-rose-200 bg-white',
    icon: AlertCircle,
    iconColor: 'text-rose-600'
  },
  info: {
    border: 'border-blue-200 bg-white',
    icon: Info,
    iconColor: 'text-blue-600'
  }
};

export function ToastContainer() {
  const { toasts, dismissToast } = useToast();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed right-4 bottom-4 z-50 flex w-full max-w-sm flex-col gap-2"
    >
      {toasts.map((toast) => {
        const cfg = TOAST_STYLES[toast.type];
        const Icon = cfg.icon;
        return (
          <div
            key={toast.id}
            role="status"
            className={`pointer-events-auto flex items-start gap-3 rounded-xl border p-3.5 shadow-lg ${cfg.border}`}
          >
            <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${cfg.iconColor}`} aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-slate-900">{toast.title}</p>
              {toast.description && (
                <p className="mt-0.5 text-xs text-slate-600">{toast.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
