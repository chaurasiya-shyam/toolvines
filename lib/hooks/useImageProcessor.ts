'use client';

import { useState } from 'react';
import type { ImageProcessResult } from '@/lib/tool-types';
import { validateImageFile, validateImageProcessingOptions } from '@/lib/validation';

export function useImageProcessor() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function readFile(file: File) {
    const validationError = await validateImageFile(file);
    if (validationError) {
      throw new Error(validationError);
    }

    return new Promise<{ src: string; width: number; height: number }>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const src = reader.result as string;
        const image = new Image();
        image.onload = () => resolve({ src, width: image.width, height: image.height });
        image.onerror = () => reject(new Error('Failed to read image'));
        image.src = src;
      };
      reader.onerror = () => reject(new Error('Failed to load file'));
      reader.readAsDataURL(file);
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
      return await new Promise((resolve, reject) => {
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
    } catch (caughtError) {
      const message = caughtError instanceof Error ? caughtError.message : 'Image processing failed.';
      setError(message);
      throw new Error(message);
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
