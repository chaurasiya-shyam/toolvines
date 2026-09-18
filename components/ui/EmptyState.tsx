import Link from 'next/link';
import { SearchX } from 'lucide-react';

interface EmptyStateProps {
  title?: string;
  message?: string;
  actionLabel?: string;
  actionHref?: string;
  onAction?: () => void;
}

export function EmptyState({
  title = 'No tools found',
  message = 'Try adjusting your search terms or explore categories below.',
  actionLabel,
  actionHref,
  onAction,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 text-center rounded-3xl border border-dashed border-slate-300 dark:border-slate-800 bg-white/60 dark:bg-slate-900/60 backdrop-blur-md shadow-xs">
      <div className="h-16 w-16 rounded-2xl bg-gradient-to-tr from-indigo-500/15 via-purple-500/15 to-cyan-500/15 border border-indigo-200/80 dark:border-indigo-900/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mb-4 shadow-sm animate-float">
        <SearchX className="h-8 w-8" />
      </div>
      <h3 className="text-lg font-black tracking-tight text-slate-900 dark:text-white">{title}</h3>
      <p className="mt-1.5 text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-sm font-medium leading-relaxed">{message}</p>
      {actionLabel && actionHref && (
        <Link
          href={actionHref}
          className="tv-btn-primary mt-6 !h-10 !px-5 !text-xs !font-bold"
        >
          {actionLabel}
        </Link>
      )}
      {actionLabel && onAction && !actionHref && (
        <button
          type="button"
          onClick={onAction}
          className="tv-btn-primary mt-6 !h-10 !px-5 !text-xs !font-bold cursor-pointer"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
