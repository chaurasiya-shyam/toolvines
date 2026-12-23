interface HeroStatsBarProps {
  toolCount: number;
  categoryCount: number;
  localCount: number;
}

export function HeroStatsBar({ toolCount, categoryCount, localCount }: HeroStatsBarProps) {
  const stats = [
    { value: `${toolCount}+`, label: 'Free tools', tone: 'text-indigo-600 dark:text-indigo-400' },
    { value: `${localCount}+`, label: 'Run on your device', tone: 'text-emerald-700 dark:text-emerald-400' },
    { value: String(categoryCount), label: 'Categories', tone: 'text-purple-600 dark:text-purple-400' },
  ];

  return (
    <dl className="mt-7 grid max-w-sm grid-cols-3 gap-2 rounded-2xl border border-slate-200/90 bg-white/95 p-3 shadow-[0_10px_30px_rgba(0,0,0,0.06)] dark:border-slate-800/90 dark:bg-slate-900/95">
      {stats.map((stat) => (
        <div key={stat.label} className="flex flex-col-reverse items-center justify-end p-2 text-center">
          <dt className="mt-0.5 text-[11px] font-bold leading-tight text-slate-600 dark:text-slate-400">{stat.label}</dt>
          <dd className={`text-xl font-black tracking-tight sm:text-2xl ${stat.tone}`}>{stat.value}</dd>
        </div>
      ))}
    </dl>
  );
}
