import { useMemo } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { diffJson, toJsonPatch } from '@/lib/json/diff';

export function JsonDiffViewer({ inputA, inputB }: { inputA: string; inputB: string }) {
  const diff = useMemo(() => diffJson(inputA, inputB), [inputA, inputB]);

  if (!diff.ok) {
    return <p className="text-sm text-red-600">{diff.error}</p>;
  }

  const patch = JSON.stringify(toJsonPatch(diff.entries), null, 2);

  return (
    <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-3">
      <div className="grid gap-2 md:grid-cols-3">
        <article className="rounded-lg border border-emerald-200 bg-emerald-50 p-2 text-xs text-emerald-700">Added: {diff.summary.added}</article>
        <article className="rounded-lg border border-red-200 bg-red-50 p-2 text-xs text-red-700">Removed: {diff.summary.removed}</article>
        <article className="rounded-lg border border-amber-200 bg-amber-50 p-2 text-xs text-amber-700">Modified: {diff.summary.modified}</article>
      </div>
      <div className="max-h-[46vh] overflow-auto space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-2">
        {diff.entries.map((entry) => (
          <article key={`${entry.type}-${entry.path}`} className="rounded-lg border border-slate-200 bg-white p-2 text-xs">
            <p className="font-semibold text-slate-700">{entry.type.toUpperCase()} - {entry.path}</p>
            {entry.before !== undefined ? <p className="text-slate-500">Before: {JSON.stringify(entry.before)}</p> : null}
            {entry.after !== undefined ? <p className="text-slate-500">After: {JSON.stringify(entry.after)}</p> : null}
          </article>
        ))}
      </div>
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold text-slate-700">RFC6902 JSON Patch</p>
        <CopyBtn value={patch} />
      </div>
      <pre className="max-h-[32vh] overflow-auto rounded-xl border border-slate-200 bg-slate-50 p-2 text-xs text-slate-700">{patch}</pre>
    </div>
  );
}
