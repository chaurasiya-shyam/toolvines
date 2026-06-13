'use client';

import { useState } from 'react';

declare global {
  interface PdfDocumentLike {
    getPageCount(): number;
    getPageIndices(): number[];
    copyPages(document: PdfDocumentLike, indices: number[]): Promise<unknown[]>;
    addPage(page: unknown): void;
    save(): Promise<Uint8Array>;
  }

  interface PdfLibApi {
    PDFDocument: {
      create: () => Promise<PdfDocumentLike>;
      load: (input: ArrayBuffer) => Promise<PdfDocumentLike>;
    };
  }

  interface Window {
    PDFLib?: PdfLibApi;
  }
}

const PDF_LIB_SRC = 'https://unpkg.com/pdf-lib@1.17.1/dist/pdf-lib.min.js';

export function usePdfLib() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function loadPdfLib() {
    if (window.PDFLib) {
      return window.PDFLib;
    }

    setLoading(true);
    setError('');

    try {
      await new Promise<void>((resolve, reject) => {
        const existing = document.querySelector(`script[src="${PDF_LIB_SRC}"]`) as HTMLScriptElement | null;

        if (existing) {
          existing.addEventListener('load', () => resolve(), { once: true });
          existing.addEventListener('error', () => reject(new Error('Failed to load pdf-lib')), { once: true });
          return;
        }

        const script = document.createElement('script');
        script.src = PDF_LIB_SRC;
        script.onload = () => resolve();
        script.onerror = () => reject(new Error('Failed to load pdf-lib'));
        document.head.appendChild(script);
      });

      if (!window.PDFLib) {
        throw new Error('pdf-lib did not initialize correctly');
      }

      return window.PDFLib;
    } catch (caughtError) {
      const message = caughtError instanceof Error ? caughtError.message : 'Failed to load pdf-lib';
      setError(message);
      throw caughtError;
    } finally {
      setLoading(false);
    }
  }

  return { loadPdfLib, loading, error };
}
