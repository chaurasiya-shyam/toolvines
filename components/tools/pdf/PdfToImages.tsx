'use client';

import { FileText, Images, RotateCcw, Download, Eye, X, Key, Sparkles } from 'lucide-react';
import { useState, useEffect, useRef } from 'react';
import type { Tool } from '@/lib/catalog';
import { ActionBtn } from '@/components/tools/shared/ActionBtn';
import { DropZone } from '@/components/tools/shared/DropZone';
import { PreviewPanel } from '@/components/tools/shared/PreviewPanel';
import { StatRow } from '@/components/tools/shared/StatRow';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';
import { triggerDownload, formatBytes } from '@/lib/tool-utils';
import { errorStatus, infoStatus, successStatus, type UiStatus } from '@/lib/ui-status';
import { PDF_LIMITS, sanitizeDownloadFilename, validatePdfFile } from '@/lib/validation';

interface ConvertedPage {
  pageNumber: number;
  blob: Blob;
  dataUrl: string;
  filename: string;
}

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
    getDocument: (params: { data: ArrayBuffer; password?: string }) => { promise: Promise<PdfJsDocLike> };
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
  const [convertedPages, setConvertedPages] = useState<ConvertedPage[]>([]);
  const [previewPage, setPreviewPage] = useState<ConvertedPage | null>(null);
  const [pdfPassword, setPdfPassword] = useState('');
  const [requiresPassword, setRequiresPassword] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [pdfPreviewModalOpen, setPdfPreviewModalOpen] = useState(false);
  const [pdfPreviewActivePage, setPdfPreviewActivePage] = useState(1);
  const [pdfPreviewRendering, setPdfPreviewRendering] = useState(false);
  const [pdfPreviewScale, setPdfPreviewScale] = useState(1.0);
  const [pdfViewport, setPdfViewport] = useState<{ width: number; height: number } | null>(null);

  // Reset scale and viewport when the preview modal closes
  useEffect(() => {
    if (!pdfPreviewModalOpen) {
      const timer = setTimeout(() => {
        setPdfPreviewScale(1.0);
        setPdfViewport(null);
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [pdfPreviewModalOpen]);

  useEffect(() => {
    const currentFile = file;
    if (!pdfPreviewModalOpen || !currentFile) {
      return;
    }

    let active = true;
    async function renderPage() {
      if (!currentFile) return;
      setPdfPreviewRendering(true);
      try {
        const pdfjs = await loadPdfJs();
        const fileData = await currentFile.arrayBuffer();
        const doc = await pdfjs.getDocument({ data: fileData, password: pdfPassword }).promise;
        if (!active) return;

        const page = await doc.getPage(pdfPreviewActivePage);
        if (!active) return;

        // Get viewport size at scale 1.0
        const vp = page.getViewport({ scale: 1.0 });
        setPdfViewport({ width: vp.width, height: vp.height });

        // Render at scale 2.0 on the canvas for sharp high-DPI text representation
        const viewport = page.getViewport({ scale: 2.0 });
        const canvas = canvasRef.current;
        if (!canvas) return;

        canvas.width = viewport.width;
        canvas.height = viewport.height;
        const context = canvas.getContext('2d');
        if (!context) return;

        await page.render({ canvasContext: context, viewport }).promise;
      } catch (err) {
        console.error('Error rendering PDF preview page:', err);
      } finally {
        if (active) {
          setPdfPreviewRendering(false);
        }
      }
    }

    renderPage();

    return () => {
      active = false;
    };
  }, [pdfPreviewModalOpen, pdfPreviewActivePage, file, pdfPassword]);

  // Revoke object URLs to prevent memory leaks
  useEffect(() => {
    return () => {
      convertedPages.forEach((p) => URL.revokeObjectURL(p.dataUrl));
    };
  }, [convertedPages]);

  async function tryLoadPdf(fileToLoad: File, passwordKey: string): Promise<boolean> {
    try {
      setStatus(infoStatus('Loading PDF pages...'));
      const pdfjs = await loadPdfJs();
      const fileData = await fileToLoad.arrayBuffer();
      const doc = await pdfjs.getDocument({ data: fileData, password: passwordKey }).promise;
      setPageCount(doc.numPages);
      setRanges(`1-${doc.numPages}`);
      setZipBlob(null);
      setZipName('');
      setConvertedPages([]);
      setPreviewPage(null);
      setRequiresPassword(false);
      setStatus(null);
      return true;
    } catch (err: any) {
      if (err.name === 'PasswordException' || err.message?.toLowerCase().includes('password')) {
        setRequiresPassword(true);
        setStatus(null);
        return false;
      }
      throw err;
    }
  }

  async function onFiles(files: File[]) {
    const nextFile = files[0];
    if (!nextFile) {
      return;
    }

    setZipBlob(null);
    setZipName('');
    setConvertedPages([]);
    setPreviewPage(null);
    setPdfPassword('');
    setRequiresPassword(false);

    const validationError = await validatePdfFile(nextFile);
    if (validationError) {
      setStatus(errorStatus(validationError));
      return;
    }

    setFile(nextFile);

    try {
      await tryLoadPdf(nextFile, '');
    } catch (caughtError) {
      setFile(null);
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
      const doc = await pdfjs.getDocument({ data: await file.arrayBuffer(), password: pdfPassword }).promise;
      const JSZip = (await import('jszip')).default;
      const zip = new JSZip();

      const nextPages: ConvertedPage[] = [];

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
        const pageFilename = `${file.name.replace(/\.[^.]+$/, '')}-page-${pageNumber}.${ext}`;
        const dataUrl = URL.createObjectURL(blob);
        nextPages.push({
          pageNumber,
          blob,
          dataUrl,
          filename: pageFilename,
        });
        zip.file(`page-${pageNumber}.${ext}`, blob);
      }

      const zipBlob = await zip.generateAsync({ type: 'blob' });
      const zipName = sanitizeDownloadFilename(
        `${file.name.replace(/\.[^.]+$/, '')}-${outputFormat}-pages.zip`,
        `pdf-pages-${outputFormat}.zip`,
      );
      setZipBlob(zipBlob);
      setZipName(zipName);
      setConvertedPages(nextPages);
      if (nextPages.length > 0) {
        setPreviewPage(nextPages[0]);
      }
      setStatus(successStatus(`Converted ${pages.length} page(s) to ${outputFormat.toUpperCase()} images.`));
    } catch (caughtError) {
      const message = caughtError instanceof Error ? caughtError.message : 'PDF to images conversion failed.';
      setStatus(errorStatus(message));
    } finally {
      setRunning(false);
    }
  }

  return (
    <div className="min-w-0 w-full max-w-full">
      {!file ? (
        <DropZone
          accept="application/pdf"
          onFiles={onFiles}
          label="Drop PDF to convert pages into images"
          sublabel="Select page ranges and export JPG or PNG"
          icon={<FileText className="h-5 w-5" />}
        />
      ) : (
        <div className="grid min-w-0 gap-5 lg:grid-cols-[1fr_340px]">

          {/* ════ LEFT — Previews & Page Gallery ════ */}
          <div className="min-w-0 space-y-4 order-2 lg:order-1">
            
            {/* File info card */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-800 truncate">{file.name}</p>
                {requiresPassword ? (
                  <p className="text-xs font-semibold text-amber-600 flex items-center gap-1 mt-0.5"><Key className="h-3.5 w-3.5" /> Password Required</p>
                ) : (
                  <p className="text-xs text-slate-500 font-medium mt-0.5">{pageCount} pages · {formatBytes(file.size)}</p>
                )}
              </div>
              {!requiresPassword && (
                <button
                  type="button"
                  onClick={() => {
                    setPdfPreviewActivePage(1);
                    setPdfPreviewModalOpen(true);
                  }}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2 text-xs font-bold text-indigo-700 hover:bg-indigo-100 hover:border-indigo-300 active:scale-95 transition-all self-start sm:self-auto shrink-0 shadow-xs"
                >
                  <Eye className="h-3.5 w-3.5" /> Preview PDF Pages
                </button>
              )}
            </div>

            {convertedPages.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/50 p-12 text-center">
                <div className="h-12 w-12 rounded-full bg-slate-100 flex items-center justify-center mx-auto mb-3">
                  <Images className="h-6 w-6 text-slate-350" />
                </div>
                <p className="text-sm font-bold text-slate-500">Render PDF Pages</p>
                <p className="text-xs text-slate-400 mt-1">Adjust format/range options and click &quot;Convert to Images&quot; in the sidebar.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Horizontal scroll thumbnail strip of converted pages */}
                <div className="flex gap-2.5 overflow-x-auto pb-1.5">
                  {convertedPages.map((page) => {
                    const isActive = previewPage?.pageNumber === page.pageNumber;
                    return (
                      <button key={page.pageNumber} type="button" onClick={() => setPreviewPage(page)}
                        className={`flex shrink-0 flex-col items-center gap-1.5 rounded-2xl border-2 p-2 w-[72px] transition-all bg-white ${
                          isActive ? 'border-indigo-400 bg-indigo-50/50 shadow-md shadow-indigo-100' : 'border-transparent hover:border-slate-200'
                        }`}
                      >
                        <div className="relative h-10 w-12 overflow-hidden rounded-xl border border-slate-100 bg-slate-50 shrink-0 flex items-center justify-center">
                          <img src={page.dataUrl} alt="" className="h-full w-full object-cover" />
                        </div>
                        <p className="text-[9px] font-bold text-slate-500 leading-none">Page {page.pageNumber}</p>
                      </button>
                    );
                  })}
                </div>

                {/* Active page preview details */}
                {previewPage && (
                  <div className="grid grid-cols-1 gap-3">
                    <div className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                      <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-100 bg-slate-50/50">
                        <span className="text-xs font-bold text-slate-700">Page {previewPage.pageNumber} Preview</span>
                        <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Converted</span>
                      </div>
                      
                      <div className="p-4 bg-slate-50/30 w-full flex items-center justify-center">
                        <PreviewPanel 
                          title="Converted Page" 
                          src={previewPage.dataUrl} 
                          alt={`Page ${previewPage.pageNumber}`} 
                          emptyLabel="" 
                        />
                      </div>

                      <div className="px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-t border-slate-100">
                        <div className="space-y-0.5">
                          <p className="text-xs font-bold text-slate-700 font-mono truncate max-w-sm sm:max-w-md">{previewPage.filename}</p>
                          <p className="text-[10px] text-slate-400 font-medium">Size: {formatBytes(previewPage.blob.size)}</p>
                        </div>
                        <button type="button" onClick={() => triggerDownload(previewPage.blob, previewPage.filename)}
                          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-indigo-100 hover:bg-indigo-700 active:scale-95 transition-all self-start sm:self-auto"
                        >
                          <Download className="h-3.5 w-3.5" /> Download Page
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {status && <StatusBadge type={status.type}>{status.message}</StatusBadge>}
          </div>

          {/* ════ RIGHT — Sticky Settings Sidebar ════ */}
          <div className="order-1 lg:order-2 lg:sticky lg:top-6 lg:self-start space-y-3">
            
            {/* Decryption Password input */}
            {requiresPassword && (
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 shadow-sm space-y-2.5 animate-fade-in">
                <p className="text-xs text-amber-700 font-bold flex items-center gap-1">
                  <Key className="h-3.5 w-3.5" /> Password Protected
                </p>
                <p className="text-[10px] text-amber-600 leading-normal">Enter the decryption key to unlock PDF content:</p>
                <div className="flex gap-2">
                  <input
                    type="password"
                    placeholder="Password"
                    value={pdfPassword}
                    onChange={(e) => setPdfPassword(e.target.value)}
                    onKeyDown={async (e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        setStatus(null);
                        const unlocked = await tryLoadPdf(file, pdfPassword);
                        if (!unlocked) setStatus(errorStatus('Incorrect password. Please try again.'));
                      }
                    }}
                    className="tv-input flex-1 !py-2 text-sm"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      setStatus(null);
                      const unlocked = await tryLoadPdf(file, pdfPassword);
                      if (!unlocked) setStatus(errorStatus('Incorrect password. Please try again.'));
                    }}
                    className="rounded-xl bg-amber-600 px-4 text-xs font-bold text-white shadow-sm hover:bg-amber-750 active:scale-95 transition-all"
                  >
                    Unlock
                  </button>
                </div>
              </div>
            )}

            {!requiresPassword && (
              <>
                {/* Format Settings */}
                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-3.5">
                  <div>
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-2">Output Format</label>
                    <div className="flex gap-2">
                      {(['png', 'jpg'] as const).map((fmt) => (
                        <button
                          key={fmt}
                          type="button"
                          onClick={() => setOutputFormat(fmt)}
                          className={`flex-1 rounded-xl py-2.5 text-xs font-bold uppercase transition-all ${
                            outputFormat === fmt
                              ? 'bg-indigo-600 text-white shadow-sm'
                              : 'border border-slate-200 bg-slate-50 text-slate-500 hover:border-indigo-200 hover:text-indigo-600'
                          }`}
                        >
                          {fmt}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Range select */}
                  <div>
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-1">Page Ranges</label>
                    <input
                      type="text"
                      value={ranges}
                      onChange={(e) => setRanges(e.target.value)}
                      placeholder="e.g. 1-3, 5, 8-10"
                      className="tv-input text-xs font-bold text-slate-700"
                    />
                    <p className="text-[9px] text-slate-400 mt-1">Specify ranges or individual pages. Total pages: {pageCount}.</p>
                  </div>

                  {/* JPG quality (only visible if outputFormat is JPG) */}
                  {outputFormat === 'jpg' && (
                    <div className="space-y-2 pt-1">
                      <div className="flex justify-between items-center">
                        <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">JPG Quality</span>
                        <span className="text-xs font-black text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-lg">{quality}%</span>
                      </div>
                      <input
                        type="range"
                        min={40}
                        max={100}
                        value={quality}
                        onChange={(e) => setQuality(Number(e.target.value))}
                        className="w-full accent-indigo-600 cursor-pointer"
                      />
                    </div>
                  )}
                </div>

                {/* Primary convert action */}
                <button
                  type="button"
                  onClick={convert}
                  disabled={running}
                  className="w-full flex items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-br from-indigo-500 to-indigo-700 px-6 py-4 text-sm font-black text-white shadow-lg shadow-indigo-200 hover:from-indigo-400 hover:to-indigo-600 hover:shadow-xl active:scale-[0.97] transition-all disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {running ? (
                    <><div className="h-4 w-4 rounded-full border-2 border-white border-t-transparent animate-spin" />Converting…</>
                  ) : zipBlob ? (
                    <><RotateCcw className="h-4 w-4" />Re-convert to Images</>
                  ) : (
                    <><Images className="h-4 w-4" />Convert to Images</>
                  )}
                </button>
              </>
            )}

            {/* ZIP Download card */}
            {zipBlob && (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 shadow-sm space-y-2.5 animate-fade-in">
                <p className="text-xs text-emerald-800 font-bold flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5" /> Conversion Complete
                </p>
                <p className="text-[10px] text-slate-600 leading-normal">
                  All pages compressed into a single ZIP package:
                </p>
                <div className="text-[10px] font-bold text-slate-700 truncate font-mono bg-white/70 p-2 rounded-lg border border-emerald-100">
                  {zipName} ({formatBytes(zipBlob.size)})
                </div>
                <button
                  type="button"
                  onClick={() => triggerDownload(zipBlob, zipName)}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-xs font-black text-white shadow-md shadow-emerald-250 hover:bg-emerald-700 active:scale-95 transition-all"
                >
                  <Download className="h-4 w-4" /> Download ZIP
                </button>
                <button
                  type="button"
                  onClick={convert}
                  disabled={running}
                  className="w-full flex items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-xs font-bold text-indigo-700 hover:bg-indigo-100 active:scale-95 transition-all disabled:opacity-60"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Re-convert
                </button>
              </div>
            )}

            {/* Start Over */}
            <button
              type="button"
              onClick={() => {
                setFile(null);
                setPageCount(0);
                setRanges('');
                setStatus(null);
                setZipBlob(null);
                setZipName('');
                setConvertedPages([]);
                setPreviewPage(null);
                setRequiresPassword(false);
                setPdfPassword('');
              }}
              className="w-full flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs font-bold text-slate-500 hover:text-rose-600 hover:border-rose-250 active:scale-95 transition-all shadow-sm"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Start over
            </button>

            {/* PDF Preview Modal */}
            {pdfPreviewModalOpen && file && (
              <div
                className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs animate-fade-in"
                role="dialog"
                aria-modal="true"
                onClick={() => setPdfPreviewModalOpen(false)}
              >
                <div
                  className="relative flex flex-col bg-white rounded-2xl shadow-2xl w-full max-w-4xl h-[90vh] sm:max-h-[85vh] overflow-hidden border border-slate-200 animate-scale-up"
                  onClick={(e) => e.stopPropagation()}
                >
                  {/* Header */}
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 p-4 bg-slate-50 gap-3 shrink-0">
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-slate-800 truncate pr-4">PDF Preview: {file.name}</h3>
                      <p className="text-[10px] text-slate-500 font-medium">Page {pdfPreviewActivePage} of {pageCount}</p>
                    </div>
                    
                    <div className="flex items-center gap-3 self-end sm:self-auto shrink-0">
                      {/* Zoom Controls */}
                      <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-xl p-1 shadow-xs">
                        <button
                          type="button"
                          disabled={pdfPreviewScale <= 0.5}
                          onClick={() => setPdfPreviewScale((s) => Math.max(0.5, s - 0.25))}
                          className="h-8 px-2.5 rounded-lg text-xs font-bold text-slate-600 hover:bg-slate-50 active:scale-95 disabled:opacity-50 disabled:active:scale-100 transition"
                        >
                          Zoom -
                        </button>
                        <span className="text-[10px] font-bold text-slate-500 min-w-[40px] text-center">
                          {Math.round(pdfPreviewScale * 100)}%
                        </span>
                        <button
                          type="button"
                          disabled={pdfPreviewScale >= 3.0}
                          onClick={() => setPdfPreviewScale((s) => Math.min(3.0, s + 0.25))}
                          className="h-8 px-2.5 rounded-lg text-xs font-bold text-slate-600 hover:bg-slate-50 active:scale-95 disabled:opacity-50 disabled:active:scale-100 transition"
                        >
                          Zoom +
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => setPdfPreviewModalOpen(false)}
                        className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-500 hover:text-slate-700 transition focus:outline-hidden"
                        aria-label="Close preview"
                      >
                        <X className="h-5 w-5" />
                      </button>
                    </div>
                  </div>

                  {/* Canvas/Page Viewer Area */}
                  <div className="flex-grow overflow-auto p-6 bg-slate-100/50 min-h-[300px]">
                    <div
                      style={{
                        width: pdfViewport ? `${pdfViewport.width * pdfPreviewScale}px` : 'auto',
                      }}
                      className="relative border border-slate-200 bg-white shadow-md rounded-lg overflow-hidden mx-auto transition-all duration-150"
                    >
                      {pdfPreviewRendering && (
                        <div className="absolute inset-0 flex items-center justify-center bg-white/70 backdrop-blur-xs z-10 animate-fade-in">
                          <div className="flex flex-col items-center gap-2">
                            <div className="h-6 w-6 rounded-full border-2 border-indigo-600 border-t-transparent animate-spin" />
                            <span className="text-[10px] font-bold text-slate-500">Rendering page...</span>
                          </div>
                        </div>
                      )}
                      <canvas
                        ref={canvasRef}
                        style={{
                          width: '100%',
                          height: 'auto',
                          display: 'block',
                        }}
                      />
                    </div>
                  </div>

                  {/* Controls / Footer */}
                  <div className="flex items-center justify-between border-t border-slate-100 p-4 bg-slate-50 shrink-0">
                    <button
                      type="button"
                      disabled={pdfPreviewActivePage <= 1}
                      onClick={() => setPdfPreviewActivePage((p) => Math.max(1, p - 1))}
                      className="rounded-xl border border-slate-250 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100 transition"
                    >
                      Previous
                    </button>
                    
                    <span className="text-xs font-semibold text-slate-600">
                      Page {pdfPreviewActivePage} of {pageCount}
                    </span>

                    <button
                      type="button"
                      disabled={pdfPreviewActivePage >= pageCount}
                      onClick={() => setPdfPreviewActivePage((p) => Math.min(pageCount, p + 1))}
                      className="rounded-xl border border-slate-250 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100 transition"
                    >
                      Next
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
