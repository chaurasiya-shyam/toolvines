import { useMemo } from 'react';
import { getJsonStats } from '@/lib/json/stats';
import { parseJsonInput } from '@/lib/json/parser';

type JsonStatsProps = {
  input: string;
  /** Optional output JSON to show a size comparison */
  output?: string;
};

export function JsonStats({ input, output }: JsonStatsProps) {
  const inputStats = useMemo(() => getJsonStats(input), [input]);
  const outputStats = useMemo(() => (output ? getJsonStats(output) : null), [output]);

  const isInputJson = useMemo(() => parseJsonInput(input).ok, [input]);
  const structuralStats = isInputJson ? inputStats : (outputStats || inputStats);

  // Don't render until we have content
  if (!input.trim()) return null;

  const sizeKb = (bytes: number) => (bytes / 1024).toFixed(2);
  const pctChange = outputStats
    ? Math.round(((outputStats.fileSizeBytes - inputStats.fileSizeBytes) / Math.max(inputStats.fileSizeBytes, 1)) * 100)
    : null;

  const items = [
    { label: 'Characters', value: inputStats.characters.toLocaleString('en-US') },
    { label: 'Lines', value: inputStats.lines.toLocaleString('en-US') },
    {
      label: 'File Size',
      value: outputStats
        ? `${sizeKb(inputStats.fileSizeBytes)} → ${sizeKb(outputStats.fileSizeBytes)} KB`
        : `${sizeKb(inputStats.fileSizeBytes)} KB`,
      highlight:
        pctChange !== null
          ? pctChange < 0
            ? 'green'
            : pctChange > 0
              ? 'red'
              : undefined
          : undefined,
      suffix:
        pctChange !== null
          ? pctChange < 0
            ? `−${Math.abs(pctChange)}%`
            : pctChange > 0
              ? `+${pctChange}%`
              : 'same'
          : undefined,
    },
    { label: 'Keys', value: structuralStats.keyCount.toLocaleString('en-US') },
    { label: 'Objects', value: structuralStats.objectCount.toLocaleString('en-US') },
    { label: 'Arrays', value: structuralStats.arrayCount.toLocaleString('en-US') },
    { label: 'Depth', value: structuralStats.nestingDepth.toLocaleString('en-US') },
  ];

  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 xl:grid-cols-7">
      {items.map((item) => (
        <article
          key={item.label}
          className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900"
        >
          <p className="mb-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            {item.label}
          </p>
          <div className="flex items-baseline gap-1.5 flex-wrap">
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">{item.value}</p>
            {item.suffix ? (
              <span
                className={[
                  'text-[10px] font-bold rounded px-1 py-0.5',
                  item.highlight === 'green'
                    ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400'
                    : item.highlight === 'red'
                      ? 'bg-red-50 text-red-600 dark:bg-red-950/40 dark:text-red-400'
                      : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400',
                ].join(' ')}
              >
                {item.suffix}
              </span>
            ) : null}
          </div>
        </article>
      ))}
    </div>
  );
}
