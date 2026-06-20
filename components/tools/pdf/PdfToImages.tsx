'use client';

import { FileText, Images, RotateCcw, Download } from 'lucide-react';
import { useState } from 'react';
import type { Tool } from '@/lib/catalog';
import { ActionBtn } from '@/components/tools/shared/ActionBtn';
import { DropZone } from '@/components/tools/shared/DropZone';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';
import { triggerDownload, formatBytes } from '@/lib/tool-utils';
import { errorStatus, infoStatus, successStatus, type UiStatus } from '@/lib/ui-status';
import { PDF_LIMITS, sanitizeDownloadFilename, validatePdfFile } from '@/lib/validation';

type OutputFormat = 'png' | 'jpg';

declare global {
  interface PdfJsPageLike {
    getViewport: (params: { scale: number }) => { width: number; height: number };
    render: (params: { canvasContext: CanvasRenderingContext2D; viewport: { width: number; height: number } }) => { promise: Promise<void> };
  }

  interface PdfJsDocLike {
    numPages: number;
    getPage: (pageNumber: number) => Promise<PdfJsPageLike>;
  }

  interface PdfJsLibLike {
    GlobalWorkerOptions: { workerSrc: string };
    getDocument: (params: { data: ArrayBuffer }) => { promise: Promise<PdfJsDocLike> };
  }

  interface Window {
    pdfjsLib?: PdfJsLibLike;
  }
}

const PDF_JS_SRC = 'https://unpkg.com/pdfjs-dist@3.11.174/build/pdf.min.js';
const PDF_JS_WORKER_SRC = 'https://unpkg.com/pdfjs-dist@3.11.174/build/pdf.worker.min.js';

async function loadPdfJs() {
  if (window.pdfjsLib) {
    return window.pdfjsLib;
  }

  await new Promise<void>((resolve, reject) => {
    const existing = document.querySelector(`script[src="${PDF_JS_SRC}"]`) as HTMLScriptElement | null;
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error('Failed to load PDF engine.')), { once: true });
      return;
    }

    const script = document.createElement('script');
    script.src = PDF_JS_SRC;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Failed to load PDF engine.'));
    document.head.appendChild(script);
  });

  const pdfjs = window.pdfjsLib as PdfJsLibLike | undefined;
  if (!pdfjs) {
    throw new Error('Could not initialize PDF rendering engine.');
  }

  pdfjs.GlobalWorkerOptions.workerSrc = PDF_JS_WORKER_SRC;
  return pdfjs;
}

function parseRanges(input: string, maxPages: number): number[] | null {
  const parts = input.split(',').map((value) => value.trim()).filter(Boolean);
  if (!parts.length) {
    return null;
  }

  const values: number[] = [];
  for (const part of parts) {
    if (/^\d+$/.test(part)) {
      const page = Number(part);
      if (page < 1 || page > maxPages) {
        return null;
      }
      values.push(page);
      continue;
    }

    const range = part.match(/^(\d+)-(\d+)$/);
    if (!range) {
      return null;
    }

    const start = Number(range[1]);
    const end = Number(range[2]);
    if (start < 1 || end > maxPages || start > end) {
      return null;
    }

    for (let page = start; page <= end; page += 1) {
      values.push(page);
    }
  }

  const unique = [...new Set(values)].sort((a, b) => a - b);
  if (unique.length > PDF_LIMITS.maxPageSelection) {
    return null;
  }
  return unique;
}

function canvasToBlob(canvas: HTMLCanvasElement, format: OutputFormat, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Could not render output image.'));
          return;
        }
        resolve(blob);
      },
      format === 'png' ? 'image/png' : 'image/jpeg',
      format === 'png' ? undefined : quality / 100,
    );
  });
}

export default function PdfToImages({ tool: _tool }: { tool: Tool }) {
  void _tool;
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [ranges, setRanges] = useState('');
  const [outputFormat, setOutputFormat] = useState<OutputFormat>('png');
  const [quality, setQuality] = useState(92);
  const [status, setStatus] = useState<UiStatus>(null);
  const [running, setRunning] = useState(false);
  const [zipBlob, setZipBlob] = useState<Blob | null>(null);
  const [zipName, setZipName] = useState('');

  async function onFiles(files: File[]) {
    const nextFile = files[0];
    if (!nextFile) {
      return;
    }

    const validationError = await validatePdfFile(nextFile);
    if (validationError) {
      setStatus(errorStatus(validationError));
      return;
    }

    try {
      setStatus(infoStatus('Loading PDF pages...'));
      const pdfjs = await loadPdfJs();
      const doc = await pdfjs.getDocument({ data: await nextFile.arrayBuffer() }).promise;
      setFile(nextFile);
      setPageCount(doc.numPages);
      setRanges(`1-${doc.numPages}`);
      setZipBlob(null);
      setZipName('');
      setStatus(null);
    } catch (caughtError) {
      const message = caughtError instanceof Error ? caughtError.message : 'Could not parse PDF file.';
      setStatus(errorStatus(message));
    }
  }

  async function convert() {
    if (!file) {
      setStatus(errorStatus('Upload a PDF before converting.'));
      return;
    }

    const pages = parseRanges(ranges, pageCount);
    if (!pages || !pages.length) {
      setStatus(errorStatus('Invalid page range. Example: 1-3, 5, 8-10.'));
      return;
    }

    setRunning(true);
    setStatus(infoStatus('Rendering pages...'));

    try {
      const pdfjs = await loadPdfJs();
      const doc = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
      const JSZip = (await import('jszip')).default;
      const zip = new JSZip();

      for (const pageNumber of pages) {
        const page = await doc.getPage(pageNumber);
        const viewport = page.getViewport({ scale: 2 });
        let blob: Blob;

        if (typeof OffscreenCanvas !== 'undefined') {
          const offscreen = new OffscreenCanvas(Math.ceil(viewport.width), Math.ceil(viewport.height));
          const context = offscreen.getContext('2d');
          if (!context) {
            throw new Error('OffscreenCanvas context not available.');
          }
          await page.render({ canvasContext: context as any, viewport }).promise;
          blob = await offscreen.convertToBlob({
            type: outputFormat === 'png' ? 'image/png' : 'image/jpeg',
            quality: outputFormat === 'png' ? undefined : quality / 100
          });
        } else {
          const canvas = document.createElement('canvas');
          canvas.width = Math.ceil(viewport.width);
          canvas.height = Math.ceil(viewport.height);
          const context = canvas.getContext('2d');
          if (!context) {
            throw new Error('Canvas context not available.');
          }
          await page.render({ canvasContext: context, viewport }).promise;
          blob = await canvasToBlob(canvas, outputFormat, quality);
          canvas.width = 0;
          canvas.height = 0;
        }

        const ext = outputFormat === 'png' ? 'png' : 'jpg';
        zip.file(`page-${pageNumber}.${ext}`, blob);
      }

      const zipBlob = await zip.generateAsync({ type: 'blob' });
      const zipName = sanitizeDownloadFilename(
        `${file.name.replace(/\.[^.]+$/, '')}-${outputFormat}-pages.zip`,
        `pdf-pages-${outputFormat}.zip`,
      );
      setZipBlob(zipBlob);
      setZipName(zipName);
      setStatus(successStatus(`Converted ${pages.length} page(s) to ${outputFormat.toUpperCase()} images.`));
    } catch (caughtError) {
      const message = caughtError instanceof Error ? caughtError.message : 'PDF to images conversion failed.';
      setStatus(errorStatus(message));
    } finally {
      setRunning(false);
    }
  }

  return (
    <div className="space-y-5">
      {!file ? (
        <DropZone
          accept="application/pdf"
          onFiles={onFiles}
          label="Drop PDF to convert pages into images"
          sublabel="Select page ranges and export JPG or PNG"
          icon={<FileText className="h-5 w-5" />}
        />
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm font-semibold text-slate-800">{file.name}</p>
          <p className="text-xs text-slate-500">{pageCount} pages</p>

          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="tv-label">Page range</label>
              <input value={ranges} onChange={(event) => setRanges(event.target.value)} className="tv-input" placeholder="1-3, 6, 8-10" />
            </div>
            <div>
              <label className="tv-label">Output format</label>
              <select value={outputFormat} onChange={(event) => setOutputFormat(event.target.value as OutputFormat)} className="tv-input">
                <option value="png">PNG</option>
                <option value="jpg">JPG</option>
              </select>
            </div>
          </div>

          <div className="mt-4">
            <label className="tv-label">JPG quality {quality}%</label>
            <input
              type="range"
              min={40}
              max={100}
              value={quality}
              onChange={(event) => setQuality(Number(event.target.value))}
              className="mt-1 w-full accent-indigo-600"
              disabled={outputFormat !== 'jpg'}
            />
          </div>

          <div className="mt-5 flex flex-wrap gap-3">
            <ActionBtn onClick={convert} loading={running} icon={<Images className="h-4 w-4" />}>Convert to Images</ActionBtn>
            <ActionBtn variant="ghost" onClick={() => { setFile(null); setPageCount(0); setRanges(''); setStatus(null); setZipBlob(null); setZipName(''); }} icon={<RotateCcw className="h-4 w-4" />}>Start over</ActionBtn>
          </div>

          {status ? <div className="mt-4"><StatusBadge type={status.type}>{status.message}</StatusBadge></div> : null}

          {zipBlob && (
            <div className="mt-6 rounded-2xl border border-emerald-100 bg-emerald-50/50 p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <h4 className="text-sm font-semibold text-emerald-900">✅ Images Converted Successfully</h4>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Ready to download: <span className="font-mono text-slate-700 font-medium">{zipName}</span> ({formatBytes(zipBlob.size)})
                  </p>
                </div>
                <ActionBtn
                  onClick={() => triggerDownload(zipBlob, zipName)}
                  icon={<Download className="h-4 w-4" />}
                >
                  Download ZIP
                </ActionBtn>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
