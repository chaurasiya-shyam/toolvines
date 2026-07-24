'use client';

import { useEffect, useRef, useState } from 'react';
import { RotateCw, Trash2, Undo2, Eye, ZoomIn, ZoomOut, FlipHorizontal, FlipVertical, Download, X } from 'lucide-react';

export interface GridPageItem {
  id: string;
  file: File;
  pageIndex: number; // 0-based index of page in the specific file
  label: string;     // e.g. "Doc A - Page 1"
}

interface PdfPageGridProps {
  // Single-file mode
  file?: File | null;
  pageCount?: number;
  pageOrder?: number[]; // indices 0-based
  onPageOrderChange?: (newOrder: number[]) => void;
  password?: string;
  passwords?: Record<string, string>;

  // Multi-file mode
  pages?: GridPageItem[];
  onPagesReorder?: (newPages: GridPageItem[]) => void;

  // Selection Checkboxes
  selectable?: boolean;
  selectedPages?: Set<number>; // indices 0-based in the array
  onSelectionChange?: (selected: Set<number>) => void;
  // Page Deletion Overlays
  deletable?: boolean;
  deletedPages?: Set<number>; // indices 0-based in the array
  onDeletedChange?: (deleted: Set<number>) => void;
  // Live Rotatable Indicator controls
  rotatable?: boolean;
  rotations?: Record<number, number>; // index -> degrees (0, 90, 180, 270)
  onRotationChange?: (rotations: Record<number, number>) => void;
}

const PDF_JS_SRC = 'https://unpkg.com/pdfjs-dist@3.11.174/build/pdf.min.js';
const PDF_JS_WORKER_SRC = 'https://unpkg.com/pdfjs-dist@3.11.174/build/pdf.worker.min.js';

async function loadPdfJs() {
  if (typeof window === 'undefined') return null;
  if ((window as any).pdfjsLib) {
    return (window as any).pdfjsLib;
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

  const pdfjs = (window as any).pdfjsLib;
  if (!pdfjs) {
    throw new Error('Could not initialize PDF rendering engine.');
  }

  pdfjs.GlobalWorkerOptions.workerSrc = PDF_JS_WORKER_SRC;
  return pdfjs;
}

function PdfPageThumbnail({
  doc,
  pageNumber,
  rotation = 0,
}: {
  doc: any;
  pageNumber: number;
  rotation?: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [rendered, setRendered] = useState(false);

  useEffect(() => {
    let active = true;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !rendered && doc) {
          observer.disconnect();
          renderThumbnail();
        }
      },
      { rootMargin: '100px' }
    );

    if (canvasRef.current) {
      observer.observe(canvasRef.current);
    }

    async function renderThumbnail() {
      try {
        const page = await doc.getPage(pageNumber);
        const viewport = page.getViewport({ scale: 0.3 });
        const canvas = canvasRef.current;
        if (!canvas || !active) return;

        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        await page.render({ canvasContext: ctx, viewport }).promise;
        setRendered(true);
      } catch (err) {
        console.error('Thumbnail render error:', err);
      }
    }

    return () => {
      active = false;
      observer.disconnect();
    };
  }, [doc, pageNumber, rendered]);

  return (
    <div className="relative overflow-hidden rounded-lg bg-slate-100 flex items-center justify-center border border-slate-200 aspect-[3/4] w-full p-2">
      <canvas
        ref={canvasRef}
        className="max-h-full max-w-full transition-transform duration-200 shadow-sm"
        style={{ transform: `rotate(${rotation}deg)` }}
      />
      {!rendered && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="h-5 w-5 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
        </div>
      )}
    </div>
  );
}

export default function PdfPageGrid({
  file,
  pageCount = 0,
  pageOrder,
  onPageOrderChange,
  password,
  passwords,
  pages,
  onPagesReorder,
  selectable = false,
  selectedPages,
  onSelectionChange,
  deletable = false,
  deletedPages,
  onDeletedChange,
  rotatable = false,
  rotations,
  onRotationChange,
}: PdfPageGridProps) {
  // Cache of PDF.js documents mapped by File
  const [docsCache, setDocsCache] = useState<Map<File, any>>(new Map());
  const [loading, setLoading] = useState(true);
  const dragItem = useRef<number | null>(null);
  const dragOverItem = useRef<number | null>(null);
  const [previewItem, setPreviewItem] = useState<{ file: File; pageIndex: number } | null>(null);
  const [previewZoom, setPreviewZoom] = useState(1.0);
  const [previewRotation, setPreviewRotation] = useState(0);
  const [previewFlipH, setPreviewFlipH] = useState(false);
  const [previewFlipV, setPreviewFlipV] = useState(false);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const openPreview = (item: { file: File; pageIndex: number }) => {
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



  useEffect(() => {
    let active = true;
    async function loadDocs() {
      setLoading(true);
      const filesToLoad: File[] = [];
      if (pages) {
        pages.forEach((p) => {
          if (!filesToLoad.includes(p.file)) {
            filesToLoad.push(p.file);
          }
        });
      } else if (file) {
        filesToLoad.push(file);
      }

      const nextCache = new Map(docsCache);
      let updated = false;

      for (const f of filesToLoad) {
        if (!nextCache.has(f)) {
          try {
            const pdfjs = await loadPdfJs();
            if (!pdfjs) continue;
            const arrayBuffer = await f.arrayBuffer();
            const docPassword = passwords?.[f.name] || password;
            const pdfDoc = await pdfjs.getDocument({ data: arrayBuffer, password: docPassword }).promise;
            nextCache.set(f, pdfDoc);
            updated = true;
          } catch (err) {
            console.error('Failed to load PDF doc for thumbnails:', f.name, err);
          }
        }
      }

      if (active) {
        if (updated) {
          setDocsCache(nextCache);
        }
        setLoading(false);
      }
    }
    loadDocs();
    return () => {
      active = false;
    };
  }, [file, pages, password, passwords, docsCache]);

  const isMultiFileMode = Boolean(pages);
  const itemsCount = isMultiFileMode ? pages!.length : pageCount;
  const indices = !isMultiFileMode ? (pageOrder || Array.from({ length: pageCount }, (_, i) => i)) : [];

  // Drag & Drop Sorting handlers
  function dragStart(index: number) {
    dragItem.current = index;
  }

  function dragEnter(index: number) {
    dragOverItem.current = index;
  }

  function dragEnd() {
    if (dragItem.current === null || dragOverItem.current === null) return;
    if (dragItem.current !== dragOverItem.current) {
      if (isMultiFileMode && pages && onPagesReorder) {
        const nextPages = [...pages];
        const [moved] = nextPages.splice(dragItem.current, 1);
        nextPages.splice(dragOverItem.current, 0, moved);
        onPagesReorder(nextPages);
      } else if (!isMultiFileMode && onPageOrderChange) {
        const nextOrder = [...indices];
        const [moved] = nextOrder.splice(dragItem.current, 1);
        nextOrder.splice(dragOverItem.current, 0, moved);
        onPageOrderChange(nextOrder);
      }
    }
    dragItem.current = null;
    dragOverItem.current = null;
  }

  // Operation toggles
  function toggleSelection(index: number) {
    if (!selectable || !selectedPages) return;
    const nextSelected = new Set(selectedPages);
    if (nextSelected.has(index)) {
      nextSelected.delete(index);
    } else {
      nextSelected.add(index);
    }
    onSelectionChange?.(nextSelected);
  }

  function toggleDeletion(index: number) {
    if (!deletable || !deletedPages) return;
    const nextDeleted = new Set(deletedPages);
    if (nextDeleted.has(index)) {
      nextDeleted.delete(index);
    } else {
      nextDeleted.add(index);
    }
    onDeletedChange?.(nextDeleted);
  }

  function rotatePage(index: number) {
    if (!rotatable || !rotations) return;
    const nextRotations = { ...rotations };
    const current = nextRotations[index] || 0;
    nextRotations[index] = (current + 90) % 360;
    onRotationChange?.(nextRotations);
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-12 space-y-3 bg-slate-50 border border-slate-200 rounded-2xl">
        <div className="h-8 w-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-xs font-semibold text-slate-500">Preparing document thumbnails...</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 max-h-[60vh] overflow-y-auto p-2 border border-slate-100 rounded-2xl bg-slate-50/50">
      {Array.from({ length: itemsCount }).map((_, index) => {
        const itemIdx = isMultiFileMode ? index : indices[index];
        const pageItem = isMultiFileMode ? pages![itemIdx] : null;
        
        const currentFile = isMultiFileMode ? pageItem!.file : file;
        const pageNumInFile = isMultiFileMode ? pageItem!.pageIndex + 1 : itemIdx + 1;
        const pageLabel = isMultiFileMode ? pageItem!.label : `Page ${pageNumInFile}`;
        const doc = docsCache.get(currentFile!);

        const isDeleted = deletedPages?.has(itemIdx) ?? false;
        const isSelected = selectedPages?.has(itemIdx) ?? false;
        const rotation = rotations?.[itemIdx] ?? 0;

        return (
          <div
            key={isMultiFileMode ? pageItem!.id : itemIdx}
            draggable={!isDeleted}
            onDragStart={() => dragStart(index)}
            onDragEnter={() => dragEnter(index)}
            onDragEnd={dragEnd}
            onDragOver={(e) => e.preventDefault()}
            className={`relative flex flex-col items-center p-3 rounded-xl border transition-all duration-200 bg-white group ${
              isDeleted
                ? 'border-red-200 opacity-60 bg-red-50/20'
                : isSelected && selectable
                ? 'border-indigo-500 ring-2 ring-indigo-200 shadow-md'
                : 'border-slate-200 hover:border-slate-300 hover:shadow-sm'
            } ${!isDeleted ? 'cursor-grab active:cursor-grabbing' : ''}`}
          >
            {/* Thumbnail Canvas */}
            <PdfPageThumbnail doc={doc} pageNumber={pageNumInFile} rotation={rotation} />

            {/* Bottom Overlay Label / Info */}
            <div className="mt-2 flex items-center justify-between w-full text-[11px] font-bold text-slate-500 leading-tight">
              <span className="truncate pr-1 max-w-[70%]" title={pageLabel}>{pageLabel}</span>
              <div className="flex items-center gap-0.5 shrink-0">
                {!isDeleted && (
                  <button
                    type="button"
                    onClick={() => openPreview({ file: currentFile!, pageIndex: pageNumInFile - 1 })}
                    className="rounded-lg p-0.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition"
                    title="Preview Page"
                  >
                    <Eye className="h-3.5 w-3.5" />
                  </button>
                )}
                {rotatable && !isDeleted && (
                  <button
                    type="button"
                    onClick={() => rotatePage(itemIdx)}
                    className="rounded-lg p-0.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition"
                    title="Rotate Page 90°"
                  >
                    <RotateCw className="h-3.5 w-3.5" />
                  </button>
                )}
                {deletable && !isDeleted && (
                  <button
                    type="button"
                    onClick={() => toggleDeletion(itemIdx)}
                    className="rounded-lg p-0.5 text-slate-400 hover:text-red-600 hover:bg-red-50 transition"
                    title="Remove Page"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Checkbox overlay for selectable mode */}
            {selectable && !isDeleted && (
              <div className="absolute top-2.5 left-2.5 z-10">
                <input
                  type="checkbox"
                  checked={isSelected}
                  onChange={() => toggleSelection(itemIdx)}
                  className="h-4.5 w-4.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                  aria-label={`Select page ${pageLabel}`}
                />
              </div>
            )}

            {/* Deleted state overlay */}
            {isDeleted && deletable && (
              <div className="absolute inset-0 bg-red-900/10 backdrop-blur-[1px] flex flex-col items-center justify-center rounded-xl p-2 animate-fade-in">
                <span className="text-xs font-bold text-red-700 bg-white/95 px-2.5 py-1 rounded-full border border-red-200 shadow-sm flex items-center gap-1.5 select-none">
                  <Trash2 className="h-3 w-3" /> Deleted
                </span>
                <button
                  type="button"
                  onClick={() => toggleDeletion(itemIdx)}
                  className="mt-2 text-[10px] font-bold text-indigo-700 bg-white/95 hover:bg-white border border-slate-200 rounded-lg px-2 py-1 flex items-center gap-1 shadow-xs transition"
                >
                  <Undo2 className="h-3 w-3" /> Undo
                </button>
              </div>
            )}
          </div>
        );
      })}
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
                <span className="text-sm font-semibold text-slate-800 dark:text-slate-250 truncate pr-4">
                  Page Preview: {previewItem.file.name} (Page {previewItem.pageIndex + 1})
                </span>
                <button
                  type="button"
                  onClick={closePreview}
                  className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 hover:text-slate-750 dark:text-slate-400 dark:hover:text-slate-200 transition focus:outline-hidden focus:ring-2 focus:ring-indigo-500 cursor-pointer shrink-0"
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
                    className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 disabled:opacity-30 transition cursor-pointer"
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
                    className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 disabled:opacity-30 transition cursor-pointer"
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
                    className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition flex items-center gap-1 text-xs font-semibold cursor-pointer"
                    title="Rotate 90° Clockwise"
                  >
                    <RotateCw className="h-4 w-4" /> Rotate
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewFlipH((f) => !f)}
                    className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition flex items-center gap-1 text-xs font-semibold cursor-pointer"
                    title="Flip Horizontally"
                  >
                    <FlipHorizontal className="h-4 w-4" /> Flip H
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewFlipV((f) => !f)}
                    className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition flex items-center gap-1 text-xs font-semibold cursor-pointer"
                    title="Flip Vertically"
                  >
                    <FlipVertical className="h-4 w-4" /> Flip V
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      const canvas = previewCanvasRef.current;
                      if (canvas) {
                        const a = document.createElement('a');
                        a.href = canvas.toDataURL('image/png');
                        a.download = `${previewItem.file.name.replace(/\.pdf$/i, '')}-page-${previewItem.pageIndex + 1}.png`;
                        a.click();
                      }
                    }}
                    className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-755 text-slate-650 dark:text-slate-350 transition cursor-pointer border border-slate-200 dark:border-slate-700"
                    title="Download Page Image"
                  >
                    <Download className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>

            <div className="flex-1 overflow-auto bg-slate-100/50 dark:bg-slate-950/40 p-4">
              <PdfLargePagePreview 
                file={previewItem.file} 
                password={passwords?.[previewItem.file.name] || password} 
                pageNumber={previewItem.pageIndex + 1} 
                zoom={previewZoom}
                rotation={previewRotation}
                flipH={previewFlipH}
                flipV={previewFlipV}
                canvasRef={previewCanvasRef}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function PdfLargePagePreview({ 
  file, 
  password, 
  pageNumber,
  zoom,
  rotation,
  flipH,
  flipV,
  canvasRef
}: { 
  file: File; 
  password?: string; 
  pageNumber: number;
  zoom: number;
  rotation: number;
  flipH: boolean;
  flipV: boolean;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
}) {
  const [loading, setLoading] = useState(true);
  const [dimensions, setDimensions] = useState<{ width: number; height: number } | null>(null);

  useEffect(() => {
    let active = true;
    async function renderLarge() {
      try {
        const pdfjs = await loadPdfJs();
        if (!pdfjs) return;
        const arrayBuffer = await file.arrayBuffer();
        const doc = await pdfjs.getDocument({ data: arrayBuffer, password }).promise;
        const page = await doc.getPage(pageNumber);
        const viewport = page.getViewport({ scale: 1.2 });
        const canvas = canvasRef.current;
        if (!canvas || !active) return;

        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        await page.render({ canvasContext: ctx, viewport }).promise;
        if (active) {
          setDimensions({ width: viewport.width, height: viewport.height });
          setLoading(false);
        }
      } catch (err) {
        console.error('Large preview render error:', err);
      }
    }
    renderLarge();
    return () => {
      active = false;
    };
  }, [file, pageNumber, password]);

  return (
    <div className="relative flex w-full h-full overflow-auto p-4 min-h-[400px]">
      <div className="m-auto flex items-center justify-center p-8 shrink-0">
        <canvas 
          ref={canvasRef} 
          style={{
            width: dimensions ? `${dimensions.width * 0.55 * zoom}px` : 'auto',
            maxWidth: 'none',
            transform: `rotate(${rotation}deg) scaleX(${flipH ? -1 : 1}) scaleY(${flipV ? -1 : 1})`,
            transition: 'transform 0.2s ease-out, width 0.2s ease-out',
            transformOrigin: 'center center',
          }}
          className="shadow-md rounded bg-white shrink-0" 
        />
      </div>
      {loading && (
        <div className="absolute inset-0 flex items-center justify-center bg-white/50 dark:bg-slate-900/50">
          <div className="h-6 w-6 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
        </div>
      )}
    </div>
  );
}
