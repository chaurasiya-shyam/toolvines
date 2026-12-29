type Series = { label: string; values: number[]; line: string; area?: string; dot: string; dashed?: boolean };

const W = 640;
const H = 220;
const PAD = { left: 8, right: 8, top: 10, bottom: 10 };

function shortRupees(value: number) {
  if (value >= 1e7) return `₹${(value / 1e7).toFixed(1)} Cr`;
  if (value >= 1e5) return `₹${(value / 1e5).toFixed(1)} L`;
  if (value >= 1e3) return `₹${(value / 1e3).toFixed(0)}K`;
  return `₹${Math.round(value)}`;
}

/** Year-by-year graph. `years` gives the position of each value, starting at 0. */
export function YearGraph({ title, years, series }: { title: string; years: number[]; series: Series[] }) {
  const lastYear = years.at(-1) ?? 0;
  const top = Math.max(...series.flatMap((entry) => entry.values), 1);
  if (years.length < 2 || lastYear <= 0 || !Number.isFinite(top)) return null;

  const x = (year: number) => PAD.left + (year / lastYear) * (W - PAD.left - PAD.right);
  const y = (value: number) => H - PAD.bottom - (value / top) * (H - PAD.top - PAD.bottom);
  const path = (values: number[]) => values.map((value, i) => `${i ? 'L' : 'M'}${x(years[i]).toFixed(1)},${y(value).toFixed(1)}`).join(' ');
  const summary = series.map((entry) => `${entry.label} ends at ${shortRupees(entry.values.at(-1) ?? 0)}`).join('. ');

  return (
    <figure className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-900">
      <figcaption className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">{title}</span>
        <span className="flex flex-wrap gap-x-4 text-xs text-slate-600 dark:text-slate-300">
          {series.map((entry) => (
            <span key={entry.label} className="inline-flex items-center gap-1.5">
              <span className={`h-2.5 w-2.5 rounded-full ${entry.dot}`} aria-hidden />
              {entry.label}
            </span>
          ))}
        </span>
      </figcaption>
      <div className="mt-4 flex gap-2 text-xs text-slate-600 dark:text-slate-300">
        <div className="flex w-14 shrink-0 flex-col justify-between text-right" aria-hidden>
          <span>{shortRupees(top)}</span>
          <span>{shortRupees(top / 2)}</span>
          <span>₹0</span>
        </div>
        <div className="min-w-0 flex-1">
          <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="h-44 w-full" role="img" aria-label={`${title}, 0 to ${lastYear} years. ${summary}.`}>
            {[0, 0.5, 1].map((part) => (
              <line key={part} x1={0} x2={W} y1={y(top * part)} y2={y(top * part)} className="stroke-slate-200 dark:stroke-slate-700" vectorEffect="non-scaling-stroke" />
            ))}
            {series.map((entry) => (
              <g key={entry.label}>
                {entry.area ? <path d={`${path(entry.values)} L${x(lastYear)},${y(0)} L${x(0)},${y(0)} Z`} className={entry.area} /> : null}
                <path d={path(entry.values)} fill="none" strokeWidth={2.5} strokeDasharray={entry.dashed ? '6 4' : undefined} strokeLinejoin="round" className={entry.line} vectorEffect="non-scaling-stroke" />
              </g>
            ))}
          </svg>
          <div className="mt-1 flex justify-between" aria-hidden>
            <span>Start</span>
            {lastYear > 1 ? <span>Year {Number((lastYear / 2).toFixed(1))}</span> : null}
            <span>Year {lastYear}</span>
          </div>
        </div>
      </div>
    </figure>
  );
}
