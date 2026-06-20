'use client';

import { useState } from 'react';
import type { ImageProcessResult } from '@/lib/tool-types';
import { validateImageFile, validateImageProcessingOptions } from '@/lib/validation';

const workerCode = `
  self.onmessage = async (e) => {
    const { imageBitmap, width, height, mimeType, quality } = e.data;
    try {
      const canvas = new OffscreenCanvas(width, height);
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new Error('Canvas context not available');
      }
      ctx.drawImage(imageBitmap, 0, 0, width, height);
      const blob = await canvas.convertToBlob({ type: mimeType, quality });
      imageBitmap.close();
      self.postMessage({ success: true, blob });
    } catch (err) {
      if (imageBitmap) {
        imageBitmap.close();
      }
      self.postMessage({ success: false, error: err.message });
    }
  };
`;

function createWorker(code: string): Worker {
  const blob = new Blob([code], { type: 'application/javascript' });
  return new Worker(URL.createObjectURL(blob));
}

export function useImageProcessor() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function readFile(file: File) {
    const validationError = await validateImageFile(file);
    if (validationError) {
      const ext = file.name.split('.').pop()?.toLowerCase();
      if (ext === 'heic' || ext === 'heif') {
        throw new Error(
          'HEIC/HEIF images are not natively supported by your browser. A dedicated WebAssembly (WASM) decoder is required to process HEIC files.'
        );
      }
      throw new Error(validationError);
    }

    return new Promise<{ src: string; width: number; height: number }>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const src = reader.result as string;
        const image = new Image();
        image.onload = () => resolve({ src, width: image.width, height: image.height });
        image.onerror = () => {
          const ext = file.name.split('.').pop()?.toLowerCase();
          if (ext === 'heic' || ext === 'heif') {
            reject(
              new Error(
                'HEIC/HEIF images are not natively supported by your browser. A dedicated WebAssembly (WASM) decoder is required to process HEIC files.'
              )
            );
          } else {
            reject(new Error('Failed to read image'));
          }
        };
        image.src = src;
      };
      reader.onerror = () => reject(new Error('Failed to load file'));
      reader.readAsDataURL(file);
    });
  }

  async function processOnMainThread(
    src: string,
    width: number,
    height: number,
    mimeType: string,
    quality: number
  ): Promise<ImageProcessResult> {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, width);
        canvas.height = Math.max(1, height);
        const context = canvas.getContext('2d');

        if (!context) {
          reject(new Error('Canvas context not available'));
          return;
        }

        context.drawImage(image, 0, 0, canvas.width, canvas.height);

        canvas.toBlob(async (blob) => {
          if (!blob) {
            reject(new Error('Failed to generate image output. Try a smaller image size.'));
            return;
          }

          try {
            const dataUrl = await blobToDataUrl(blob);
            resolve({ dataUrl, blob, width: canvas.width, height: canvas.height });
          } catch {
            reject(new Error('Could not prepare image preview.'));
          }
        }, mimeType, quality / 100);
      };
      image.onerror = () => reject(new Error('Failed to process image'));
      image.src = src;
    });
  }

  async function processImage({
    src,
    width,
    height,
    mimeType,
    quality,
  }: {
    src: string;
    width: number;
    height: number;
    mimeType: string;
    quality: number;
  }): Promise<ImageProcessResult> {
    const optionsError = validateImageProcessingOptions(width, height, quality);
    if (optionsError) {
      throw new Error(optionsError);
    }

    setError('');
    setLoading(true);

    try {
      const isWorkerSupported =
        typeof window !== 'undefined' &&
        'Worker' in window &&
        'OffscreenCanvas' in window &&
        'createImageBitmap' in window &&
        'URL' in window;

      if (isWorkerSupported) {
        try {
          const img = new Image();
          img.src = src;
          await img.decode();
          const imageBitmap = await createImageBitmap(img);

          const blob = await new Promise<Blob>((resolve, reject) => {
            let worker: Worker | null = null;
            try {
              worker = createWorker(workerCode);
              worker.onmessage = (e) => {
                if (e.data.success) {
                  resolve(e.data.blob);
                } else {
                  reject(new Error(e.data.error || 'Failed to process image in worker'));
                }
                worker?.terminate();
              };
              worker.onerror = (err) => {
                reject(new Error(err.message || 'Web Worker error'));
                worker?.terminate();
              };
              worker.postMessage(
                {
                  imageBitmap,
                  width: Math.max(1, width),
                  height: Math.max(1, height),
                  mimeType,
                  quality: quality / 100,
                },
                [imageBitmap]
              );
            } catch (e) {
              if (worker) {
                worker.terminate();
              }
              reject(new Error('fallback_to_main'));
            }
          });

          const dataUrl = await blobToDataUrl(blob);
          return { dataUrl, blob, width: Math.max(1, width), height: Math.max(1, height) };
        } catch (caughtError) {
          if (caughtError instanceof Error && caughtError.message === 'fallback_to_main') {
            // Fall through to main thread execution
          } else {
            const message = caughtError instanceof Error ? caughtError.message : 'Image processing failed.';
            setError(message);
            throw new Error(message);
          }
        }
      }

      // Main thread execution fallback
      try {
        return await processOnMainThread(src, width, height, mimeType, quality);
      } catch (caughtError) {
        const message = caughtError instanceof Error ? caughtError.message : 'Image processing failed.';
        setError(message);
        throw new Error(message);
      }
    } finally {
      setLoading(false);
    }
  }

  function clearError() {
    setError('');
  }

  return { readFile, processImage, loading, error, clearError };
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('Could not read output blob.'));
    reader.readAsDataURL(blob);
  });
}
