import { describe, test, expect, vi, beforeAll, afterAll } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useClipboard } from './useClipboard';
import { useFileDropzone } from './useFileDropzone';
import { useImageProcessor } from './useImageProcessor';
import { usePdfLib } from './usePdfLib';
import React from 'react';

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

  describe('useImageProcessor', () => {
    let originalFileReader: any;
    let originalImage: any;
    let originalGetContext: any;
    let originalToBlob: any;

    beforeAll(() => {
      originalFileReader = window.FileReader;
      originalImage = window.Image;
      originalGetContext = HTMLCanvasElement.prototype.getContext;
      originalToBlob = HTMLCanvasElement.prototype.toBlob;

      // Mock FileReader to subclass OriginalFileReader
      const OriginalFileReader = window.FileReader;
      (window as any).FileReader = class extends OriginalFileReader {
        readAsDataURL(file: Blob) {
          if (file instanceof File && file.name === 'reader-error.png') {
            setTimeout(() => {
              const errEvent = new ProgressEvent('error') as unknown as ProgressEvent<FileReader>;
              Object.defineProperty(this, 'error', { value: new Error('Reader error'), configurable: true });
              if (this.onerror) this.onerror(errEvent);
            }, 10);
          } else if (file instanceof File && file.name === 'image-error.png') {
            setTimeout(() => {
              Object.defineProperty(this, 'result', {
                value: 'data:image/png;base64,image-error',
                configurable: true
              });
              if (this.onload) this.onload(new ProgressEvent('load') as unknown as ProgressEvent<FileReader>);
            }, 10);
          } else if (file && (file as any).type === 'invalid-blob-type') {
            setTimeout(() => {
              const errEvent = new ProgressEvent('error') as unknown as ProgressEvent<FileReader>;
              Object.defineProperty(this, 'error', { value: new Error('Reader error'), configurable: true });
              if (this.onerror) this.onerror(errEvent);
            }, 10);
          } else {
            setTimeout(() => {
              Object.defineProperty(this, 'result', {
                value: 'data:image/png;base64,mockdata',
                configurable: true
              });
              if (this.onload) this.onload(new ProgressEvent('load') as unknown as ProgressEvent<FileReader>);
            }, 10);
          }
        }
      };

      // Mock Image
      (window as any).Image = class {
        width = 100;
        height = 100;
        onload: any = null;
        onerror: any = null;
        _src = '';
        set src(val: string) {
          this._src = val;
          setTimeout(() => {
            if (val === 'data:image/png;base64,image-error') {
              if (this.onerror) this.onerror(new Error('Image load error'));
            } else {
              if (this.onload) this.onload();
            }
          }, 10);
        }
        get src() {
          return this._src;
        }
      };
    });

    afterAll(() => {
      window.FileReader = originalFileReader;
      window.Image = originalImage;
      HTMLCanvasElement.prototype.getContext = originalGetContext;
      HTMLCanvasElement.prototype.toBlob = originalToBlob;
    });

    test('handles file validation errors and successful reads', async () => {
      const { result } = renderHook(() => useImageProcessor());

      // 1. Should error on null file
      await expect(result.current.readFile(null as any)).rejects.toThrow();

      // 2. Mock valid image file (signature match needed since validateImageFile reads header)
      const validPng = new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])], 'test.png', { type: 'image/png' });
      const readResult = await result.current.readFile(validPng);
      expect(readResult).toEqual({
        src: 'data:image/png;base64,mockdata',
        width: 100,
        height: 100,
      });

      // 3. Clear error
      act(() => {
        result.current.clearError();
      });
      expect(result.current.error).toBe('');
    });

    test('handles FileReader load errors', async () => {
      const { result } = renderHook(() => useImageProcessor());
      const errorPng = new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])], 'reader-error.png', { type: 'image/png' });
      await expect(result.current.readFile(errorPng)).rejects.toThrow();
    });

    test('handles Image load errors', async () => {
      const { result } = renderHook(() => useImageProcessor());
      const errorPng = new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])], 'image-error.png', { type: 'image/png' });
      await expect(result.current.readFile(errorPng)).rejects.toThrow();
    });

    test('processes image successfully', async () => {
      HTMLCanvasElement.prototype.getContext = vi.fn().mockReturnValue({
        drawImage: vi.fn(),
      } as any);

      HTMLCanvasElement.prototype.toBlob = vi.fn().mockImplementation(function (
        callback: (blob: Blob | null) => void,
        type?: string,
        quality?: any
      ) {
        callback(new Blob(['mock-blob-data'], { type: type || 'image/png' }));
      });

      const { result } = renderHook(() => useImageProcessor());
      let processResult: any;

      await act(async () => {
        processResult = await result.current.processImage({
          src: 'data:image/png;base64,mockdata',
          width: 200,
          height: 150,
          mimeType: 'image/png',
          quality: 90,
        });
      });

      expect(processResult).toBeDefined();
      expect(processResult.width).toBe(200);
      expect(processResult.height).toBe(150);
      expect(processResult.dataUrl).toBe('data:image/png;base64,mockdata');
    });

    test('handles canvas context failure', async () => {
      HTMLCanvasElement.prototype.getContext = vi.fn().mockReturnValue(null);

      const { result } = renderHook(() => useImageProcessor());
      await act(async () => {
        await expect(
          result.current.processImage({
            src: 'data:image/png;base64,mockdata',
            width: 200,
            height: 150,
            mimeType: 'image/png',
            quality: 90,
          })
        ).rejects.toThrow('Canvas context not available');
      });
    });

    test('handles toBlob failure', async () => {
      HTMLCanvasElement.prototype.getContext = vi.fn().mockReturnValue({
        drawImage: vi.fn(),
      } as any);

      HTMLCanvasElement.prototype.toBlob = vi.fn().mockImplementation(function (
        callback: (blob: Blob | null) => void
      ) {
        callback(null);
      });

      const { result } = renderHook(() => useImageProcessor());
      await act(async () => {
        await expect(
          result.current.processImage({
            src: 'data:image/png;base64,mockdata',
            width: 200,
            height: 150,
            mimeType: 'image/png',
            quality: 90,
          })
        ).rejects.toThrow('Failed to generate image output');
      });
    });

    test('handles blob to data url conversion failure', async () => {
      HTMLCanvasElement.prototype.getContext = vi.fn().mockReturnValue({
        drawImage: vi.fn(),
      } as any);

      HTMLCanvasElement.prototype.toBlob = vi.fn().mockImplementation(function (
        callback: (blob: Blob | null) => void,
        type?: string
      ) {
        callback(new Blob(['mock-blob-data'], { type: 'invalid-blob-type' }));
      });

      const { result } = renderHook(() => useImageProcessor());
      await act(async () => {
        await expect(
          result.current.processImage({
            src: 'data:image/png;base64,mockdata',
            width: 200,
            height: 150,
            mimeType: 'image/png',
            quality: 90,
          })
        ).rejects.toThrow('Could not prepare image preview');
      });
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
