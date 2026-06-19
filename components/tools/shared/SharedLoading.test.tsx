import { describe, it, expect, vi } from 'vitest';
import { render } from '@testing-library/react';
import { screen, fireEvent } from '@testing-library/dom';
import React from 'react';
import { LoadingSpinner, ProgressBar, SkeletonLoader, EmptyState, ErrorState } from './SharedLoading';

describe('SharedLoading Components', () => {
  it('should render LoadingSpinner correctly', () => {
    const { container } = render(<LoadingSpinner size={32} />);
    const svg = container.querySelector('svg');
    expect(svg).toBeInTheDocument();
    expect(svg).toHaveClass('animate-spin');
  });

  it('should render ProgressBar with correct progress width', () => {
    render(<ProgressBar progress={65} label="Uploading PDF files..." />);

    expect(screen.getByText('Uploading PDF files...')).toBeInTheDocument();
    expect(screen.getByText('65%')).toBeInTheDocument();

    const progressPercentLabel = screen.getByText('65%');
    const containerDiv = progressPercentLabel.parentElement;
    const progressTrack = containerDiv?.nextSibling?.firstChild as HTMLElement;
    expect(progressTrack).toHaveStyle({ width: '65%' });
  });

  it('should render SkeletonLoader with correct number of rows', () => {
    const { container } = render(<SkeletonLoader rows={4} />);
    const parent = container.firstChild as HTMLElement;
    expect(parent).toHaveClass('animate-pulse');
    const rows = container.querySelectorAll('.space-y-2');
    expect(rows.length).toBe(4);
  });

  it('should render EmptyState content', () => {
    render(<EmptyState title="Queue Empty" description="Drag some pictures to build a collage" />);
    expect(screen.getByText('Queue Empty')).toBeInTheDocument();
    expect(screen.getByText('Drag some pictures to build a collage')).toBeInTheDocument();
  });

  it('should render ErrorState and handle retry clicks', () => {
    const handleRetry = vi.fn();
    render(<ErrorState message="Connection timed out" onRetry={handleRetry} />);

    expect(screen.getByText('Connection timed out')).toBeInTheDocument();

    const button = screen.getByRole('button', { name: /Retry Task/i });
    fireEvent.click(button);
    expect(handleRetry).toHaveBeenCalled();
  });
});
