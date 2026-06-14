import { ArrowDownToLine, BarChart3 } from 'lucide-react';
import { formatBytes } from '@/lib/tool-utils';
import type { ToolResultSummary } from '@/lib/tool-types';

type Props = {
  result: ToolResultSummary | null;
};

export function ResultsSummaryCard({ result }: Props) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5">
      <h2 className="text-xl font-bold text-slate-900">Results Section</h2>
      {!result ? (
        <p className="mt-2 text-sm text-slate-600">Your output metrics will appear here after processing.</p>
      ) : (
        <div className="mt-4 space-y-3">
          <p className="wrap-break-word text-sm font-semibold text-slate-800">{result.title}</p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700 wrap-break-word">
              Before: {result.inputSizeBytes ? formatBytes(result.inputSizeBytes) : '-'}
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700 wrap-break-word">
              After: {result.outputSizeBytes ? formatBytes(result.outputSizeBytes) : '-'}
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700 wrap-break-word">
              Dimensions: {result.inputDimensions ?? '-'} to {result.outputDimensions ?? '-'}
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">
              Saved: {result.percentSaved !== undefined ? `${result.percentSaved.toFixed(1)}%` : '-'}
            </div>
          </div>
          <div className="flex flex-wrap gap-2 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1">
              <BarChart3 className="h-3.5 w-3.5" />
              Output format: {result.outputFormat ?? '-'}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1">
              <ArrowDownToLine className="h-3.5 w-3.5" />
              Ready to download
            </span>
          </div>
        </div>
      )}
    </section>
  );
}
