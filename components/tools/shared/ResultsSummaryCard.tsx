import { ArrowDownToLine, BarChart3 } from 'lucide-react';
import { formatBytes } from '@/lib/tool-utils';
import type { ToolResultSummary } from '@/lib/tool-types';

type Props = {
  result: ToolResultSummary | null;
};

export function ResultsSummaryCard({ result }: Props) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
      <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">Output Summary</h2>
      {!result ? (
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">Process a file to see before/after stats and output details.</p>
      ) : (
        <div className="mt-4 space-y-3">
          <p className="wrap-break-word text-sm font-semibold text-slate-800 dark:text-slate-200">{result.title}</p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700 wrap-break-word dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-300">
              Before: {result.inputSizeBytes ? formatBytes(result.inputSizeBytes) : '-'}
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700 wrap-break-word dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-300">
              After: {result.outputSizeBytes ? formatBytes(result.outputSizeBytes) : '-'}
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700 wrap-break-word dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-300">
              Dimensions: {result.inputDimensions ?? '-'} to {result.outputDimensions ?? '-'}
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-300">
              Saved: {result.percentSaved !== undefined ? `${result.percentSaved.toFixed(1)}%` : '-'}
            </div>
          </div>
          {(result.modeLabel || result.targetLabel || result.statusLabel || result.outputCount !== undefined) ? (
            <div className="grid gap-2 text-xs text-slate-600 sm:grid-cols-2 dark:text-slate-400">
              <p className="rounded-lg border border-slate-200 bg-white px-3 py-2 dark:border-slate-800 dark:bg-slate-900">Mode: {result.modeLabel ?? '-'}</p>
              <p className="rounded-lg border border-slate-200 bg-white px-3 py-2 dark:border-slate-800 dark:bg-slate-900">Target: {result.targetLabel ?? '-'}</p>
              <p className="rounded-lg border border-slate-200 bg-white px-3 py-2 dark:border-slate-800 dark:bg-slate-900">Status: {result.statusLabel ?? '-'}</p>
              <p className="rounded-lg border border-slate-200 bg-white px-3 py-2 dark:border-slate-800 dark:bg-slate-900">Files processed: {result.outputCount ?? 1}</p>
            </div>
          ) : null}
          <div className="flex flex-wrap gap-2 text-xs text-slate-600 dark:text-slate-400">
            <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1 dark:border-slate-800 dark:bg-slate-900">
              <BarChart3 className="h-3.5 w-3.5" />
              Output format: {result.outputFormat ?? '-'}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1 dark:border-slate-800 dark:bg-slate-900">
              <ArrowDownToLine className="h-3.5 w-3.5" />
              Ready to download
            </span>
          </div>
        </div>
      )}
    </section>
  );
}
