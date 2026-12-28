'use client';

import React, { Component, type ReactNode } from 'react';
import { trackToolEvent } from '@/lib/analytics/tool-events';
import { readConsent } from '@/lib/consent';
import { reloadOnceForChunkError } from '@/lib/runtime/chunk-reload';

interface Props {
  children?: ReactNode;
  fallback?: ReactNode;
  toolId?: string;
}

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
  };

  public static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  public componentDidCatch(error: Error) {
    // A chunk from an older deploy: one reload fetches the current build.
    if (reloadOnceForChunkError(error)) return;
    // No exception messages, stack traces, filenames or document contents leave
    // the render boundary. Optional telemetry records only the aggregate event.
    console.warn('A ToolVines tool could not render.');
    if (!readConsent()?.analytics) return;
    try {
      const id = this.props.toolId ?? 'site-wide';
      if (/^[a-z0-9][a-z0-9_-]{0,79}$/i.test(id)) {
        trackToolEvent('error', { toolId: id, status: 'error', source: 'error-boundary' });
      }
    } catch {
      // Telemetry failure must not interfere with the recovery UI.
    }
  }

  public render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-rose-200/80 bg-rose-50/50 p-8 text-center backdrop-blur-xs dark:border-rose-900/30 dark:bg-rose-950/20">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-rose-100 text-rose-600 dark:bg-rose-900/50 dark:text-rose-400">
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-white">Something went wrong</h3>
          <p className="mt-2 max-w-md text-sm text-slate-600 dark:text-slate-400">
            An error occurred while running this tool. Try refreshing the page, or contact support if the issue persists.
          </p>
          <button
            onClick={() => this.setState({ hasError: false })}
            className="mt-5 inline-flex h-9 items-center justify-center rounded-lg bg-indigo-600 px-4 text-sm font-semibold text-white shadow-md shadow-indigo-500/20 hover:bg-indigo-700 transition"
          >
            Try again
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
