import { describe, test, expect, vi } from 'vitest';
import { formatBytes, formatPercentChange, triggerDownload } from './tool-utils';

describe('Tool Utilities', () => {
  describe('formatBytes', () => {
    test('formats bytes to correct sizes', () => {
      expect(formatBytes(0)).toBe('0 B');
      expect(formatBytes(512)).toBe('512 B');
      expect(formatBytes(1024)).toBe('1 KB');
      expect(formatBytes(1.5 * 1024 * 1024)).toBe('1.5 MB');
    });
  });

  describe('formatPercentChange', () => {
    test('formats percent change correctly', () => {
      expect(formatPercentChange(100, 100)).toBe('0.0%');
      expect(formatPercentChange(120, 100)).toBe('+20.0%');
      expect(formatPercentChange(80, 100)).toBe('-20.0%');
      expect(formatPercentChange(100, 0)).toBe('0%');
    });
  });

  describe('triggerDownload', () => {
    test('throws on empty blob', () => {
      expect(() => triggerDownload(null as any, 'f.bin')).toThrow();
      const empty = new Blob([]);
      expect(() => triggerDownload(empty, 'f.bin')).toThrow();
    });

    test('triggers download anchor click', () => {
      const originalCreateObjectURL = window.URL.createObjectURL;
      const originalRevokeObjectURL = window.URL.revokeObjectURL;
      const createObjectURLMock = vi.fn().mockReturnValue('blob:mock');
      const revokeObjectURLMock = vi.fn();
      window.URL.createObjectURL = createObjectURLMock;
      window.URL.revokeObjectURL = revokeObjectURLMock;

      try {
        const clickMock = vi.fn();
        const createElementOriginal = document.createElement.bind(document);
        vi.spyOn(document, 'createElement').mockImplementation((tagName) => {
          const el = createElementOriginal(tagName);
          if (tagName === 'a') {
            Object.defineProperty(el, 'click', { value: clickMock });
          }
          return el;
        });

        const blob = new Blob(['data'], { type: 'text/plain' });
        triggerDownload(blob, 'test.txt');

        expect(clickMock).toHaveBeenCalled();
      } finally {
        window.URL.createObjectURL = originalCreateObjectURL;
        window.URL.revokeObjectURL = originalRevokeObjectURL;
        vi.restoreAllMocks();
      }
    });
  });
});
