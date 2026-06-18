import { describe, it, expect, vi } from 'vitest';
import { toast } from './toast';

describe('Toast System Store', () => {
  it('should allow subscribing to store updates', () => {
    const callback = vi.fn();
    const unsubscribe = toast.subscribe(callback);

    expect(callback).toHaveBeenCalledWith([]);
    unsubscribe();
  });

  it('should queue toasts and trigger callbacks', () => {
    const callback = vi.fn();
    const unsubscribe = toast.subscribe(callback);

    toast.success('Test successful message');
    expect(callback).toHaveBeenCalledTimes(2);
    expect(callback.mock.calls[1][0][0]).toMatchObject({
      message: 'Test successful message',
      variant: 'success',
    });

    const activeToastId = callback.mock.calls[1][0][0].id;
    unsubscribe();
    toast.dismiss(activeToastId);
  });

  it('should support error, warning, and info variants', () => {
    const callback = vi.fn();
    const unsubscribe = toast.subscribe(callback);

    // Clear queue by dismissing any previous leftovers
    const current = callback.mock.calls[0][0];
    current.forEach((t: any) => toast.dismiss(t.id));

    toast.error('Error occurred');
    toast.warning('Warning message');
    toast.info('Info message');

    const lastCall = callback.mock.calls[callback.mock.calls.length - 1][0];
    expect(lastCall.length).toBe(3);
    expect(lastCall[0].variant).toBe('error');
    expect(lastCall[1].variant).toBe('warning');
    expect(lastCall[2].variant).toBe('info');

    unsubscribe();
    lastCall.forEach((t: any) => toast.dismiss(t.id));
  });
});
