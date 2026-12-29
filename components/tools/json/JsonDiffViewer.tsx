import { useMemo, useState } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { diffJson, toJsonPatch } from '@/lib/json/diff';
import { Plus, Minus, Edit3, Check, Copy } from 'lucide-react';
import { copyText } from '@/lib/clipboard';

function CopyPathBtn({ path }: { path: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    if (!(await copyText(path))) return;
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
  };
  return (
    <button
      type="button"
      onClick={copy}
      title="Copy JSON Path"
      className="inline-flex items-center gap-1 text-[10px] text-slate-400 hover:text-indigo-600 transition dark:hover:text-indigo-400"
    >
      {copied ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
      <span className="font-mono">{path}</span>
    </button>
  );
}

export function JsonDiffViewer({ inputA, inputB }: { inputA: string; inputB: string }) {
  const diff = useMemo(() => diffJson(inputA, inputB), [inputA, inputB]);
  const [filterType, setFilterType] = useState<'all' | 'added' | 'removed' | 'modified'>('all');

  if (!diff.ok) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs font-semibold text-red-600 dark:border-red-900 dark:bg-red-950/40 dark:text-red-400">
        {diff.error}
      </div>
    );
  }

  const patch = JSON.stringify(toJsonPatch(diff.entries), null, 2);

  const filteredEntries = diff.entries.filter((entry) => {
    if (filterType === 'all') return true;
    return entry.type === filterType;
  });

  return (
    <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
      {/* Summary Counters */}
      <div className="grid gap-3 sm:grid-cols-4">
        <button
          type="button"
          onClick={() => setFilterType('all')}
          className={`flex items-center justify-between rounded-xl border p-3 transition text-left cursor-pointer ${
            filterType === 'all' ? 'border-indigo-500 bg-indigo-50 ring-2 ring-indigo-200 dark:bg-indigo-950/40' : 'border-slate-200 bg-slate-50 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950/40 dark:hover:bg-slate-800'
          }`}
        >
          <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Total Differences</span>
          <span className="rounded-lg bg-indigo-600 px-2 py-0.5 text-xs font-bold text-white">
            {diff.entries.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setFilterType('added')}
          className={`flex items-center justify-between rounded-xl border p-3 transition text-left cursor-pointer ${
            filterType === 'added' ? 'border-emerald-500 bg-emerald-50 ring-2 ring-emerald-200 dark:bg-emerald-950/40' : 'border-emerald-100 bg-emerald-50/50 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:border-emerald-900 dark:hover:bg-emerald-950/60'
          }`}
        >
          <span className="flex items-center gap-1.5 text-xs font-bold text-emerald-800 dark:text-emerald-300">
            <Plus className="h-4 w-4 text-emerald-600 dark:text-emerald-400" /> Added
          </span>
          <span className="rounded-lg bg-emerald-600 px-2 py-0.5 text-xs font-bold text-white">
            {diff.summary.added}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setFilterType('removed')}
          className={`flex items-center justify-between rounded-xl border p-3 transition text-left cursor-pointer ${
            filterType === 'removed' ? 'border-red-500 bg-red-50 ring-2 ring-red-200 dark:bg-red-950/40' : 'border-red-100 bg-red-50/50 hover:bg-red-100 dark:bg-red-950/40 dark:border-red-900 dark:hover:bg-red-950/60'
          }`}
        >
          <span className="flex items-center gap-1.5 text-xs font-bold text-red-800 dark:text-red-300">
            <Minus className="h-4 w-4 text-red-600 dark:text-red-400" /> Removed
          </span>
          <span className="rounded-lg bg-red-600 px-2 py-0.5 text-xs font-bold text-white">
            {diff.summary.removed}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setFilterType('modified')}
          className={`flex items-center justify-between rounded-xl border p-3 transition text-left cursor-pointer ${
            filterType === 'modified' ? 'border-amber-500 bg-amber-50 ring-2 ring-amber-200 dark:bg-amber-950/40' : 'border-amber-100 bg-amber-50/50 hover:bg-amber-100 dark:bg-amber-950/40 dark:border-amber-900 dark:hover:bg-amber-950/60'
          }`}
        >
          <span className="flex items-center gap-1.5 text-xs font-bold text-amber-800 dark:text-amber-200">
            <Edit3 className="h-4 w-4 text-amber-600 dark:text-amber-400" /> Modified
          </span>
          <span className="rounded-lg bg-amber-600 px-2 py-0.5 text-xs font-bold text-white">
            {diff.summary.modified}
          </span>
        </button>
      </div>

      {/* Visual Diff Entries List */}
      <div className="max-h-[400px] overflow-auto space-y-2 rounded-xl border border-slate-200 bg-slate-50/50 p-3 dark:border-slate-800 dark:bg-slate-950/40">
        {filteredEntries.length === 0 ? (
          <p className="py-8 text-center text-xs text-slate-400 font-semibold">
            {diff.entries.length === 0 ? 'Both JSON payloads are identical!' : 'No entries matching filter.'}
          </p>
        ) : (
          filteredEntries.map((entry, idx) => {
            const isAdd = entry.type === 'added';
            const isRemove = entry.type === 'removed';
            const isReplace = entry.type === 'modified';

            const bgClass = isAdd
              ? 'border-emerald-200 bg-emerald-50/70 text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300'
              : isRemove
              ? 'border-red-200 bg-red-50/70 text-red-900 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300'
              : 'border-amber-200 bg-amber-50/70 text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200';

            const badgeClass = isAdd
              ? 'bg-emerald-600 text-white'
              : isRemove
              ? 'bg-red-600 text-white'
              : 'bg-amber-600 text-white';

            return (
              <div key={idx} className={`rounded-xl border p-3 transition-all ${bgClass}`}>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/5 pb-2 mb-2">
                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${badgeClass}`}>
                      {entry.type}
                    </span>
                    <CopyPathBtn path={entry.path} />
                  </div>
                </div>

                <div className="font-mono text-xs space-y-1">
                  {entry.before !== undefined && (
                    <div className="flex items-start gap-2 text-red-700 bg-red-100/50 p-1.5 rounded-lg dark:text-red-300 dark:bg-red-950/40">
                      <span className="font-bold select-none text-red-500">−</span>
                      <span className="break-all">{JSON.stringify(entry.before)}</span>
                    </div>
                  )}
                  {entry.after !== undefined && (
                    <div className="flex items-start gap-2 text-emerald-700 bg-emerald-100/50 p-1.5 rounded-lg dark:text-emerald-300 dark:bg-emerald-950/40">
                      <span className="font-bold select-none text-emerald-500">+</span>
                      <span className="break-all">{JSON.stringify(entry.after)}</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* RFC 6902 Patch Output */}
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950/40">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-bold text-slate-700 dark:text-slate-300">RFC 6902 JSON Patch</span>
          <CopyBtn value={patch} />
        </div>
        <pre className="max-h-[160px] overflow-auto font-mono text-xs text-slate-700 bg-white p-2.5 rounded-lg border border-slate-200 dark:text-slate-300 dark:bg-slate-900 dark:border-slate-800">
          {patch}
        </pre>
      </div>
    </div>
  );
}
