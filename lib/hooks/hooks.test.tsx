import { describe, test, expect, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useClipboard } from './useClipboard';
import { useFileDropzone } from './useFileDropzone';
import { usePdfLib } from './usePdfLib';

describe('React Custom Hooks', () => {
  describe('useClipboard', () => {
    test('copies string to clipboard and sets copied status', async () => {
      const writeTextMock = vi.fn().mockResolvedValue(undefined);
      const originalClipboard = { ...navigator.clipboard };
      Object.defineProperty(navigator, 'clipboard', {
        writable: true,
        value: { writeText: writeTextMock },
      });

      try {
        const { result } = renderHook(() => useClipboard(100));
        expect(result.current.copied).toBe(false);

        await act(async () => {
          await result.current.copy('hello');
        });

        expect(writeTextMock).toHaveBeenCalledWith('hello');
        expect(result.current.copied).toBe(true);

        // Wait for timeout
        await act(async () => {
          await new Promise((resolve) => setTimeout(resolve, 150));
        });
        expect(result.current.copied).toBe(false);
      } finally {
        Object.defineProperty(navigator, 'clipboard', {
          writable: true,
          value: originalClipboard,
        });
      }
    });

    test('sets error on copy failure', async () => {
      const writeTextMock = vi.fn().mockRejectedValue(new Error('fail'));
      const originalClipboard = { ...navigator.clipboard };
      Object.defineProperty(navigator, 'clipboard', {
        writable: true,
        value: { writeText: writeTextMock },
      });

      try {
        const { result } = renderHook(() => useClipboard());
        await act(async () => {
          await result.current.copy('hello');
        });

        expect(result.current.copied).toBe(false);
        expect(result.current.error).toContain('failed');
      } finally {
        Object.defineProperty(navigator, 'clipboard', {
          writable: true,
          value: originalClipboard,
        });
      }
    });
  });

  describe('useFileDropzone', () => {
    test('manages dragging state and filter files by extension/mime', () => {
      const onFilesMock = vi.fn();
      const { result } = renderHook(() =>
        useFileDropzone({
          accept: '.png,image/jpeg',
          multiple: false,
          onFiles: onFilesMock,
        })
      );

      expect(result.current.dragging).toBe(false);

      act(() => {
        result.current.setDragging(true);
      });
      expect(result.current.dragging).toBe(true);

      // Trigger handleChange
      const filePng = new File([''], 'test.png', { type: 'image/png' });
      const fileTxt = new File([''], 'test.txt', { type: 'text/plain' });
      const mockEvent = {
        target: {
          files: [filePng, fileTxt],
          value: 'something',
        },
      } as any;

      act(() => {
        result.current.handleChange(mockEvent);
      });

      expect(onFilesMock).toHaveBeenCalled();
      const passedFiles = onFilesMock.mock.calls[0][0];
      // Only png should be accepted and multiple is false, so length is 1
      expect(passedFiles.length).toBe(1);
      expect(passedFiles[0].name).toBe('test.png');
    });
  });

  describe('usePdfLib', () => {
    test('manages pdf-lib loading state and CDN script attachment', async () => {
      const originalPdfLib = window.PDFLib;
      delete (window as any).PDFLib;

      try {
        const { result } = renderHook(() => usePdfLib());
        expect(result.current.loading).toBe(false);

        let loadPromise: Promise<any>;
        act(() => {
          loadPromise = result.current.loadPdfLib();
        });
        expect(result.current.loading).toBe(true);

        // Mock PDFLib attachment
        window.PDFLib = {
          PDFDocument: {
            create: vi.fn(),
            load: vi.fn(),
          },
        } as any;

        // Trigger onload of mock script element
        const script = document.querySelector('script[src*="pdf-lib"]') as HTMLScriptElement;
        if (script && script.onload) {
          script.onload(new Event('load'));
        }

        let api;
        await act(async () => {
          api = await loadPromise;
        });
        expect(api).toBe(window.PDFLib);
        expect(result.current.loading).toBe(false);
      } finally {
        window.PDFLib = originalPdfLib;
        const script = document.querySelector('script[src*="pdf-lib"]');
        if (script) {
          script.remove();
        }
      }
    });
  });
});
