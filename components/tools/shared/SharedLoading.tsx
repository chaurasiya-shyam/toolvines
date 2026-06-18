'use client';

import { RotateCcw, AlertTriangle, Inbox } from 'lucide-react';
import type { ReactNode } from 'react';
import { ActionBtn } from './ActionBtn';

interface LoadingSpinnerProps {
  size?: number;
  className?: string;
}

export function LoadingSpinner({ size = 24, className = '' }: LoadingSpinnerProps) {
  return (
    <div className={`flex items-center justify-center ${className}`}>
      <svg
        className="animate-spin text-indigo-600"
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        viewBox="0 0 24 24"
        style={{ width: size, height: size }}
      >
        <circle
          className="opacity-25"
          cx="12"
          cy="12"
          r="10"
          stroke="currentColor"
          strokeWidth="3"
        />
        <path
          className="opacity-75"
          fill="currentColor"
          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
        />
      </svg>
    </div>
  );
}

interface ProgressBarProps {
  progress: number; // 0 to 100
  label?: string;
  className?: string;
}

export function ProgressBar({ progress, label, className = '' }: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, progress));
  return (
    <div className={`w-full space-y-1.5 ${className}`}>
      <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
        <span>{label ?? 'Processing task...'}</span>
        <span>{Math.round(clamped)}%</span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
        <div
          className="h-full rounded-full bg-indigo-600 transition-all duration-300 ease-out"
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}

interface SkeletonLoaderProps {
  rows?: number;
  className?: string;
}

export function SkeletonLoader({ rows = 3, className = '' }: SkeletonLoaderProps) {
  return (
    <div className={`w-full space-y-3 animate-pulse ${className}`}>
      {Array.from({ length: rows }).map((_, idx) => (
        <div key={idx} className="space-y-2">
          <div className="h-4 w-1/3 rounded-lg bg-slate-200" />
          <div className="h-10 w-full rounded-xl bg-slate-100" />
        </div>
      ))}
    </div>
  );
}

interface EmptyStateProps {
  title?: string;
  description?: string;
  icon?: ReactNode;
  className?: string;
}

export function EmptyState({
  title = 'No content yet',
  description = 'Configure parameters or upload files on the left to preview results here.',
  icon,
  className = '',
}: EmptyStateProps) {
  return (
    <div
      className={`flex flex-col items-center justify-center p-8 text-center rounded-2xl border-2 border-dashed border-slate-200 bg-white min-h-[200px] ${className}`}
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-50 text-slate-400 mb-3 shadow-xs border border-slate-100">
        {icon ?? <Inbox className="h-5 w-5" />}
      </div>
      <h3 className="text-sm font-bold text-slate-800 leading-snug">{title}</h3>
      <p className="mt-1 max-w-xs text-xs text-slate-500 leading-relaxed">{description}</p>
    </div>
  );
}

interface ErrorStateProps {
  message: string;
  onRetry?: () => void;
  title?: string;
  className?: string;
}

export function ErrorState({
  message,
  onRetry,
  title = 'Operation Failed',
  className = '',
}: ErrorStateProps) {
  return (
    <div
      className={`flex flex-col items-center justify-center p-6 text-center rounded-2xl border border-red-200 bg-red-50/40 min-h-[180px] ${className}`}
    >
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-100 text-red-600 mb-3">
        <AlertTriangle className="h-5 w-5" />
      </div>
      <h3 className="text-xs font-black uppercase tracking-widest text-red-600">{title}</h3>
      <p className="mt-1 max-w-sm text-xs font-medium text-red-700 leading-relaxed">{message}</p>
      {onRetry && (
        <ActionBtn
          onClick={onRetry}
          className="mt-4 inline-flex items-center gap-1.5 text-xs py-1.5"
        >
          <RotateCcw className="h-3 w-3" />
          Retry Task
        </ActionBtn>
      )}
    </div>
  );
}
