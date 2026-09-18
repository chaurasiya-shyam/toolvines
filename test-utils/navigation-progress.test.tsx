/* eslint-disable @next/next/no-html-link-for-pages */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, act, fireEvent } from '@testing-library/react';
import React from 'react';
import {
  NavigationProgressProvider,
  triggerNavigationProgress,
  stopNavigationProgress,
  useNavigationProgress,
} from '@/components/navigation-progress';

let currentMockPathname = '/';
let currentMockSearchParams = new URLSearchParams();

vi.mock('next/navigation', () => ({
  usePathname: () => currentMockPathname,
  useSearchParams: () => currentMockSearchParams,
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn(),
  }),
}));

function TestConsumer() {
  const { isNavigating, progress, startNavigation, stopNavigation } = useNavigationProgress();
  return (
    <div>
      <span data-testid="is-navigating">{String(isNavigating)}</span>
      <span data-testid="progress-val">{Math.round(progress)}</span>
      <button data-testid="btn-start" onClick={() => startNavigation()}>
        Start
      </button>
      <button data-testid="btn-stop" onClick={() => stopNavigation()}>
        Stop
      </button>
      <a href="/categories/developer-tools" data-testid="internal-link">
        Dev Tools
      </a>
      <a href="/#section" data-testid="hash-link">
        Hash Link
      </a>
      <a href="https://external.com/page" target="_blank" rel="noreferrer" data-testid="external-link">
        External Link
      </a>
    </div>
  );
}

describe('NavigationProgress System', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    currentMockPathname = '/';
    currentMockSearchParams = new URLSearchParams();
  });

  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
  });

  it('renders children and starts in idle state without duplicate HUD elements', () => {
    render(
      <NavigationProgressProvider>
        <TestConsumer />
      </NavigationProgressProvider>
    );

    expect(screen.getByTestId('is-navigating').textContent).toBe('false');
    expect(screen.getByTestId('progress-val').textContent).toBe('0');
    // Ensure no floating HUD capsule ("Opening...") exists in the DOM
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('starts navigation and trickles progress forward realistically', () => {
    render(
      <NavigationProgressProvider>
        <TestConsumer />
      </NavigationProgressProvider>
    );

    act(() => {
      screen.getByTestId('btn-start').click();
    });

    expect(screen.getByTestId('is-navigating').textContent).toBe('true');
    const initialProgress = Number(screen.getByTestId('progress-val').textContent);
    expect(initialProgress).toBeGreaterThanOrEqual(20);

    // Advance time by 400ms to allow trickle ticks
    act(() => {
      vi.advanceTimersByTime(400);
    });

    const trickledProgress = Number(screen.getByTestId('progress-val').textContent);
    expect(trickledProgress).toBeGreaterThan(initialProgress);
    expect(trickledProgress).toBeLessThanOrEqual(98);
  });

  it('completes navigation to 100% and fades out when stopNavigation is called', () => {
    render(
      <NavigationProgressProvider>
        <TestConsumer />
      </NavigationProgressProvider>
    );

    act(() => {
      screen.getByTestId('btn-start').click();
    });

    expect(screen.getByTestId('is-navigating').textContent).toBe('true');

    act(() => {
      screen.getByTestId('btn-stop').click();
    });

    // Immediately hits 100%
    expect(screen.getByTestId('progress-val').textContent).toBe('100');

    // After 180ms hold + 250ms fadeout, state resets to idle (0)
    act(() => {
      vi.advanceTimersByTime(500);
    });

    expect(screen.getByTestId('is-navigating').textContent).toBe('false');
    expect(screen.getByTestId('progress-val').textContent).toBe('0');
  });

  it('auto-completes via RouteWatcher when pathname changes', () => {
    const { rerender } = render(
      <NavigationProgressProvider>
        <TestConsumer />
      </NavigationProgressProvider>
    );

    act(() => {
      screen.getByTestId('btn-start').click();
    });

    expect(screen.getByTestId('is-navigating').textContent).toBe('true');

    // Simulate Next.js navigating to a new pathname
    currentMockPathname = '/tools/image-compressor';
    rerender(
      <NavigationProgressProvider>
        <TestConsumer />
      </NavigationProgressProvider>
    );

    // RouteWatcher fires and marks completion
    expect(screen.getByTestId('progress-val').textContent).toBe('100');

    act(() => {
      vi.advanceTimersByTime(500);
    });

    expect(screen.getByTestId('is-navigating').textContent).toBe('false');
    expect(screen.getByTestId('progress-val').textContent).toBe('0');
  });

  it('auto-completes via RouteWatcher when searchParams change', () => {
    const { rerender } = render(
      <NavigationProgressProvider>
        <TestConsumer />
      </NavigationProgressProvider>
    );

    act(() => {
      screen.getByTestId('btn-start').click();
    });

    expect(screen.getByTestId('is-navigating').textContent).toBe('true');

    // Simulate query parameter change (e.g. search / filter update)
    currentMockSearchParams = new URLSearchParams('query=compressor');
    rerender(
      <NavigationProgressProvider>
        <TestConsumer />
      </NavigationProgressProvider>
    );

    // RouteWatcher fires and marks completion
    expect(screen.getByTestId('progress-val').textContent).toBe('100');

    act(() => {
      vi.advanceTimersByTime(500);
    });

    expect(screen.getByTestId('is-navigating').textContent).toBe('false');
    expect(screen.getByTestId('progress-val').textContent).toBe('0');
  });

  it('auto-completes via safety watchdog after 4.5s so navigation is never stuck', () => {
    render(
      <NavigationProgressProvider>
        <TestConsumer />
      </NavigationProgressProvider>
    );

    act(() => {
      triggerNavigationProgress('Loading...');
    });

    expect(screen.getByTestId('is-navigating').textContent).toBe('true');

    // Advance past the 4.5s watchdog threshold
    act(() => {
      vi.advanceTimersByTime(4600);
    });

    expect(screen.getByTestId('progress-val').textContent).toBe('100');

    // Advance through fadeout reset
    act(() => {
      vi.advanceTimersByTime(500);
    });

    expect(screen.getByTestId('is-navigating').textContent).toBe('false');
    expect(screen.getByTestId('progress-val').textContent).toBe('0');
  });

  it('intercepts valid document link clicks and starts progress', () => {
    render(
      <NavigationProgressProvider>
        <TestConsumer />
      </NavigationProgressProvider>
    );

    const internalLink = screen.getByTestId('internal-link');
    act(() => {
      fireEvent.click(internalLink);
    });

    expect(screen.getByTestId('is-navigating').textContent).toBe('true');
    expect(Number(screen.getByTestId('progress-val').textContent)).toBeGreaterThanOrEqual(20);
  });

  it('ignores external target blank and hash links', () => {
    render(
      <NavigationProgressProvider>
        <TestConsumer />
      </NavigationProgressProvider>
    );

    const extLink = screen.getByTestId('external-link');
    act(() => {
      fireEvent.click(extLink);
    });
    expect(screen.getByTestId('is-navigating').textContent).toBe('false');

    const hashLink = screen.getByTestId('hash-link');
    act(() => {
      fireEvent.click(hashLink);
    });
    expect(screen.getByTestId('is-navigating').textContent).toBe('false');
  });
});
