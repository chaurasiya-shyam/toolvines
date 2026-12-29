'use client';

import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertCircle, RotateCcw } from 'lucide-react';
import { ActionBtn } from './ActionBtn';
import { reloadOnceForChunkError } from '@/lib/runtime/chunk-reload';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  onReset?: () => void;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    if (reloadOnceForChunkError(error)) return;
    console.error('[ErrorBoundary caught an error]:', error, errorInfo);
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: null });
    if (this.props.onReset) {
      this.props.onReset();
    }
  };

  public render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <RecoveryUI
          error={this.state.error || 'Unknown Error'}
          onReset={this.handleReset}
        />
      );
    }

    return this.props.children;
  }
}

interface RetryActionProps {
  onClick: () => void;
  label?: string;
  className?: string;
}

export function RetryAction({ onClick, label = 'Retry Action', className = '' }: RetryActionProps) {
  return (
    <ActionBtn onClick={onClick} className={`inline-flex items-center gap-2 ${className}`}>
      <RotateCcw className="h-3.5 w-3.5" />
      {label}
    </ActionBtn>
  );
}

interface RecoveryUIProps {
  error: Error | string;
  onReset: () => void;
  title?: string;
  message?: string;
}

export function RecoveryUI({
  error,
  onReset,
  title = 'Something went wrong',
  message = 'An unexpected error occurred while running this tool. You can try resetting the tool or check your inputs.',
}: RecoveryUIProps) {
  const errMsg = typeof error === 'string' ? error : error.message;
  const errName = typeof error === 'string' ? 'Error' : error.name;

  return (
    <div className="rounded-2xl border border-red-200 bg-red-50/50 p-6 text-center max-w-2xl mx-auto my-8 shadow-xs dark:border-red-900 dark:bg-red-950/40">
      <div className="flex justify-center mb-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-red-100 text-red-600 dark:text-red-400 dark:bg-red-950/40">
          <AlertCircle className="h-6 w-6" />
        </div>
      </div>
      <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">{title}</h3>
      <p className="mt-2 text-sm text-slate-600 leading-relaxed dark:text-slate-400">{message}</p>
      {errMsg && (
        <div className="mt-4 overflow-hidden rounded-xl border border-red-100 bg-white p-3 text-left dark:bg-slate-900 dark:border-red-900">
          <p className="font-mono text-xs text-red-700 break-words dark:text-red-300">
            {errName}: {errMsg}
          </p>
        </div>
      )}
      <div className="mt-6 flex justify-center">
        <RetryAction onClick={onReset} label="Reset Tool" />
      </div>
    </div>
  );
}

interface ErrorPageProps {
  error: Error | string;
  onReset?: () => void;
}

export function ErrorPage({ error, onReset }: ErrorPageProps) {
  const handleReload = () => {
    if (onReset) {
      onReset();
    } else {
      window.location.reload();
    }
  };

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center px-4 py-12">
      <RecoveryUI
        error={error}
        onReset={handleReload}
        title="Application Error"
        message="A critical error occurred that caused the page to crash. You can attempt to restore the application state."
      />
    </div>
  );
}
