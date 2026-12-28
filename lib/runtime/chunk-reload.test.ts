import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { isChunkLoadError, reloadOnceForChunkError } from './chunk-reload';

describe('isChunkLoadError', () => {
  it('recognises webpack and native dynamic-import failures', () => {
    const webpack = new Error('Loading chunk 4821 failed.\n(error: https://toolvines.com/_next/static/chunks/4821.js)');
    webpack.name = 'ChunkLoadError';
    expect(isChunkLoadError(webpack)).toBe(true);
    expect(isChunkLoadError(new TypeError('Failed to fetch dynamically imported module: /x.js'))).toBe(true);
    expect(isChunkLoadError(new Error('Loading CSS chunk 12 failed'))).toBe(true);
  });

  it('ignores ordinary tool errors', () => {
    expect(isChunkLoadError(new Error('Invalid JSON at position 3'))).toBe(false);
    expect(isChunkLoadError(null)).toBe(false);
    expect(isChunkLoadError(undefined)).toBe(false);
  });
});

describe('reloadOnceForChunkError', () => {
  const reload = vi.fn();
  const originalLocation = window.location;

  beforeEach(() => {
    window.sessionStorage.clear();
    reload.mockReset();
    Object.defineProperty(window, 'location', { configurable: true, value: { ...originalLocation, reload } });
  });

  afterEach(() => {
    Object.defineProperty(window, 'location', { configurable: true, value: originalLocation });
  });

  it('reloads once, then stops inside the guard window', () => {
    const err = Object.assign(new Error('Loading chunk 7 failed'), { name: 'ChunkLoadError' });
    expect(reloadOnceForChunkError(err)).toBe(true);
    expect(reload).toHaveBeenCalledTimes(1);
    expect(reloadOnceForChunkError(err)).toBe(false);
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('never reloads for non-chunk errors', () => {
    expect(reloadOnceForChunkError(new Error('boom'))).toBe(false);
    expect(reload).not.toHaveBeenCalled();
  });
});
