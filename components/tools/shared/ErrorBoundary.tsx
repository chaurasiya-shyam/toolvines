'use client';

import React, { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertCircle, RotateCcw } from 'lucide-react';
import { ActionBtn } from './ActionBtn';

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
        <div className="rounded-2xl border border-red-200 bg-red-50/50 p-6 text-center max-w-2xl mx-auto my-8 shadow-xs">
          <div className="flex justify-center mb-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-red-100 text-red-600">
              <AlertCircle className="h-6 w-6" />
            </div>
          </div>
          <h3 className="text-lg font-bold text-slate-900">Something went wrong</h3>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            An unexpected error occurred while running this tool. You can try resetting the tool or check your inputs.
          </p>
          {this.state.error && (
            <div className="mt-4 overflow-hidden rounded-xl border border-red-100 bg-white p-3 text-left">
              <p className="font-mono text-xs text-red-700 break-words">
                {this.state.error.name}: {this.state.error.message}
              </p>
            </div>
          )}
          <div className="mt-6 flex justify-center">
            <ActionBtn onClick={this.handleReset} className="inline-flex items-center gap-2">
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Tool
            </ActionBtn>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
