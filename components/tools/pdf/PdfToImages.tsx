'use client';

import { useRevealResult } from '@/lib/hooks/useRevealResult';
import { FileText, Images, RotateCcw, Download, Eye, X, Key, Sparkles, Maximize2, ChevronLeft, ChevronRight, RotateCw, FlipHorizontal, FlipVertical } from 'lucide-react';
import { useState, useEffect, useRef } from 'react';
import { readToolQuery, useToolPreset } from '@/lib/tool-preset';
import type { Tool } from '@/lib/catalog';
import { ActionBtn } from '@/components/tools/shared/ActionBtn';
import { DropZone } from '@/components/tools/shared/DropZone';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';
import { triggerDownload, formatBytes } from '@/lib/tool-utils';
import { errorStatus, infoStatus, successStatus, type UiStatus } from '@/lib/ui-status';
import { PDF_LIMITS, sanitizeDownloadFilename, validatePdfFile } from '@/lib/validation';
import { PasswordInput } from '@/components/ui/PasswordInput';

interface ConvertedPage {
  pageNumber: number;
  blob: Blob;
  dataUrl: string;
  filename: string;
  width: number;
  height: number;
}

type OutputFormat = 'png' | 'jpg' | 'webp';

import { loadPdfJs } from '@/lib/pdf/loader';
import { fitPixels, stackPages } from '@/lib/image/fit-pixels';

/** PDF pages are measured in points, 72 to the inch. */
const RESOLUTIONS = [
  { dpi: 96, label: 'Small', hint: '96 DPI: smallest files, fine for chat and email.' },
  { dpi: 144, label: 'Normal', hint: '144 DPI: sharp on screens.' },
  { dpi: 300, label: 'Print', hint: '300 DPI: for printing and small text. Files are larger and slower to make.' },
];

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
  const mimeMap: Record<OutputFormat, string> = {
    png: 'image/png',
    jpg: 'image/jpeg',
    webp: 'image/webp',
  };
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Could not render output image.'));
          return;
        }
        resolve(blob);
      },
      mimeMap[format],
      format === 'png' ? undefined : quality / 100,
    );
  });
}

export default function PdfToImages({ tool: _tool }: { tool: Tool }) {
  void _tool;
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [ranges, setRanges] = useState('');
  const preset = useToolPreset();
  const [outputFormat, setOutputFormat] = useState<OutputFormat>(() =>
    readToolQuery(preset).get('format') === 'jpeg' ? 'jpg' : 'png',
  );
  const [quality, setQuality] = useState(92);
  const [dpi, setDpi] = useState(144);
  const [joining, setJoining] = useState(false);
  const [status, setStatus] = useState<UiStatus>(null);
  const [running, setRunning] = useState(false);
  const [loading, setLoading] = useState(false);
  const [zipBlob, setZipBlob] = useState<Blob | null>(null);
  const [zipName, setZipName] = useState('');
  const [convertedPages, setConvertedPages] = useState<ConvertedPage[]>([]);
  const resultRef = useRevealResult(convertedPages.length > 0);
  const [pdfPassword, setPdfPassword] = useState('');
  const [requiresPassword, setRequiresPassword] = useState(false);
  const [progressCurrent, setProgressCurrent] = useState(0);
  const [progressTotal, setProgressTotal] = useState(0);
  const [lightboxPage, setLightboxPage] = useState<ConvertedPage | null>(null);
  const [lightboxZoom, setLightboxZoom] = useState(1.0);
  const [lightboxRotation, setLightboxRotation] = useState(0);
  const [lightboxFlipH, setLightboxFlipH] = useState(false);
  const [lightboxFlipV, setLightboxFlipV] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLightboxZoom(1.0);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLightboxRotation(0);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLightboxFlipH(false);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLightboxFlipV(false);
  }, [lightboxPage]);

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
    let task: ReturnType<Awaited<ReturnType<typeof loadPdfJs>>['getDocument']> | undefined;
    async function renderPage() {
      if (!currentFile) return;
      setPdfPreviewRendering(true);
      try {
        const pdfjs = await loadPdfJs();
        const fileData = await currentFile.arrayBuffer();
        if (!active) return;
        task = pdfjs.getDocument({ isEvalSupported: false, data: fileData, password: pdfPassword });
        const doc = await task.promise;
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

        await page.render({ canvas: null, canvasContext: context, viewport }).promise;
      } catch (err) {
        if (active) setStatus(errorStatus('Could not render the PDF preview.'));
        void err;
      } finally {
        await task?.destroy().catch(() => {});
        task = undefined;
        if (active) {
          setPdfPreviewRendering(false);
        }
      }
    }

    renderPage();

    return () => {
      active = false;
      void task?.destroy().catch(() => {});
      task = undefined;
    };
  }, [pdfPreviewModalOpen, pdfPreviewActivePage, file, pdfPassword]);

  // Revoke object URLs to prevent memory leaks
  useEffect(() => {
    return () => {
      convertedPages.forEach((p) => URL.revokeObjectURL(p.dataUrl));
    };
  }, [convertedPages]);

  async function tryLoadPdf(fileToLoad: File, passwordKey: string): Promise<boolean> {
    let task: ReturnType<Awaited<ReturnType<typeof loadPdfJs>>['getDocument']> | undefined;
    setLoading(true);
    try {
      setStatus(infoStatus('Loading PDF pages...'));
      const pdfjs = await loadPdfJs();
      const fileData = await fileToLoad.arrayBuffer();
      task = pdfjs.getDocument({ isEvalSupported: false, data: fileData, password: passwordKey });
      const doc = await task.promise;
      setPageCount(doc.numPages);
      setRanges(`1-${doc.numPages}`);
      if (doc.numPages === 1) {
        setOutputFormat('jpg');
      }
      setZipBlob(null);
      setZipName('');
      setConvertedPages([]);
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
    } finally {
      await task?.destroy().catch(() => {});
      setLoading(false);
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
    setPdfPassword('');
    setRequiresPassword(false);
    setPageCount(0);
    setRanges('');

    const validationError = await validatePdfFile(nextFile);
    if (validationError) {
      // Don't leave the previous file on screen as if it were still loaded.
      setFile(null);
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
    if (loading || running || pageCount < 1) return;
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
    setProgressTotal(pages.length);
    setProgressCurrent(0);
    setStatus(infoStatus(`Rendering page 1 of ${pages.length}...`));

    let task: ReturnType<Awaited<ReturnType<typeof loadPdfJs>>['getDocument']> | undefined;
    const nextPages: ConvertedPage[] = [];
    try {
      const pdfjs = await loadPdfJs();
      task = pdfjs.getDocument({ isEvalSupported: false, data: await file.arrayBuffer(), password: pdfPassword });
      const doc = await task.promise;
      const JSZip = (await import('jszip')).default;
      const zip = new JSZip();

      for (let i = 0; i < pages.length; i++) {
        const pageNumber = pages[i];
        setStatus(infoStatus(`Rendering page ${i + 1} of ${pages.length}...`));
        const page = await doc.getPage(pageNumber);
        const natural = page.getViewport({ scale: dpi / 72 });
        const allowed = fitPixels(natural.width, natural.height);
        const viewport = page.getViewport({ scale: (dpi / 72) * Math.min(1, allowed.width / natural.width) });
        let blob: Blob;

        if (typeof OffscreenCanvas !== 'undefined') {
          const offscreen = new OffscreenCanvas(Math.ceil(viewport.width), Math.ceil(viewport.height));
          const context = offscreen.getContext('2d');
          if (!context) {
            throw new Error('OffscreenCanvas context not available.');
          }
          await page.render({ canvas: null, canvasContext: context as any, viewport }).promise;
          blob = await offscreen.convertToBlob({
            type: outputFormat === 'png' ? 'image/png' : outputFormat === 'webp' ? 'image/webp' : 'image/jpeg',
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
          await page.render({ canvas: null, canvasContext: context, viewport }).promise;
          blob = await canvasToBlob(canvas, outputFormat, quality);
          canvas.width = 0;
          canvas.height = 0;
        }

        const ext = outputFormat === 'png' ? 'png' : outputFormat === 'webp' ? 'webp' : 'jpg';
        const pageFilename = `${file.name.replace(/\.[^.]+$/, '')}-page-${pageNumber}.${ext}`;
        const dataUrl = URL.createObjectURL(blob);
        nextPages.push({
          pageNumber,
          blob,
          dataUrl,
          filename: pageFilename,
          width: Math.round(viewport.width),
          height: Math.round(viewport.height),
        });
        zip.file(`page-${pageNumber}.${ext}`, blob);
        setProgressCurrent(i + 1);
      }

      if (pages.length > 1) {
        const zipBlob = await zip.generateAsync({ type: 'blob' });
        const zipName = sanitizeDownloadFilename(
          `${file.name.replace(/\.[^.]+$/, '')}-${outputFormat}-pages.zip`,
          `pdf-pages-${outputFormat}.zip`,
        );
        setZipBlob(zipBlob);
        setZipName(zipName);
      } else {
        setZipBlob(null);
        setZipName('');
      }


      setConvertedPages(nextPages);
      setStatus(successStatus(`Converted ${pages.length} page(s) to ${outputFormat.toUpperCase()} images. Click a page below to preview or download.`));

    } catch (caughtError) {
      nextPages.forEach(p => URL.revokeObjectURL(p.dataUrl));
      const message = caughtError instanceof Error ? caughtError.message : 'PDF to images conversion failed.';
      setStatus(errorStatus(message));
    } finally {
      await task?.destroy().catch(() => {});
      setRunning(false);
    }
  }

  async function downloadLongImage() {
    if (!file || convertedPages.length < 2) return;
    setJoining(true);
    try {
      const layout = stackPages(convertedPages);
      const canvas = document.createElement('canvas');
      canvas.width = layout.width;
      canvas.height = layout.height;
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Canvas context not available.');
      context.fillStyle = '#ffffff';
      context.fillRect(0, 0, canvas.width, canvas.height);
      for (const [index, page] of convertedPages.entries()) {
        const bitmap = await createImageBitmap(page.blob);
        context.drawImage(bitmap, 0, layout.slots[index].y, layout.width, layout.slots[index].height);
        bitmap.close();
      }
      const blob = await canvasToBlob(canvas, outputFormat, quality);
      triggerDownload(blob, sanitizeDownloadFilename(`${file.name.replace(/\.[^.]+$/, '')}-long.${outputFormat}`, `pdf-long.${outputFormat}`));
      setStatus(successStatus(layout.reduced
        ? 'Saved as one long image. It was made smaller to fit the browser limit, so choose fewer pages for sharper text.'
        : 'Saved as one long image.'));
    } catch {
      setStatus(errorStatus('The pages could not be joined. Try fewer pages or the Small resolution.'));
    } finally {
      setJoining(false);
    }
  }

  async function downloadPageAsFormat(page: ConvertedPage, format: 'png' | 'jpg') {
    const currentExt = page.filename.split('.').pop()?.toLowerCase();
    if (currentExt === format) {
      triggerDownload(page.blob, page.filename);
      return;
    }

    try {
      setStatus(infoStatus(`Converting Page ${page.pageNumber} to ${format.toUpperCase()}...`));
      const img = new Image();
      img.src = page.dataUrl;
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Failed to load image for conversion'));
      });

      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new Error('Could not create 2d canvas context');
      }
      ctx.drawImage(img, 0, 0);

      const blob = await canvasToBlob(canvas, format, 92);
      const ext = format;
      const name = page.filename.replace(/\.[^.]+$/, `.${ext}`);
      triggerDownload(blob, name);
      setStatus(successStatus(`Downloaded Page ${page.pageNumber} as ${format.toUpperCase()}.`));
    } catch (err: any) {
      console.error(err);
      setStatus(errorStatus(`Failed to convert image format: ${err.message}`));
    }
  }

  return (
    <div className="min-w-0 w-full max-w-full">
      {!file && status ? <div className="mb-4" role="alert"><StatusBadge type={status.type}>{status.message}</StatusBadge></div> : null}
      {!file ? (
        <DropZone
          accept="application/pdf"
          onFiles={onFiles}
          icon={<FileText className="h-5 w-5" />}
        />
      ) : (
        <div className="grid min-w-0 gap-5 lg:grid-cols-[1fr_340px]">

          {/* ════ LEFT — Previews & Page Gallery ════ */}
          <div ref={resultRef} className="scroll-mt-24 min-w-0 space-y-4 order-2 lg:order-1">
            
            {/* File info card */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 dark:border-slate-800 dark:bg-slate-900">
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-800 truncate dark:text-slate-200">{file.name}</p>
                {requiresPassword ? (
                  <p className="text-xs font-semibold text-amber-600 flex items-center gap-1 mt-0.5 dark:text-amber-400"><Key className="h-3.5 w-3.5" /> Password Required</p>
                ) : (
                  <p className="text-xs text-slate-500 font-medium mt-0.5 dark:text-slate-400">{pageCount} pages · {formatBytes(file.size)}</p>
                )}
              </div>
              {!requiresPassword && (
                <button
                  type="button"
                  disabled={loading || pageCount === 0 || running}
                  onClick={() => {
                    setPdfPreviewActivePage(1);
                    setPdfPreviewModalOpen(true);
                  }}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2 text-xs font-bold text-indigo-700 hover:bg-indigo-100 hover:border-indigo-300 transition-all self-start sm:self-auto shrink-0 shadow-xs cursor-pointer dark:border-indigo-800 dark:bg-indigo-950/40 dark:text-indigo-300 dark:hover:bg-indigo-950/60"
                >
                  <Eye className="h-3.5 w-3.5" /> Preview PDF Pages
                </button>
              )}
            </div>

            {/* Progress Bar */}
            {running && (
              <div className="rounded-2xl border border-indigo-100 bg-indigo-50/30 p-5 shadow-xs space-y-3 animate-pulse dark:border-indigo-900 dark:bg-indigo-950/40">
                <div className="flex items-center justify-between text-xs font-bold text-indigo-700 dark:text-indigo-300">
                  <span className="flex items-center gap-1.5">
                    <div className="h-3.5 w-3.5 rounded-full border-2 border-indigo-600 border-t-transparent animate-spin" />
                    Converting PDF pages...
                  </span>
                  <span>
                    {progressCurrent} / {progressTotal} Pages
                  </span>
                </div>
                <div className="h-2 w-full bg-slate-200/60 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-indigo-600 transition-all duration-300"
                    style={{ width: `${progressTotal > 0 ? (progressCurrent / progressTotal) * 100 : 0}%` }}
                  />
                </div>
              </div>
            )}

            {convertedPages.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/50 p-12 text-center dark:border-slate-800 dark:bg-slate-950/40">
                <div className="h-12 w-12 rounded-full bg-slate-100 flex items-center justify-center mx-auto mb-3 dark:bg-slate-800">
                  <Images className="h-6 w-6 text-slate-350" />
                </div>
                <p className="text-sm font-bold text-slate-500 dark:text-slate-400">Your pictures will show here</p>
                <p className="text-xs text-slate-400 mt-1">Choose your options, then press &quot;Convert to Images&quot;.</p>
              </div>
            ) : (
              <div className="space-y-6">
                
                {/* Conversion Summary Card */}
                <div className="rounded-2xl border border-emerald-250 bg-emerald-50/40 p-5 shadow-xs flex flex-col md:flex-row md:items-center md:justify-between gap-4 animate-fade-in dark:bg-emerald-950/40">
                  <div className="space-y-1">
                    <p className="text-xs font-bold uppercase tracking-wider text-emerald-800 flex items-center gap-1.5 dark:text-emerald-300">
                      <Sparkles className="h-4 w-4 text-emerald-600 animate-pulse dark:text-emerald-400" />
                      Conversion Success
                    </p>
                    <p className="text-xs text-slate-650 font-medium dark:text-slate-400">
                      Successfully converted <strong className="text-slate-800 dark:text-slate-200">{convertedPages.length}</strong> page(s) to <strong className="text-slate-800 uppercase font-mono dark:text-slate-200">{outputFormat}</strong> images.
                    </p>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-500 font-semibold pt-1 dark:text-slate-400">
                      <span>Dimensions: {convertedPages[0]?.width} x {convertedPages[0]?.height} px</span>
                      <span>Total size: {formatBytes(convertedPages.reduce((acc, p) => acc + p.blob.size, 0))}</span>
                    </div>
                  </div>
                  {convertedPages.length > 1 && zipBlob && (
                    <button
                      type="button"
                      onClick={() => triggerDownload(zipBlob, zipName)}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-xs font-bold text-white hover:bg-emerald-700 transition-all shadow-md shadow-emerald-200 cursor-pointer self-start md:self-auto shrink-0"
                    >
                      <Download className="h-4 w-4" /> Download All as ZIP
                    </button>
                  )}
                </div>

                {/* Gallery Header / CTA */}
                <div className="flex items-center justify-between border-b border-slate-200 pb-2 dark:border-slate-800">
                  <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">Your pictures</h3>
                  <span className="text-[11px] text-slate-500 font-semibold dark:text-slate-400">{convertedPages.length} {convertedPages.length === 1 ? 'page' : 'pages'}</span>
                </div>

                {/* Responsive Gallery Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                  {convertedPages.map((page) => (
                    <div 
                      key={page.pageNumber} 
                      className="group rounded-2xl border border-slate-200 bg-white p-3 shadow-xs hover:shadow-md transition-all duration-200 flex flex-col justify-between dark:border-slate-800 dark:bg-slate-900"
                    >
                      {/* Image container with zoom overlay */}
                      <div 
                        onClick={() => setLightboxPage(page)}
                        className="relative aspect-[4/3] rounded-xl overflow-hidden border border-slate-100 bg-slate-50 cursor-pointer flex items-center justify-center shrink-0 dark:border-slate-800 dark:bg-slate-950/40"
                      >
                        <img 
                          src={page.dataUrl} 
                          alt={`Page ${page.pageNumber}`} 
                          className="h-full w-full object-contain group-hover:scale-[1.02] transition-transform duration-300"
                        />
                        <div className="absolute inset-0 bg-slate-950/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                          <span className="bg-white/95 p-2 rounded-full text-slate-800 shadow-md transform scale-90 transition-all duration-200 dark:bg-slate-900 dark:text-slate-200">
                            <Maximize2 className="h-4 w-4" />
                          </span>
                        </div>
                      </div>

                      {/* Info & download CTAs */}
                      <div className="mt-3 space-y-2.5">
                        <div className="flex justify-between items-start gap-1">
                          <div>
                            <p className="text-xs font-bold text-slate-850 dark:text-slate-200">Page {page.pageNumber}</p>
                            <p className="text-[10px] text-slate-450 font-mono mt-0.5">{page.width} x {page.height} px</p>
                          </div>
                          <span className="text-[10px] bg-slate-100 text-slate-650 px-1.5 py-0.5 rounded-md font-semibold shrink-0 dark:bg-slate-800 dark:text-slate-400">
                            {formatBytes(page.blob.size)}
                          </span>
                        </div>

                        {/* Dual Download Buttons */}
                        <div className="grid grid-cols-2 gap-1.5">
                          <button
                            type="button"
                            onClick={() => downloadPageAsFormat(page, 'jpg')}
                            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 hover:border-indigo-250 hover:bg-indigo-50/20 py-2 text-[10px] font-bold text-slate-700 hover:text-indigo-650 transition-all cursor-pointer dark:border-slate-800 dark:hover:bg-indigo-950/40 dark:text-slate-300 dark:hover:text-indigo-400"
                          >
                            <Download className="h-3 w-3" /> JPG
                          </button>
                          <button
                            type="button"
                            onClick={() => downloadPageAsFormat(page, 'png')}
                            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 hover:border-indigo-250 hover:bg-indigo-50/20 py-2 text-[10px] font-bold text-slate-700 hover:text-indigo-650 transition-all cursor-pointer dark:border-slate-800 dark:hover:bg-indigo-950/40 dark:text-slate-300 dark:hover:text-indigo-400"
                          >
                            <Download className="h-3 w-3" /> PNG
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {status && <StatusBadge type={status.type}>{status.message}</StatusBadge>}
          </div>

          {/* ════ RIGHT — Sticky Settings Sidebar ════ */}
          <div className="order-1 lg:order-2 lg:sticky lg:top-6 lg:self-start space-y-3">
            
            {/* Decryption Password input */}
            {requiresPassword && (
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 shadow-sm space-y-2.5 animate-fade-in dark:border-amber-900 dark:bg-amber-950/40">
                <p className="text-xs text-amber-700 font-bold flex items-center gap-1 dark:text-amber-300">
                  <Key className="h-3.5 w-3.5" /> Password Protected
                </p>
                <p className="text-[10px] text-amber-600 leading-normal dark:text-amber-400">Type the password to open this PDF:</p>
                <div className="flex gap-2 items-center">
                  <PasswordInput
                    placeholder="Password"
                    value={pdfPassword}
                    onChange={(e) => setPdfPassword(e.target.value)}
                    containerClassName="flex-1"
                    className="tv-input !py-2 text-sm"
                    onKeyDown={async (e) => {
                      if (e.key === 'Enter' && !loading) {
                        e.preventDefault();
                        setStatus(null);
                        const unlocked = await tryLoadPdf(file, pdfPassword);
                        if (!unlocked) setStatus(errorStatus('Incorrect password. Please try again.'));
                      }
                    }}
                  />
                  <button
                    type="button"
                    disabled={loading}
                    onClick={async () => {
                      setStatus(null);
                      const unlocked = await tryLoadPdf(file, pdfPassword);
                      if (!unlocked) setStatus(errorStatus('Incorrect password. Please try again.'));
                    }}
                    className="rounded-xl bg-amber-600 px-4 text-xs font-bold text-white shadow-sm hover:bg-amber-750 transition-all"
                  >
                    Unlock
                  </button>
                </div>
              </div>
            )}

            {!requiresPassword && (
              <>
                {/* Format Settings */}
                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-3.5 dark:border-slate-800 dark:bg-slate-900">
                  <div>
                    <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 block mb-2">Output Format</label>
                    <div className="flex gap-2">
                      {(['png', 'jpg', 'webp'] as const).map((fmt) => (
                        <button
                          key={fmt}
                          type="button"
                          onClick={() => setOutputFormat(fmt)}
                          className={`flex-1 rounded-xl py-2.5 text-xs font-bold uppercase transition-all cursor-pointer ${
                            outputFormat === fmt
                              ? 'bg-indigo-600 text-white shadow-sm'
                              : 'border border-slate-200 bg-slate-50 text-slate-500 hover:border-indigo-200 hover:text-indigo-600 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-400 dark:hover:text-indigo-400'
                          }`}
                        >
                          {fmt}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <span id="pdf-resolution" className="mb-2 block text-xs font-semibold text-slate-700 dark:text-slate-200">Resolution</span>
                    <div role="group" aria-labelledby="pdf-resolution" className="flex gap-2">
                      {RESOLUTIONS.map((entry) => (
                        <button
                          key={entry.dpi}
                          type="button"
                          aria-pressed={dpi === entry.dpi}
                          onClick={() => setDpi(entry.dpi)}
                          className={`min-h-11 flex-1 cursor-pointer rounded-xl text-xs font-bold transition-colors ${
                            dpi === entry.dpi ? 'bg-indigo-600 text-white' : 'border border-slate-200 bg-slate-50 text-slate-700 hover:border-indigo-200 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-300'
                          }`}
                        >
                          {entry.label}
                        </button>
                      ))}
                    </div>
                    <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300">{RESOLUTIONS.find((entry) => entry.dpi === dpi)?.hint}</p>
                  </div>

                  {/* Range select */}
                  <div>
                    <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 block mb-1">Page Ranges</label>
                    <input aria-label="Page Ranges"
                      type="text"
                      value={ranges}
                      onChange={(e) => setRanges(e.target.value)}
                      placeholder="e.g. 1-3, 5, 8-10"
                      className="tv-input text-xs font-bold text-slate-700 dark:text-slate-300"
                    />
                    <p className="text-[9px] text-slate-400 mt-1">For example 1-3, 5. Total pages: {pageCount}.</p>
                  </div>

                  {/* Quality slider — visible for JPG and WebP */}
                  {(outputFormat === 'jpg' || outputFormat === 'webp') && (
                    <div className="space-y-2 pt-1">
                      <div className="flex justify-between items-center">
                        <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">{outputFormat.toUpperCase()} Quality</span>
                        <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-lg dark:text-indigo-400 dark:bg-indigo-950/40">{quality}%</span>
                      </div>
                      <input aria-label="Image quality"
                        type="range"
                        min={40}
                        max={100}
                        value={quality}
                        onChange={(e) => setQuality(Number(e.target.value))}
                        className="w-full accent-indigo-600 cursor-pointer"
                      />
                      <div className="flex justify-between text-[9px] font-semibold text-slate-400 uppercase tracking-wider">
                        <span>Smaller Size</span>
                        <span>Best Quality</span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Primary convert action */}
                <button
                  type="button"
                  onClick={convert}
                  disabled={running || loading || pageCount === 0}
                  className="w-full flex items-center justify-center gap-2.5 rounded-2xl bg-indigo-600 px-6 py-4 text-sm font-bold text-white shadow-lg shadow-indigo-200 hover:bg-indigo-700 hover:shadow-xl active:scale-[0.97] transition-all disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
                >
                  {running ? (
                    <><div className="h-4 w-4 rounded-full border-2 border-white border-t-transparent animate-spin" />Converting…</>
                  ) : zipBlob || convertedPages.length > 0 ? (
                    <><RotateCcw className="h-4 w-4" />Convert again</>
                  ) : (
                    <><Images className="h-4 w-4" />Convert to Images</>
                  )}
                </button>
              </>
            )}

            {/* ZIP Download card (Only shown if multiple pages converted) */}
            {convertedPages.length > 1 && zipBlob && (
              <div className="rounded-2xl border border-emerald-250 bg-emerald-50 p-4 shadow-sm space-y-2.5 animate-fade-in dark:bg-emerald-950/40">
                <p className="text-xs text-emerald-800 font-bold flex items-center gap-1.5 dark:text-emerald-300">
                  <Sparkles className="h-3.5 w-3.5" /> All pages in one ZIP
                </p>
                <p className="text-[10px] text-slate-650 leading-normal font-medium dark:text-slate-400">
                  Download every page together:
                </p>
                <div className="text-[10px] font-bold text-slate-700 truncate font-mono bg-white/70 p-2 rounded-lg border border-emerald-100 dark:text-slate-300 dark:bg-slate-900 dark:border-emerald-900">
                  {zipName} ({formatBytes(zipBlob.size)})
                </div>
                <button
                  type="button"
                  onClick={() => triggerDownload(zipBlob, zipName)}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-xs font-bold text-white shadow-md shadow-emerald-250 hover:bg-emerald-700 transition-all cursor-pointer"
                >
                  <Download className="h-4 w-4" /> Download ZIP
                </button>
                <ActionBtn variant="secondary" fullWidth loading={joining} onClick={() => void downloadLongImage()} icon={<Images className="h-4 w-4" />}>
                  Download as one long image
                </ActionBtn>
              </div>
            )}

            {/* Start Over */}
            <button
              type="button"
              disabled={loading || running}
              onClick={() => {
                setFile(null);
                setPageCount(0);
                setRanges('');
                setStatus(null);
                setZipBlob(null);
                setZipName('');
                setConvertedPages([]);
                setRequiresPassword(false);
                setPdfPassword('');
                setProgressCurrent(0);
                setProgressTotal(0);
                setLightboxPage(null);
              }}
              className="w-full flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs font-bold text-slate-505 hover:text-rose-600 hover:border-rose-250 transition-all shadow-sm cursor-pointer dark:border-slate-800 dark:bg-slate-900 dark:hover:text-rose-400"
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
                  className="relative flex flex-col bg-white rounded-2xl shadow-2xl w-full max-w-4xl h-[90vh] sm:max-h-[85vh] overflow-hidden border border-slate-200 animate-scale-up dark:bg-slate-900 dark:border-slate-800"
                  onClick={(e) => e.stopPropagation()}
                >
                  {/* Header */}
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 p-4 bg-slate-50 gap-3 shrink-0 dark:border-slate-800 dark:bg-slate-950/40">
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-slate-800 truncate pr-4 dark:text-slate-200">PDF Preview: {file.name}</h3>
                      <p className="text-[10px] text-slate-500 font-medium dark:text-slate-400">Page {pdfPreviewActivePage} of {pageCount}</p>
                    </div>
                    
                    <div className="flex items-center gap-3 self-end sm:self-auto shrink-0">
                      {/* Zoom Controls */}
                      <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-xl p-1 shadow-xs dark:bg-slate-900 dark:border-slate-800">
                        <button
                          type="button"
                          disabled={pdfPreviewScale <= 0.5}
                          onClick={() => setPdfPreviewScale((s) => Math.max(0.5, s - 0.25))}
                          className="h-8 px-2.5 rounded-lg text-xs font-bold text-slate-655 hover:bg-slate-50 disabled:opacity-50 disabled:active:scale-100 transition cursor-pointer dark:hover:bg-slate-800 dark:text-slate-400"
                        >
                          Zoom -
                        </button>
                        <span className="text-[10px] font-bold text-slate-500 min-w-[40px] text-center dark:text-slate-400">
                          {Math.round(pdfPreviewScale * 100)}%
                        </span>
                        <button
                          type="button"
                          disabled={pdfPreviewScale >= 3.0}
                          onClick={() => setPdfPreviewScale((s) => Math.min(3.0, s + 0.25))}
                          className="h-8 px-2.5 rounded-lg text-xs font-bold text-slate-655 hover:bg-slate-50 disabled:opacity-50 disabled:active:scale-100 transition cursor-pointer dark:hover:bg-slate-800 dark:text-slate-400"
                        >
                          Zoom +
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => setPdfPreviewModalOpen(false)}
                        className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-505 hover:text-slate-700 transition focus:outline-hidden cursor-pointer dark:hover:text-slate-200"
                        aria-label="Close preview"
                      >
                        <X className="h-5 w-5" />
                      </button>
                    </div>
                  </div>

                  {/* Canvas/Page Viewer Area */}
                  <div className="flex-grow overflow-auto p-6 bg-slate-100/50 min-h-[300px] dark:bg-slate-800">
                    <div
                      style={{
                        width: pdfViewport ? `${pdfViewport.width * pdfPreviewScale}px` : 'auto',
                      }}
                      className="relative border border-slate-200 bg-white shadow-md rounded-lg overflow-hidden mx-auto transition-all duration-150 dark:border-slate-800 dark:bg-slate-900"
                    >
                      {pdfPreviewRendering && (
                        <div className="absolute inset-0 flex items-center justify-center bg-white/70 backdrop-blur-xs z-10 animate-fade-in dark:bg-slate-900">
                          <div className="flex flex-col items-center gap-2">
                            <div className="h-6 w-6 rounded-full border-2 border-indigo-600 border-t-transparent animate-spin" />
                            <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">Loading page…</span>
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
                  <div className="flex items-center justify-between border-t border-slate-100 p-4 bg-slate-50 shrink-0 dark:border-slate-800 dark:bg-slate-950/40">
                    <button
                      type="button"
                      disabled={pdfPreviewActivePage <= 1}
                      onClick={() => setPdfPreviewActivePage((p) => Math.max(1, p - 1))}
                      className="rounded-xl border border-slate-250 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100 transition cursor-pointer dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:border-slate-800"
                    >
                      Previous
                    </button>
                    
                    <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                      Page {pdfPreviewActivePage} of {pageCount}
                    </span>

                    <button
                      type="button"
                      disabled={pdfPreviewActivePage >= pageCount}
                      onClick={() => setPdfPreviewActivePage((p) => Math.min(pageCount, p + 1))}
                      className="rounded-xl border border-slate-250 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100 transition cursor-pointer dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:border-slate-800"
                    >
                      Next
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Lightbox Preview Modal */}
            {lightboxPage && (
              <div
                className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/95 p-4 backdrop-blur-xs animate-fade-in"
                role="dialog"
                aria-modal="true"
                onClick={() => setLightboxPage(null)}
              >
                <div
                  className="relative flex flex-col w-full max-w-5xl h-[90vh] overflow-hidden justify-between animate-scale-up"
                  onClick={(e) => e.stopPropagation()}
                >
                  {/* Top Bar */}
                  <div className="flex items-center justify-between text-white pb-4 border-b border-white/10 shrink-0">
                    <div className="min-w-0 pr-4">
                      <h3 className="text-sm font-bold truncate">
                        {file.name}
                      </h3>
                      <p className="text-[10px] text-slate-400 font-semibold mt-0.5">
                        Page {lightboxPage.pageNumber} of {convertedPages.length} · {lightboxPage.width}x{lightboxPage.height} px
                      </p>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      {/* Zoom Controls */}
                      <div className="flex items-center gap-1 bg-white/10 border border-white/10 rounded-xl p-1 shadow-sm shrink-0">
                        <button
                          type="button"
                          disabled={lightboxZoom <= 0.5}
                          onClick={() => setLightboxZoom((s) => Math.max(0.5, s - 0.1))}
                          className="h-8 px-2.5 rounded-lg text-xs font-bold text-white hover:bg-white/10 disabled:opacity-50 disabled:active:scale-100 transition cursor-pointer dark:hover:bg-slate-800"
                        >
                          Zoom -
                        </button>
                        <span className="text-[10px] font-bold text-white min-w-[40px] text-center">
                          {Math.round(lightboxZoom * 100)}%
                        </span>
                        <button
                          type="button"
                          disabled={lightboxZoom >= 3.0}
                          onClick={() => setLightboxZoom((s) => Math.min(3.0, s + 0.1))}
                          className="h-8 px-2.5 rounded-lg text-xs font-bold text-white hover:bg-white/10 disabled:opacity-50 disabled:active:scale-100 transition cursor-pointer dark:hover:bg-slate-800"
                        >
                          Zoom +
                        </button>
                      </div>

                      {/* Rotate & Flip Controls */}
                      <div className="flex items-center gap-1 bg-white/10 border border-white/10 rounded-xl p-1 shadow-sm shrink-0">
                        <button
                          type="button"
                          onClick={() => setLightboxRotation((r) => (r + 90) % 360)}
                          className="h-8 px-2.5 rounded-lg text-xs font-bold text-white hover:bg-white/10 transition cursor-pointer flex items-center gap-1 dark:hover:bg-slate-800"
                          title="Rotate 90° Clockwise"
                        >
                          <RotateCw className="h-3.5 w-3.5" /> Rotate
                        </button>
                        <button
                          type="button"
                          onClick={() => setLightboxFlipH((f) => !f)}
                          className="h-8 px-2.5 rounded-lg text-xs font-bold text-white hover:bg-white/10 transition cursor-pointer flex items-center gap-1 dark:hover:bg-slate-800"
                          title="Flip Horizontally"
                        >
                          <FlipHorizontal className="h-3.5 w-3.5" /> Flip H
                        </button>
                        <button
                          type="button"
                          onClick={() => setLightboxFlipV((f) => !f)}
                          className="h-8 px-2.5 rounded-lg text-xs font-bold text-white hover:bg-white/10 transition cursor-pointer flex items-center gap-1 dark:hover:bg-slate-800"
                          title="Flip Vertically"
                        >
                          <FlipVertical className="h-3.5 w-3.5" /> Flip V
                        </button>
                      </div>

                      {/* Download inside Lightbox */}
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => downloadPageAsFormat(lightboxPage, 'jpg')}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/10 px-3 py-1.5 text-xs font-bold text-white transition cursor-pointer dark:hover:bg-slate-800"
                        >
                          <Download className="h-3.5 w-3.5" /> JPG
                        </button>
                        <button
                          type="button"
                          onClick={() => downloadPageAsFormat(lightboxPage, 'png')}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/10 px-3 py-1.5 text-xs font-bold text-white transition cursor-pointer dark:hover:bg-slate-800"
                        >
                          <Download className="h-3.5 w-3.5" /> PNG
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => setLightboxPage(null)}
                        className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition cursor-pointer dark:hover:bg-slate-800"
                        aria-label="Close lightbox"
                      >
                        <X className="h-5 w-5" />
                      </button>
                    </div>
                  </div>

                  {/* Main Image Area with navigation chevrons */}
                  <div className="flex-grow flex items-center justify-between min-h-[250px] relative p-4">
                    {/* Prev button */}
                    <button
                      type="button"
                      disabled={convertedPages.findIndex(p => p.pageNumber === lightboxPage.pageNumber) === 0}
                      onClick={() => {
                        const idx = convertedPages.findIndex(p => p.pageNumber === lightboxPage.pageNumber);
                        if (idx > 0) setLightboxPage(convertedPages[idx - 1]);
                      }}
                      className="absolute left-2 z-10 p-2 rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-30 disabled:cursor-not-allowed text-white transition cursor-pointer dark:hover:bg-slate-800"
                    >
                      <ChevronLeft className="h-6 w-6" />
                    </button>

                    {/* Image */}
                    <div className="w-full h-full flex p-6 overflow-auto">
                      <div className="m-auto flex items-center justify-center p-8 shrink-0">
                        <img
                          src={lightboxPage.dataUrl}
                          alt={`Page ${lightboxPage.pageNumber}`}
                          style={{
                            width: `${550 * lightboxZoom}px`,
                            maxWidth: 'none',
                            transform: `rotate(${lightboxRotation}deg) scaleX(${lightboxFlipH ? -1 : 1}) scaleY(${lightboxFlipV ? -1 : 1})`,
                            transition: 'transform 0.2s ease-out, width 0.2s ease-out',
                            transformOrigin: 'center center',
                          }}
                          className="max-h-[65vh] object-contain rounded-lg shadow-2xl bg-white shrink-0 dark:bg-slate-900"
                        />
                      </div>
                    </div>

                    {/* Next button */}
                    <button
                      type="button"
                      disabled={convertedPages.findIndex(p => p.pageNumber === lightboxPage.pageNumber) === convertedPages.length - 1}
                      onClick={() => {
                        const idx = convertedPages.findIndex(p => p.pageNumber === lightboxPage.pageNumber);
                        if (idx < convertedPages.length - 1) setLightboxPage(convertedPages[idx + 1]);
                      }}
                      className="absolute right-2 z-10 p-2 rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-30 disabled:cursor-not-allowed text-white transition cursor-pointer dark:hover:bg-slate-800"
                    >
                      <ChevronRight className="h-6 w-6" />
                    </button>
                  </div>

                  {/* Footer Page Selector strip */}
                  <div className="flex gap-2 overflow-x-auto py-3 justify-center shrink-0 border-t border-white/10">
                    {convertedPages.map((p) => {
                      const isActive = p.pageNumber === lightboxPage.pageNumber;
                      return (
                        <button
                          key={p.pageNumber}
                          type="button"
                          onClick={() => setLightboxPage(p)}
                          className={`h-10 w-12 rounded-lg overflow-hidden border-2 shrink-0 transition ${
                            isActive ? 'border-indigo-500 scale-105' : 'border-transparent opacity-50 hover:opacity-100'
                          }`}
                        >
                          <img src={p.dataUrl} alt="" className="h-full w-full object-cover" />
                        </button>
                      );
                    })}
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
