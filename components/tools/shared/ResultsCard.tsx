'use client';

import React from 'react';
import { CopyBtn } from './CopyBtn';
import { Download, Share2 } from 'lucide-react';
import { useToast } from '../../ui/use-toast';

export interface ResultsCardMetric {
  label: string;
  value: string | number;
  isPrimary?: boolean;
  isProfit?: boolean;
}

interface ResultsCardProps {
  title: string;
  subtitle?: string;
  metrics: ResultsCardMetric[];
  chart?: React.ReactNode;
  copyValue?: string;
  shareUrl?: string;
  onDownload?: () => void;
  actionButtons?: React.ReactNode;
}

export function ResultsCard({
  title,
  subtitle,
  metrics,
  chart,
  copyValue,
  shareUrl,
  onDownload,
  actionButtons,
}: ResultsCardProps) {
  const { toast } = useToast();

  const handleShare = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast({
        title: 'Share Link Copied',
        description: 'The link with your calculation parameters has been copied to your clipboard.',
      });
    } catch {
      toast({
        title: 'Clipboard Error',
        description: 'Failed to copy link to clipboard.',
        variant: 'destructive',
      });
    }
  };

  const primaryMetric = metrics.find((m) => m.isPrimary);
  const secondaryMetrics = metrics.filter((m) => !m.isPrimary);

  return (
    <section className="tactile-card-3d rounded-2xl border border-slate-200/90 dark:border-slate-800/80 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md p-6 shadow-md">
      <div className="flex items-start justify-between">
        <div>
          <span className="text-[11px] font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-widest block font-sans">
            {title}
          </span>
          {subtitle && (
            <span className="text-[12px] text-slate-500 dark:text-slate-400 block font-sans mt-0.5">
              {subtitle}
            </span>
          )}
        </div>
        <div className="flex gap-1.5">
          {copyValue && <CopyBtn value={copyValue} />}
          {shareUrl && (
            <button
              onClick={handleShare}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 hover:border-indigo-300 dark:hover:border-indigo-600 hover:shadow-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all cursor-pointer"
              title="Share Link"
              aria-label="Share Link"
            >
              <Share2 className="h-4 w-4" />
            </button>
          )}
          {onDownload && (
            <button
              onClick={onDownload}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 hover:border-indigo-300 dark:hover:border-indigo-600 hover:shadow-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all cursor-pointer"
              title="Download Results"
              aria-label="Download Results"
            >
              <Download className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {primaryMetric && (
        <div className="mt-4">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 font-sans block">{primaryMetric.label}</span>
          <span className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-blue-700 via-indigo-600 to-violet-700 dark:from-blue-400 dark:via-indigo-400 dark:to-violet-400 font-display block mt-1">
            {primaryMetric.value}
          </span>
        </div>
      )}

      {secondaryMetrics.length > 0 && (
        <div className="mt-5 grid grid-cols-2 gap-4 border-t border-slate-100 dark:border-slate-800/80 pt-4 font-mono text-xs">
          {secondaryMetrics.map((metric, idx) => (
            <div key={idx}>
              <span className="block text-slate-500 dark:text-slate-400 font-sans font-medium">{metric.label}</span>
              <span
                className={`text-sm font-extrabold block mt-0.5 ${
                  metric.isProfit
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-slate-900 dark:text-slate-100'
                }`}
              >
                {metric.value}
              </span>
            </div>
          ))}
        </div>
      )}

      {chart && (
        <div className="mt-6 border-t border-slate-100 dark:border-slate-800/80 pt-5">
          {chart}
        </div>
      )}

      {actionButtons && (
        <div className="mt-5 flex gap-2.5 border-t border-slate-100 dark:border-slate-800/80 pt-4">
          {actionButtons}
        </div>
      )}
    </section>
  );
}
