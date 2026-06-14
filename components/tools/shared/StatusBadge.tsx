import { AlertCircle, CheckCircle2, ZapIcon } from 'lucide-react';

export function StatusBadge({ type, children }: { type: 'success' | 'error' | 'info'; children: React.ReactNode }) {
  const styles = {
    success: 'bg-emerald-50 border-emerald-200 text-emerald-700',
    error: 'bg-red-50 border-red-200 text-red-700',
    info: 'bg-indigo-50 border-indigo-200 text-indigo-700',
  };

  const icons = {
    success: <CheckCircle2 className="h-4 w-4 shrink-0" />,
    error: <AlertCircle className="h-4 w-4 shrink-0" />,
    info: <ZapIcon className="h-4 w-4 shrink-0" />,
  };

  return (
    <div
      role={type === 'error' ? 'alert' : 'status'}
      aria-live={type === 'error' ? 'assertive' : 'polite'}
      className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium ${styles[type]}`}
    >
      {icons[type]}
      {children}
    </div>
  );
}
