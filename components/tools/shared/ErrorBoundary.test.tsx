import { render } from '@testing-library/react';
import { screen, fireEvent } from '@testing-library/dom';
import { ErrorBoundary } from './ErrorBoundary';
import { expect, test, vi } from 'vitest';

const ThrowingComponent = () => {
  throw new Error('Test Error boundary crash');
};

test('ErrorBoundary renders children normally when no error occurs', () => {
  render(
    <ErrorBoundary>
      <div>Test Safe Render Child</div>
    </ErrorBoundary>
  );

  expect(screen.getByText('Test Safe Render Child')).toBeInTheDocument();
});

test('ErrorBoundary catches errors and displays fallback UI with reset capability', () => {
  // Suppress expected console.error outputs during simulated error catches
  const spy = vi.spyOn(console, 'error').mockImplementation(() => {});

  const onReset = vi.fn();

  const { rerender } = render(
    <ErrorBoundary onReset={onReset}>
      <ThrowingComponent />
    </ErrorBoundary>
  );

  expect(screen.getByText('Something went wrong')).toBeInTheDocument();
  expect(screen.getByText(/Test Error boundary crash/)).toBeInTheDocument();

  // Rerender with safe children to simulate updating the tool state/inputs before reset
  rerender(
    <ErrorBoundary onReset={onReset}>
      <div>Recovered Output</div>
    </ErrorBoundary>
  );

  // Fallback UI should still be visible because state is still in error state
  expect(screen.getByText('Something went wrong')).toBeInTheDocument();

  // Reset button click
  const button = screen.getByRole('button', { name: /Reset Tool/i });
  fireEvent.click(button);

  expect(onReset).toHaveBeenCalled();

  expect(screen.queryByText('Something went wrong')).not.toBeInTheDocument();
  expect(screen.getByText('Recovered Output')).toBeInTheDocument();

  spy.mockRestore();
});
