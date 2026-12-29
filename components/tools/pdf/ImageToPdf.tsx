'use client';

import { useRevealResult } from '@/lib/hooks/useRevealResult';
import { ArrowDown, ArrowUp, Download, FileImage, Trash2, Eye, X, RotateCcw, GripVertical, ZoomIn, ZoomOut, RotateCw, FlipHorizontal, FlipVertical } from 'lucide-react';
import { useState, useEffect, useRef } from 'react';
import type { Tool } from '@/lib/catalog';
import { ActionBtn } from '@/components/tools/shared/ActionBtn';
import { drawSharp } from '@/lib/image-processing/frame';
import { DropZone } from '@/components/tools/shared/DropZone';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';
import { formatBytes, triggerDownload } from '@/lib/tool-utils';
import { errorStatus, successStatus, type UiStatus } from '@/lib/ui-status';
import { usePdfLib } from '@/lib/hooks/usePdfLib';
import { sanitizeDownloadFilename } from '@/lib/validation';
import { placeOnPage, type PageMargin, type PageOrientation, type PaperSize } from '@/lib/pdf/page-layout';

type Item = {
  id: string;
  file: File;
  src?: string;
};

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('Could not read image file.'));
    reader.readAsDataURL(file);
  });
}

function imageDimensions(src: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve({ width: image.width, height: image.height });
    image.onerror = () => reject(new Error('Could not decode image.'));
    image.src = src;
  });
}

async function convertToPngBuffer(file: File): Promise<ArrayBuffer> {
  const src = await fileToDataUrl(file);
  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const i = new Image();
    i.onload = () => resolve(i);
    i.onerror = () => reject(new Error('Could not decode image for PDF conversion.'));
    i.src = src;
  });

  const canvas = document.createElement('canvas');
  canvas.width = image.width;
  canvas.height = image.height;
  const context = canvas.getContext('2d');
  if (!context) {
    throw new Error('Canvas context not available.');
  }
  context.drawImage(image, 0, 0);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((nextBlob) => {
      if (!nextBlob) {
        reject(new Error('Could not prepare image for PDF conversion.'));
        return;
      }
      resolve(nextBlob);
    }, 'image/png');
  });

  return blob.arrayBuffer();
}

async function resizeAndCompressImage(file: File, src: string, maxDimension = 1920): Promise<{ buffer: ArrayBuffer; mime: string }> {
  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const i = new Image();
    i.onload = () => resolve(i);
    i.onerror = () => reject(new Error('Could not decode image for optimization.'));
    i.src = src;
  });

  let width = image.width;
  let height = image.height;

  if (width > maxDimension || height > maxDimension) {
    if (width > height) {
      height = Math.round((height * maxDimension) / width);
      width = maxDimension;
    } else {
      width = Math.round((width * maxDimension) / height);
      height = maxDimension;
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) {
    throw new Error('Canvas context not available.');
  }

  drawSharp(context, image, { sx: 0, sy: 0, sw: image.naturalWidth || image.width, sh: image.naturalHeight || image.height }, 0, 0, width, height);

  const exportMime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((nextBlob) => {
      if (!nextBlob) {
        reject(new Error('Could not optimize image.'));
        return;
      }
      resolve(nextBlob);
    }, exportMime, exportMime === 'image/jpeg' ? 0.85 : undefined);
  });

  const buffer = await blob.arrayBuffer();
  return { buffer, mime: exportMime };
}

import PdfViewer from '@/components/tools/shared/PdfViewer';

export default function ImageToPdf({ tool: _tool }: { tool: Tool }) {
  void _tool;
  const [items, setItems] = useState<Item[]>([]);
  const [outputName, setOutputName] = useState('images-document.pdf');
  const [status, setStatus] = useState<UiStatus>(null);
  const [pdfBlob, setPdfBlob] = useState<Blob | null>(null);
  const resultRef = useRevealResult(pdfBlob);
  const [previewItem, setPreviewItem] = useState<Item | null>(null);
  const [previewZoom, setPreviewZoom] = useState(1.0);
  const [previewRotation, setPreviewRotation] = useState(0);
  const [previewFlipH, setPreviewFlipH] = useState(false);
  const [previewFlipV, setPreviewFlipV] = useState(false);

  const openPreview = (item: Item) => {
    setPreviewItem(item);
    setPreviewZoom(1.0);
    setPreviewRotation(0);
    setPreviewFlipH(false);
    setPreviewFlipV(false);
  };

  const closePreview = () => {
    setPreviewItem(null);
    setPreviewZoom(1.0);
    setPreviewRotation(0);
    setPreviewFlipH(false);
    setPreviewFlipV(false);
  };

  const { loadPdfLib, loading, error } = usePdfLib();
  const [progressCurrent, setProgressCurrent] = useState(0);
  const [progressTotal, setProgressTotal] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);
  const [optimizeImages, setOptimizeImages] = useState(true);
  const [paper, setPaper] = useState<PaperSize>('fit');
  const [orientation, setOrientation] = useState<PageOrientation>('auto');
  const [margin, setMargin] = useState<PageMargin>('small');

  // Revoke thumbnail URLs only when the tool unmounts. A cleanup keyed on `items` would
  // revoke the URLs of images that are still queued every time one is removed or moved.
  const itemsRef = useRef<Item[]>([]);
  useEffect(() => {
    itemsRef.current = items;
  }, [items]);
  useEffect(() => () => {
    itemsRef.current.forEach((item) => {
      if (item.src) URL.revokeObjectURL(item.src);
    });
  }, []);

  async function onFiles(files: File[]) {
    const valid = files.filter((file) => file.type.startsWith('image/'));
    if (!valid.length) {
      setStatus(errorStatus('Only image files are supported.'));
      return;
    }

    setPdfBlob(null);

    // Create object URLs for thumbnails & preview popups. New images join the queue.
    const stamp = Date.now();
    const nextItems = valid.map((file, index) => ({
      id: `${stamp}-${index}-${file.name}`,
      file,
      src: URL.createObjectURL(file),
    }));

    setItems((previous) => [...previous, ...nextItems]);
    setStatus(null);
  }

  function move(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= items.length) {
      return;
    }

    setPdfBlob(null);
    const next = [...items];
    const [picked] = next.splice(index, 1);
    next.splice(target, 0, picked);
    setItems(next);
  }

  function remove(id: string) {
    setPdfBlob(null);
    const item = items.find((entry) => entry.id === id);
    if (item?.src) {
      URL.revokeObjectURL(item.src);
    }
    if (previewItem?.id === id) setPreviewItem(null);
    setItems((previous) => previous.filter((entry) => entry.id !== id));
  }

  function clearAllItems() {
    items.forEach((item) => {
      if (item.src) URL.revokeObjectURL(item.src);
    });
    setItems([]);
    setPdfBlob(null);
    setPreviewItem(null);
    setStatus(null);
  }

  const fileDragItem = useRef<number | null>(null);
  const fileDragOverItem = useRef<number | null>(null);

  function fileDragStart(index: number) {
    fileDragItem.current = index;
  }

  function fileDragEnter(index: number) {
    fileDragOverItem.current = index;
  }

  function fileDragEnd() {
    if (fileDragItem.current === null || fileDragOverItem.current === null) return;
    if (fileDragItem.current !== fileDragOverItem.current) {
      setPdfBlob(null);
      setItems((prev) => {
        const next = [...prev];
        const [moved] = next.splice(fileDragItem.current!, 1);
        next.splice(fileDragOverItem.current!, 0, moved);
        return next;
      });
    }
    fileDragItem.current = null;
    fileDragOverItem.current = null;
  }

  async function convert() {
    if (!items.length) {
      setStatus(errorStatus('Upload at least one image file.'));
      return;
    }

    try {
      setStatus(null);
      setPdfBlob(null);
      setIsProcessing(true);
      setProgressTotal(items.length);
      setProgressCurrent(0);
      
      const pdfLib = await loadPdfLib();
      const document = await pdfLib.PDFDocument.create();

      let current = 0;
      for (const item of items) {
        current++;
        setProgressCurrent(current);
        await new Promise((resolve) => setTimeout(resolve, 30));

        const file = item.file;
        const mime = file.type.toLowerCase();
        const src = item.src || URL.createObjectURL(file);
        const dimensions = await imageDimensions(src);
        const { page: pageSize, ...placement } = placeOnPage(dimensions, { paper, orientation, margin });
        const page = document.addPage(pageSize);

        const shouldOptimize = optimizeImages && (
          file.size > 1.5 * 1024 * 1024 || dimensions.width > 1920 || dimensions.height > 1920
        );

        if (shouldOptimize) {
          const { buffer, mime: optMime } = await resizeAndCompressImage(file, src);
          const embedded = optMime === 'image/png' 
            ? await document.embedPng(buffer)
            : await document.embedJpg(buffer);
          page.drawImage(embedded, placement);
        } else {
          if (mime === 'image/png') {
            const embedded = await document.embedPng(await file.arrayBuffer());
            page.drawImage(embedded, placement);
          } else if (mime === 'image/jpeg' || mime === 'image/jpg') {
            const embedded = await document.embedJpg(await file.arrayBuffer());
            page.drawImage(embedded, placement);
          } else {
            const converted = await convertToPngBuffer(file);
            const embedded = await document.embedPng(converted);
            page.drawImage(embedded, placement);
          }
        }
      }

      const bytes = await document.save();
      const safeName = sanitizeDownloadFilename(outputName, 'images-document.pdf');
      const blob = new Blob([bytes as any], { type: 'application/pdf' });
      setPdfBlob(blob);
      setStatus(successStatus(`PDF created successfully: ${safeName}`));
    } catch (caughtError) {
      const message = caughtError instanceof Error ? caughtError.message : 'Image to PDF conversion failed.';
      setStatus(errorStatus(message));
    } finally {
      setIsProcessing(false);
    }
  }

  const totalSize = items.reduce((sum, item) => sum + item.file.size, 0);

  return (
    <div className="space-y-5">
      <DropZone
        accept="image/jpeg,image/png,image/webp,image/avif,image/bmp,image/tiff"
        multiple
        compactLabel={items.length > 0 ? 'Add more photos' : undefined}
        onFiles={onFiles}
        minSize={1024}
        maxSize={50 * 1024 * 1024}
        sublabel="JPG, PNG or WebP. You can pick several."
        icon={<FileImage className="h-5 w-5" />}
      />

       {items.length ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{items.length} {items.length === 1 ? 'photo' : 'photos'}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Total size: {formatBytes(totalSize)}</p>
            </div>
            <ActionBtn variant="ghost" onClick={clearAllItems} disabled={isProcessing} icon={<Trash2 className="h-4 w-4" />}>Clear</ActionBtn>
          </div>


          <ul className="mt-4 space-y-2">
            {items.map((item, index) => (
              <li
                key={item.id}
                draggable
                onDragStart={() => fileDragStart(index)}
                onDragEnter={() => fileDragEnter(index)}
                onDragEnd={fileDragEnd}
                className="flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-3 cursor-grab active:cursor-grabbing hover:border-indigo-300 dark:hover:border-indigo-500 transition-colors select-none"
              >
                {item.src && (
                  <div className="h-10 w-10 shrink-0 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 flex items-center justify-center">
                    <img src={item.src} alt={item.file.name} className="h-full w-full object-cover" />
                  </div>
                )}
                <GripVertical className="hidden h-4 w-4 shrink-0 text-slate-400 dark:text-slate-500 sm:block" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-slate-800 dark:text-slate-100">{item.file.name}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{formatBytes(item.file.size)}</p>
                </div>
                {items.length > 1 && (
                  <span className="text-[10px] text-slate-400 dark:text-slate-500 select-none font-normal hidden sm:inline">drag</span>
                )}
                <button
                  type="button"
                  onClick={() => openPreview(item)}
                  aria-label={`See ${item.file.name}`}
                  className="tv-icon-btn hidden hover:text-indigo-600 sm:inline-flex dark:hover:text-indigo-400"
                  title="Preview Image"
                >
                  <Eye className="h-4 w-4" />
                </button>
                <button type="button" aria-label={`Move ${item.file.name} up`} onClick={() => move(index, -1)} disabled={isProcessing} className={`tv-icon-btn ${isProcessing ? 'opacity-30 cursor-not-allowed' : ''}`}><ArrowUp className="h-4 w-4" /></button>
                <button type="button" aria-label={`Move ${item.file.name} down`} onClick={() => move(index, 1)} disabled={isProcessing} className={`tv-icon-btn ${isProcessing ? 'opacity-30 cursor-not-allowed' : ''}`}><ArrowDown className="h-4 w-4" /></button>
                <button type="button" aria-label={`Remove ${item.file.name}`} onClick={() => remove(item.id)} disabled={isProcessing} className={`tv-icon-btn ${isProcessing ? 'opacity-30 cursor-not-allowed' : ''}`}><Trash2 className="h-4 w-4" /></button>
              </li>
            ))}
          </ul>

          <div className="mt-4">
            <label className="tv-label">File name</label>
            <input aria-label="Output filename" value={outputName} onChange={(event) => setOutputName(event.target.value)} disabled={isProcessing} className="tv-input" maxLength={120} />
          </div>

          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <label className="block">
              <span className="tv-label">Page size</span>
              <select value={paper} disabled={isProcessing} onChange={(event) => { setPaper(event.target.value as PaperSize); setPdfBlob(null); }} className="tv-input">
                <option value="fit">Same as picture</option>
                <option value="a4">A4 (print)</option>
                <option value="letter">US Letter</option>
              </select>
            </label>
            {paper !== 'fit' ? (
              <>
                <label className="block">
                  <span className="tv-label">Direction</span>
                  <select value={orientation} disabled={isProcessing} onChange={(event) => { setOrientation(event.target.value as PageOrientation); setPdfBlob(null); }} className="tv-input">
                    <option value="auto">Match each picture</option>
                    <option value="portrait">Portrait</option>
                    <option value="landscape">Landscape</option>
                  </select>
                </label>
                <label className="block">
                  <span className="tv-label">Margin</span>
                  <select value={margin} disabled={isProcessing} onChange={(event) => { setMargin(event.target.value as PageMargin); setPdfBlob(null); }} className="tv-input">
                    <option value="none">None</option>
                    <option value="small">Small</option>
                    <option value="large">Large</option>
                  </select>
                </label>
              </>
            ) : null}
          </div>

          <div className="mt-3 flex items-center gap-2">
            <input
              type="checkbox"
              id="optimizeImages"
              checked={optimizeImages}
              onChange={(e) => setOptimizeImages(e.target.checked)}
              disabled={isProcessing}
              className="h-4 w-4 rounded border-slate-300 text-indigo-650 focus:ring-indigo-500 cursor-pointer dark:border-slate-700 dark:text-indigo-400"
            />
            <label htmlFor="optimizeImages" className="text-xs font-semibold text-slate-700 cursor-pointer select-none dark:text-slate-300">
              Make large photos smaller (recommended)
            </label>
          </div>

          {/* Progress Bar */}
          {isProcessing && (
            <div className="mt-4 rounded-xl border border-indigo-150 bg-indigo-50/20 p-4 space-y-2 dark:bg-indigo-950/40 dark:border-indigo-900">
              <div className="flex items-center justify-between text-xs font-bold text-indigo-700 dark:text-indigo-300">
                <span className="flex items-center gap-1.5">
                  <div className="h-3.5 w-3.5 rounded-full border-2 border-indigo-600 border-t-transparent animate-spin" />
                  Generating PDF document...
                </span>
                <span>
                  {progressCurrent} / {progressTotal} Images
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

          <div className="tv-main-action mt-4 flex gap-3 rounded-xl bg-white dark:bg-slate-900">
            <ActionBtn className="flex-1 sm:flex-none" onClick={convert} loading={loading || isProcessing} icon={<Download className="h-4 w-4" />}>
              {pdfBlob ? 'Make it again' : 'Convert to PDF'}
            </ActionBtn>
            <ActionBtn
              variant="ghost"
              onClick={clearAllItems}
              disabled={isProcessing}
              icon={<RotateCcw className="h-4 w-4" />}
            >
              Start Over
            </ActionBtn>
          </div>

          {status ? <div className="mt-4"><StatusBadge type={status.type}>{status.message}</StatusBadge></div> : null}
          {error ? <div className="mt-4"><StatusBadge type="error">{error}</StatusBadge></div> : null}

          {pdfBlob && (
            <div ref={resultRef} className="scroll-mt-24 mt-6 rounded-2xl border border-emerald-100 bg-emerald-50/50 p-4 space-y-3 dark:bg-emerald-950/40 dark:border-emerald-900">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <h4 className="text-sm font-semibold text-emerald-900 dark:text-emerald-300">Your PDF is ready</h4>
                  <p className="text-xs text-slate-600 mt-0.5 dark:text-slate-400">Check it below, then download.</p>
                </div>
                <div className="flex flex-wrap gap-2 shrink-0">
                  <ActionBtn
                    onClick={() => triggerDownload(pdfBlob, sanitizeDownloadFilename(outputName, 'images-document.pdf'))}
                    icon={<Download className="h-4 w-4" />}
                  >
                    Download PDF
                  </ActionBtn>
                  <ActionBtn
                    variant="ghost"
                    onClick={convert}
                    loading={loading}
                    icon={<RotateCcw className="h-4 w-4" />}
                  >
                    Make it again
                  </ActionBtn>
                </div>
              </div>
              <div className="h-[380px] w-full rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800">
                <PdfViewer file={pdfBlob} filename={outputName} />
              </div>
            </div>
          )}
        </div>
      ) : null}

      {/* Image Preview Modal */}
      {previewItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs animate-fade-in"
          role="dialog"
          aria-modal="true"
          onClick={closePreview}
        >
          <div
            className="relative flex flex-col bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-[90vw] lg:max-w-4xl max-h-[90vh] overflow-hidden border border-slate-200 dark:border-slate-800 animate-scale-up"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header with Title and Rich Toolbar on Top */}
            <div className="flex flex-col border-b border-slate-100 dark:border-slate-800 p-4 bg-slate-50 dark:bg-slate-800/60 shrink-0 gap-3">
              {/* Row 1: Title and Close Button */}
              <div className="flex items-center justify-between w-full">
                <div>
                  <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200 truncate max-w-md">{previewItem.file.name}</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{formatBytes(previewItem.file.size)}</p>
                </div>
                <button
                  type="button"
                  onClick={closePreview}
                  className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 transition focus:outline-hidden focus:ring-2 focus:ring-indigo-500 cursor-pointer shrink-0"
                  aria-label="Close preview"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Row 2: Rich Adjustment Tools */}
              <div className="flex flex-wrap items-center justify-between gap-3 w-full border-t border-slate-200/50 dark:border-slate-700/50 pt-2.5">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={previewZoom <= 0.5}
                    onClick={() => setPreviewZoom((z) => Math.max(0.5, z - 0.1))}
                    className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-755 text-slate-600 dark:text-slate-300 disabled:opacity-30 transition cursor-pointer"
                    title="Zoom Out"
                  >
                    <ZoomOut className="h-4 w-4" />
                  </button>
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-200 min-w-[45px] text-center select-none">
                    {Math.round(previewZoom * 100)}%
                  </span>
                  <button
                    type="button"
                    disabled={previewZoom >= 3.0}
                    onClick={() => setPreviewZoom((z) => Math.min(3.0, z + 0.1))}
                    className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-755 text-slate-600 dark:text-slate-300 disabled:opacity-30 transition cursor-pointer"
                    title="Zoom In"
                  >
                    <ZoomIn className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewZoom(1)}
                    className="text-[10px] font-bold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/40 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 px-2.5 py-1 rounded-md transition cursor-pointer"
                  >
                    Reset Zoom
                  </button>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setPreviewRotation((r) => (r + 90) % 360)}
                    className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-755 text-slate-600 dark:text-slate-300 transition flex items-center gap-1 text-xs font-semibold cursor-pointer"
                    title="Rotate 90° Clockwise"
                  >
                    <RotateCw className="h-4 w-4" /> Rotate
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewFlipH((f) => !f)}
                    className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-755 text-slate-600 dark:text-slate-300 transition flex items-center gap-1 text-xs font-semibold cursor-pointer"
                    title="Flip Horizontally"
                  >
                    <FlipHorizontal className="h-4 w-4" /> Flip H
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewFlipV((f) => !f)}
                    className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-755 text-slate-600 dark:text-slate-300 transition flex items-center gap-1 text-xs font-semibold cursor-pointer"
                    title="Flip Vertically"
                  >
                    <FlipVertical className="h-4 w-4" /> Flip V
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <a
                    href={previewItem.src}
                    download={previewItem.file.name}
                    className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-755 text-slate-650 dark:text-slate-350 transition border border-slate-200 dark:border-slate-700 cursor-pointer"
                    title="Download Image"
                  >
                    <Download className="h-4 w-4" />
                  </a>
                </div>
              </div>
            </div>

            <div className="flex-grow overflow-auto bg-slate-100/50 dark:bg-slate-950/40 p-4">
              <div className="relative flex w-full h-full overflow-auto p-4 min-h-[400px]">
                <div className="m-auto flex items-center justify-center p-8 shrink-0">
                  {previewItem.src && (
                    <img
                      src={previewItem.src}
                      alt={previewItem.file.name}
                      style={{
                        width: `${480 * previewZoom}px`,
                        maxWidth: 'none',
                        transform: `rotate(${previewRotation}deg) scaleX(${previewFlipH ? -1 : 1}) scaleY(${previewFlipV ? -1 : 1})`,
                        transition: 'transform 0.2s ease-out, width 0.2s ease-out',
                        transformOrigin: 'center center',
                      }}
                      className="max-h-[60vh] object-contain rounded-lg shadow-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shrink-0"
                    />
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
