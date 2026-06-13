'use client';

import { useState } from 'react';
import type { ImageProcessResult } from '@/lib/tool-types';

export function useImageProcessor() {
  const [loading, setLoading] = useState(false);

  async function readFile(file: File) {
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
          const dataUrl = canvas.toDataURL(mimeType, quality / 100);
          const blob = dataUrlToBlob(dataUrl);
          resolve({ dataUrl, blob, width: canvas.width, height: canvas.height });
        };
        image.onerror = () => reject(new Error('Failed to process image'));
        image.src = src;
      });
    } finally {
      setLoading(false);
    }
  }

  return { readFile, processImage, loading };
}

function dataUrlToBlob(dataUrl: string) {
  const [header, data] = dataUrl.split(',');
  const mime = header.match(/:(.*?);/)?.[1] ?? 'image/jpeg';
  const binary = atob(data);
  const bytes = new Uint8Array(binary.length);

  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }

  return new Blob([bytes], { type: mime });
}
