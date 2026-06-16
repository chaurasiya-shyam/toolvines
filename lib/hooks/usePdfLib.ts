'use client';

import { useState } from 'react';

declare global {
  interface PdfEmbeddedImageLike {
    readonly __pdfEmbeddedImageBrand?: true;
  }

  interface PdfPageLike {
    drawImage(image: PdfEmbeddedImageLike, options: { x: number; y: number; width: number; height: number }): void;
  }

  interface PdfDocumentLike {
    getPageCount(): number;
    getPageIndices(): number[];
    copyPages(document: PdfDocumentLike, indices: number[]): Promise<unknown[]>;
    addPage(pageOrSize: unknown): PdfPageLike;
    embedPng(input: ArrayBuffer): Promise<PdfEmbeddedImageLike>;
    embedJpg(input: ArrayBuffer): Promise<PdfEmbeddedImageLike>;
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
const PDF_LOAD_TIMEOUT_MS = 15000;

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
        const timeoutId = window.setTimeout(() => {
          reject(new Error('Loading PDF tools timed out. Check your connection and try again.'));
        }, PDF_LOAD_TIMEOUT_MS);

        function done(callback: () => void) {
          window.clearTimeout(timeoutId);
          callback();
        }

        const existing = document.querySelector(`script[src="${PDF_LIB_SRC}"]`) as HTMLScriptElement | null;

        if (existing) {
          existing.addEventListener('load', () => done(resolve), { once: true });
          existing.addEventListener('error', () => done(() => reject(new Error('Failed to load PDF tools.'))), { once: true });
          return;
        }

        const script = document.createElement('script');
        script.src = PDF_LIB_SRC;
        script.onload = () => done(resolve);
        script.onerror = () => done(() => reject(new Error('Failed to load PDF tools.')));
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
