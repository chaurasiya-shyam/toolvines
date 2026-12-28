import React from 'react';
import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { ErrorBoundary } from './ErrorBoundary';
const mocks = vi.hoisted(() => ({ trackToolEvent: vi.fn(), readConsent: vi.fn() }));
vi.mock('@/lib/analytics/tool-events', () => ({ trackToolEvent: mocks.trackToolEvent }));
vi.mock('@/lib/consent', () => ({ readConsent: mocks.readConsent }));

function Broken(): never {
  throw new Error('private document filename and contents');
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => vi.restoreAllMocks());

test('preserves recovery UI and does not report without analytics consent', () => {
  mocks.readConsent.mockReturnValue(null);
  render(<ErrorBoundary toolId="pdf-merger"><Broken /></ErrorBoundary>);
  expect(screen.getByText('Something went wrong')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Try again' })).toBeTruthy();
  expect(mocks.trackToolEvent).not.toHaveBeenCalled();
});

test('reports fixed aggregate event only after affirmative consent', () => {
  mocks.readConsent.mockReturnValue({ analytics: true, ads: false });
  render(<ErrorBoundary toolId="pdf-merger"><Broken /></ErrorBoundary>);
  expect(mocks.trackToolEvent).toHaveBeenCalledWith('error', { toolId: 'pdf-merger', status: 'error', source: 'error-boundary' });
  expect(JSON.stringify(mocks.trackToolEvent.mock.calls)).not.toContain('private document');
});
