import { getJsonStats } from '@/lib/json/stats';

export function JsonStats({ input }: { input: string }) {
  const stats = getJsonStats(input);

  const items = [
    { label: 'Characters', value: stats.characters.toLocaleString() },
    { label: 'Lines', value: stats.lines.toLocaleString() },
    { label: 'File Size', value: `${(stats.fileSizeBytes / 1024).toFixed(2)} KB` },
    { label: 'Keys', value: stats.keyCount.toLocaleString() },
    { label: 'Objects', value: stats.objectCount.toLocaleString() },
    { label: 'Arrays', value: stats.arrayCount.toLocaleString() },
    { label: 'Nesting Depth', value: stats.nestingDepth.toLocaleString() },
  ];

  return (
    <div className="grid grid-cols-2 gap-2 md:grid-cols-4 xl:grid-cols-7">
      {items.map((item) => (
        <article key={item.label} className="rounded-xl border border-slate-200 bg-white p-3">
          <p className="text-xs text-slate-500">{item.label}</p>
          <p className="text-sm font-semibold text-slate-900">{item.value}</p>
        </article>
      ))}
    </div>
  );
}
