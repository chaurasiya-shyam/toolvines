import { AlertCircle, CheckCircle2, ZapIcon } from 'lucide-react';

export function StatusBadge({ type, children }: { type: 'success' | 'error' | 'info'; children: React.ReactNode }) {
  const styles = {
    success: 'bg-emerald-50/90 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900/60 text-emerald-800 dark:text-emerald-300',
    error: 'bg-red-50/90 dark:bg-red-950/40 border-red-200 dark:border-red-900/60 text-red-800 dark:text-red-300',
    info: 'bg-indigo-50/90 dark:bg-indigo-950/40 border-indigo-200 dark:border-indigo-900/60 text-indigo-800 dark:text-indigo-300',
  };

  const icons = {
    success: <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />,
    error: <AlertCircle className="h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />,
    info: <ZapIcon className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" />,
  };

  return (
    <div
      role={type === 'error' ? 'alert' : 'status'}
      aria-live={type === 'error' ? 'assertive' : 'polite'}
      className={`flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm font-semibold backdrop-blur-md shadow-2xs ${styles[type]}`}
    >
      {icons[type]}
      <span>{children}</span>
    </div>
  );
}
