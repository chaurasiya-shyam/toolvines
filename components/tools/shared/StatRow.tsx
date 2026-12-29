export function StatRow({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className={`flex min-w-0 items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm ${highlight ? 'bg-indigo-50 text-indigo-700 font-semibold dark:bg-indigo-950/40 dark:text-indigo-300' : 'bg-slate-50 text-slate-700 dark:bg-slate-950/40 dark:text-slate-300'}`}>
      <span className="shrink-0 text-slate-500 dark:text-slate-400">{label}</span>
      <span className="min-w-0 truncate text-right font-semibold">{value}</span>
    </div>
  );
}
