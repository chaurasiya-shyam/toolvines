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
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  children?: React.ReactNode;
  icon?: React.ReactNode;
  fullWidth?: boolean;
  className?: string;
} & React.ComponentPropsWithoutRef<'button'>) {
  const base =
    'relative inline-flex items-center justify-center gap-2 font-semibold transition-all duration-150 select-none ' +
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-indigo-400 ' +
    'disabled:cursor-not-allowed disabled:opacity-50 overflow-hidden rounded-xl';

  const sizes = {
    sm: 'h-9 px-3.5 text-xs',
    md: 'h-11 px-5 text-sm',
    lg: 'h-12 px-6 text-[0.9375rem]',
  };

  const variants = {
    primary:
      'bg-gradient-to-br from-indigo-500 to-indigo-700 text-white ' +
      'shadow-[0_2px_8px_rgba(79,70,229,0.30)] hover:shadow-[0_4px_16px_rgba(79,70,229,0.40)] ' +
      'hover:from-indigo-400 hover:to-indigo-600 ' +
      'active:scale-[0.97] active:shadow-[0_1px_4px_rgba(79,70,229,0.20)]',
    secondary:
      'border border-slate-200 bg-white text-slate-700 shadow-sm ' +
      'hover:border-indigo-300 hover:text-indigo-700 hover:bg-indigo-50/60 hover:shadow-md ' +
      'active:scale-[0.97]',
    ghost:
      'text-slate-600 hover:text-indigo-700 hover:bg-indigo-50/80 ' +
      'active:scale-[0.97]',
    danger:
      'bg-gradient-to-br from-rose-500 to-rose-700 text-white ' +
      'shadow-[0_2px_8px_rgba(239,68,68,0.25)] hover:shadow-[0_4px_14px_rgba(239,68,68,0.35)] ' +
      'hover:from-rose-400 hover:to-rose-600 ' +
      'active:scale-[0.97]',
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
