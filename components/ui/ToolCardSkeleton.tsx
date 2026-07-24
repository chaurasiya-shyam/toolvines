export function ToolCardSkeleton() {
  return (
    <div className="tv-skeleton rounded-2xl p-4 min-h-[152px] border border-slate-200 dark:border-slate-800 bg-card flex flex-col justify-between">
      <div>
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="h-10 w-10 rounded-xl bg-slate-200 dark:bg-slate-700 shrink-0" />
          <div className="h-4 w-12 rounded-full bg-slate-200 dark:bg-slate-700" />
        </div>
        <div className="h-4 w-3/4 rounded bg-slate-200 dark:bg-slate-700 mb-2" />
        <div className="h-3 w-full rounded bg-slate-200 dark:bg-slate-700 mb-1" />
        <div className="h-3 w-2/3 rounded bg-slate-200 dark:bg-slate-700" />
      </div>
      <div className="flex items-center justify-between pt-3 mt-3 border-t border-slate-100 dark:border-slate-800">
        <div className="h-4 w-20 rounded-full bg-slate-200 dark:bg-slate-700" />
        <div className="h-4 w-16 rounded-full bg-slate-200 dark:bg-slate-700" />
      </div>
    </div>
  );
}
