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
      load: (input: ArrayBuffer, options?: any) => Promise<PdfDocumentLike>;
    };
  }

  interface Window {
    PDFLib?: PdfLibApi;
  }
}

const PDF_LIB_SRC = '/libs/pdf/pdf-lib.min.js';
const PDF_LIB_FALLBACK_SRC = 'https://unpkg.com/pdf-lib@1.17.1/dist/pdf-lib.min.js';
const PDF_LIB_FALLBACK2_SRC = 'https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js';
const PDF_LOAD_TIMEOUT_MS = 20000;

/** Remove all pdf-lib script tags (for retries and fallback) */
function removeAllPdfScripts() {
  document.querySelectorAll(`script[src="${PDF_LIB_SRC}"], script[src="${PDF_LIB_FALLBACK_SRC}"], script[src="${PDF_LIB_FALLBACK2_SRC}"]`).forEach((s) => s.remove());
}

// Module-level singleton promise so concurrent callers share one load attempt
let loadPromise: Promise<PdfLibApi> | null = null;

function buildLoadPromise(): Promise<PdfLibApi> {
  return new Promise<PdfLibApi>((resolve, reject) => {
    const timeoutId = window.setTimeout(() => {
      removeAllPdfScripts();
      loadPromise = null;
      reject(new Error('Loading PDF tools timed out. Check your connection and try again.'));
    }, PDF_LOAD_TIMEOUT_MS);

    function done(callback: () => void) {
      window.clearTimeout(timeoutId);
      callback();
    }

    function injectScript(src: string, onSuccess: () => void, onFail: () => void) {
      // Remove any stale errored script with this src
      document.querySelector(`script[src="${src}"][data-pdf-status="error"]`)?.remove();

      const existing = document.querySelector(`script[src="${src}"]`) as HTMLScriptElement | null;
      if (existing) {
        if (existing.dataset.pdfStatus === 'loaded' && window.PDFLib) {
          onSuccess();
          return;
        }
        existing.addEventListener('load', () => { existing.dataset.pdfStatus = 'loaded'; onSuccess(); }, { once: true });
        existing.addEventListener('error', () => { existing.dataset.pdfStatus = 'error'; existing.remove(); onFail(); }, { once: true });
        return;
      }

      const script = document.createElement('script');
      script.src = src;
      script.onload = () => { script.dataset.pdfStatus = 'loaded'; onSuccess(); };
      script.onerror = () => { script.dataset.pdfStatus = 'error'; script.remove(); onFail(); };
      document.head.appendChild(script);
    }

    // Try local script first, then fallbacks
    injectScript(
      PDF_LIB_SRC,
      () => done(() => resolve(window.PDFLib!)),
      () => {
        // Local failed / not found (shouldn't happen) — try unpkg fallback
        injectScript(
          PDF_LIB_FALLBACK_SRC,
          () => done(() => resolve(window.PDFLib!)),
          () => {
            // Unpkg failed — try jsDelivr fallback
            injectScript(
              PDF_LIB_FALLBACK2_SRC,
              () => done(() => resolve(window.PDFLib!)),
              () => {
                loadPromise = null;
                done(() => reject(new Error('Failed to load PDF tools. Check your internet connection and try again.')));
              }
            );
          },
        );
      },
    );
  });
}

export function usePdfLib() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function loadPdfLib() {
    // Fast path: already available globally
    if (window.PDFLib) {
      return window.PDFLib;
    }

    setLoading(true);
    setError('');

    // Reuse an in-progress load; start a new one if none exists
    if (!loadPromise) {
      loadPromise = buildLoadPromise();
    }

    try {
      const lib = await loadPromise;
      if (!lib) {
        throw new Error('pdf-lib did not initialise correctly.');
      }
      return lib;
    } catch (caughtError) {
      // Clear so the next user interaction triggers a fresh attempt
      loadPromise = null;
      const message = caughtError instanceof Error ? caughtError.message : 'Failed to load pdf-lib';
      setError(message);
      throw caughtError;
    } finally {
      setLoading(false);
    }
  }

  return { loadPdfLib, loading, error };
}
