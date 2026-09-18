import { Loader2 } from 'lucide-react';

export function ActionBtn({
  onClick,
  disabled,
  loading,
  variant = 'primary',
  size = 'md',
  children,
  icon,
  fullWidth = false,
  className,
  ...props
}: {
  onClick?: () => void;
  disabled?: boolean;
  loading?: boolean;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'success';
  size?: 'sm' | 'md' | 'lg';
  children?: React.ReactNode;
  icon?: React.ReactNode;
  fullWidth?: boolean;
  className?: string;
} & React.ComponentPropsWithoutRef<'button'>) {
  const base =
    'relative inline-flex items-center justify-center gap-2 font-bold transition-all duration-150 select-none cursor-pointer ' +
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-indigo-500 ' +
    'disabled:cursor-not-allowed disabled:opacity-50 overflow-hidden rounded-xl';

  const sizes = {
    sm: 'h-9 px-3.5 text-xs',
    md: 'h-11 px-5 text-sm',
    lg: 'h-12 px-6 text-[0.9375rem]',
  };

  const variants = {
    primary:
      'bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 text-white ' +
      'shadow-[0_2px_8px_rgba(79,70,229,0.35)] hover:shadow-[0_4px_18px_rgba(79,70,229,0.50)] ' +
      'hover:from-blue-500 hover:via-indigo-500 hover:to-violet-500 ' +
      'hover:-translate-y-0.5 active:translate-y-0.5 active:shadow-[0_1px_4px_rgba(79,70,229,0.20)]',
    secondary:
      'border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 shadow-xs ' +
      'hover:border-indigo-300 dark:hover:border-indigo-700 hover:text-indigo-700 dark:hover:text-indigo-400 hover:bg-indigo-50/50 dark:hover:bg-slate-800/80 hover:shadow-sm ' +
      'hover:-translate-y-0.5 active:translate-y-0.5',
    ghost:
      'text-slate-600 dark:text-slate-300 hover:text-indigo-700 dark:hover:text-indigo-400 hover:bg-indigo-50/80 dark:hover:bg-slate-800/60 ' +
      'active:translate-y-0.5',
    danger:
      'bg-gradient-to-br from-rose-500 to-rose-700 text-white ' +
      'shadow-[0_2px_8px_rgba(239,68,68,0.25)] hover:shadow-[0_4px_16px_rgba(239,68,68,0.40)] ' +
      'hover:from-rose-400 hover:to-rose-600 ' +
      'hover:-translate-y-0.5 active:translate-y-0.5',
    success:
      'bg-gradient-to-br from-emerald-500 to-teal-700 text-white ' +
      'shadow-[0_2px_8px_rgba(16,185,129,0.25)] hover:shadow-[0_4px_16px_rgba(16,185,129,0.40)] ' +
      'hover:from-emerald-400 hover:to-teal-600 ' +
      'hover:-translate-y-0.5 active:translate-y-0.5',
  };

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || loading}
      className={`${base} ${sizes[size]} ${variants[variant]} ${fullWidth ? 'w-full' : ''} ${className || ''}`}
      {...props}
    >
      {/* shimmer overlay on primary */}
      {variant === 'primary' && !disabled && !loading && (
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-0 hover:opacity-100 transition-opacity duration-300
            bg-[linear-gradient(105deg,transparent_40%,rgba(255,255,255,0.18)_50%,transparent_60%)]"
        />
      )}
      {loading ? <Loader2 className="h-4 w-4 animate-spin shrink-0" /> : icon ? <span className="shrink-0">{icon}</span> : null}
      {children}
    </button>
  );
}
