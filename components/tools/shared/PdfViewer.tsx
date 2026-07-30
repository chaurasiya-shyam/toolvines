'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ZoomIn, ZoomOut, RotateCw, Download, Loader2, ChevronLeft, ChevronRight } from 'lucide-react';
import { triggerDownload } from '@/lib/tool-utils';

interface PdfViewerProps {
  file: File | Blob | string | null;
  filename?: string;
  password?: string;
  onLoaded?: () => void;
  pageRotations?: Record<number, number>;
}

const PDF_JS_SRC = '/libs/pdf/pdf.min.js';
const PDF_JS_WORKER_SRC = '/libs/pdf/pdf.worker.min.js';

const PDF_JS_FALLBACK_SRC = 'https://unpkg.com/pdfjs-dist@3.11.174/build/pdf.min.js';
const PDF_JS_WORKER_FALLBACK_SRC = 'https://unpkg.com/pdfjs-dist@3.11.174/build/pdf.worker.min.js';

async function loadPdfJs() {
  if (typeof window === 'undefined') return null;
  if ((window as any).pdfjsLib) return (window as any).pdfjsLib;

  const loadScript = (src: string) => {
    return new Promise<void>((resolve, reject) => {
      const script = document.createElement('script');
      script.src = src;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error(`Failed to load ${src}`));
      document.head.appendChild(script);
    });
  };

  try {
    await loadScript(PDF_JS_SRC);
    const pdfjs = (window as any).pdfjsLib;
    if (pdfjs) {
      pdfjs.GlobalWorkerOptions.workerSrc = PDF_JS_WORKER_SRC;
      return pdfjs;
    }
  } catch (_) {
    // Local failed / not found — fallback to unpkg CDN
    try {
      await loadScript(PDF_JS_FALLBACK_SRC);
      const pdfjs = (window as any).pdfjsLib;
      if (pdfjs) {
        pdfjs.GlobalWorkerOptions.workerSrc = PDF_JS_WORKER_FALLBACK_SRC;
        return pdfjs;
      }
    } catch (err: any) {
      throw new Error('PDF engine failed to load. Check your internet connection.');
    }
  }
  throw new Error('Could not initialize PDF rendering engine.');
}

// ─── PageCanvas: renders lazily, only when isNear === true ───────────────────
interface PageCanvasProps {
  doc: any;
  pageNum: number;
  effectiveScale: number;
  rotation: number;
  pageRotations?: Record<number, number>;
  isNear: boolean;
}

function PageCanvas({ doc, pageNum, effectiveScale, rotation, pageRotations, isNear }: PageCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const renderTaskRef = useRef<any>(null);
  const [rendered, setRendered] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!doc || !canvas) return;
    if (!isNear) {
      // Far from viewport — hide but keep layout stable
      canvas.style.opacity = '0';
      return;
    }

    let cancelled = false;

    async function render() {
      if (!canvas) return;
      // Cancel in-flight render
      if (renderTaskRef.current) {
        try { renderTaskRef.current.cancel(); } catch (_) {}
        renderTaskRef.current = null;
      }

      try {
        const page = await doc.getPage(pageNum);
        if (cancelled) return;

        const extra = pageRotations?.[pageNum - 1] ?? 0;
        const viewport = page.getViewport({
          scale: effectiveScale,
          rotation: (page.rotate ?? 0) + extra + rotation,
        });

        const pr = window.devicePixelRatio || 1;
        canvas.width = viewport.width * pr;
        canvas.height = viewport.height * pr;
        canvas.style.width = `${viewport.width}px`;
        canvas.style.height = `${viewport.height}px`;

        const ctx = canvas.getContext('2d');
        if (!ctx || cancelled) return;
        ctx.setTransform(pr, 0, 0, pr, 0, 0);

        const task = page.render({ canvasContext: ctx, viewport });
        renderTaskRef.current = task;
        await task.promise;
        renderTaskRef.current = null;
        if (!cancelled) {
          canvas.style.opacity = '1';
          setRendered(true);
        }
      } catch (e: any) {
        if (e?.name !== 'RenderingCancelledException') console.error('Render error p' + pageNum, e);
      }
    }

    render();
    return () => { cancelled = true; };
  }, [doc, pageNum, effectiveScale, rotation, pageRotations, isNear]);

  return (
    <div className="relative flex items-center justify-center w-full">
      {/* Skeleton placeholder shown until first render */}
      {!rendered && isNear && (
        <div
          className="absolute inset-0 bg-white rounded-lg flex items-center justify-center"
          style={{ zIndex: 1 }}
        >
          <Loader2 className="h-6 w-6 animate-spin text-indigo-400" />
        </div>
      )}
      <canvas
        ref={canvasRef}
        className="shadow-xl border border-slate-200/70 bg-white rounded-lg max-w-full transition-opacity duration-200"
        style={{ opacity: 0 }}
      />
    </div>
  );
}

// ─── PageSlot: scroll-snap slot, 93% min-height ─────────────────────────────
function PageSlot({
  pageNum,
  containerHeight,
  children,
}: {
  pageNum: number;
  containerHeight: number;
  children: React.ReactNode;
}) {
  return (
    <div
      data-page={pageNum}
      className="flex flex-col items-center w-full px-4 pt-4 pb-3"
      style={{
        scrollSnapAlign: 'start',
        minHeight: containerHeight > 0 ? `${containerHeight * 0.93}px` : '93vh',
      }}
    >
      <div className="text-[9px] font-bold text-slate-400 mb-2 select-none tracking-widest uppercase">
        Page {pageNum}
      </div>
      {children}
    </div>
  );
}

// ─── PdfViewer ───────────────────────────────────────────────────────────────
export default function PdfViewer({ file, filename, password, onLoaded, pageRotations }: PdfViewerProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const pdfDocRef = useRef<any>(null);
  const renderObserverRef = useRef<IntersectionObserver | null>(null);
  const trackObserverRef = useRef<IntersectionObserver | null>(null);
  const isProgrammaticRef = useRef(false);
  const naturalWidthRef = useRef<number>(0);

  const [pdfDoc, setPdfDoc] = useState<any>(null);
  const [numPages, setNumPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [nearPages, setNearPages] = useState<Set<number>>(new Set([1]));
  const [containerWidth, setContainerWidth] = useState(0);
  const [containerHeight, setContainerHeight] = useState(0);
  const [userZoom, setUserZoom] = useState(1.0);
  const [rotation, setRotation] = useState(0);
  const [docLoading, setDocLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pageInput, setPageInput] = useState('1');

  const onLoadedRef = useRef(onLoaded);
  useEffect(() => { onLoadedRef.current = onLoaded; }, [onLoaded]);

  // ── Auto fit-width scale ────────────────────────────────────────────────
  // eslint-disable-next-line react-hooks/refs
  const autoScale = naturalWidthRef.current > 0 && containerWidth > 0
    // eslint-disable-next-line react-hooks/refs
    ? containerWidth / naturalWidthRef.current
    : 1.0;
  const effectiveScale = autoScale * userZoom;

  // ── ResizeObserver: track container size ───────────────────────────────
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      setContainerWidth(entry.contentRect.width - 32); // subtract 2x padding
      setContainerHeight(entry.contentRect.height);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // ── Load PDF document ──────────────────────────────────────────────────
  useEffect(() => {
    if (!file) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setPdfDoc(null); setNumPages(0); setCurrentPage(1);
      setPageInput('1'); setNearPages(new Set([1]));
      return;
    }
    let isMounted = true;
    setDocLoading(true); setError(null);

    async function load() {
      if (pdfDocRef.current?._file === file) { setDocLoading(false); return; }
      try {
        const pdfjs = await loadPdfJs();
        if (!pdfjs) return;
        let data: any;
        if (file instanceof File || file instanceof Blob) {
          data = { data: new Uint8Array(await file.arrayBuffer()) };
          if (password) data.password = password;
        } else {
          data = { url: file };
          if (password) data.password = password;
        }
        const doc = await pdfjs.getDocument(data).promise;
        if (!isMounted) return;

        // Cache natural page width for fit-width calculation
        const p1 = await doc.getPage(1);
        naturalWidthRef.current = p1.getViewport({ scale: 1, rotation: 0 }).width;

        doc._file = file;
        pdfDocRef.current = doc;
        setPdfDoc(doc);
        setNumPages(doc.numPages);
        setCurrentPage(1); setPageInput('1');
        setNearPages(new Set([1, 2]));
        setDocLoading(false);
        onLoadedRef.current?.();
      } catch (err: any) {
        if (err.name !== 'PasswordException') console.error(err);
        if (isMounted) { setError(err.message ?? 'Failed to load PDF.'); setDocLoading(false); }
      }
    }
    load();
    return () => { isMounted = false; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file, password]);

  // ── IntersectionObserver 1: render gate (±1 neighbour) ────────────────
  useEffect(() => {
    const container = scrollRef.current;
    if (!container || !pdfDoc) return;

    renderObserverRef.current?.disconnect();
    renderObserverRef.current = new IntersectionObserver(
      (entries) => {
        setNearPages(prev => {
          const next = new Set(prev);
          entries.forEach(e => {
            const pg = Number((e.target as HTMLElement).dataset.page);
            if (!pg) return;
            if (e.isIntersecting) {
              next.add(pg);
              next.add(pg - 1); // preload prev
              next.add(pg + 1); // preload next
            } else if (!e.isIntersecting) {
              // Keep ±1 from current page always near
              if (Math.abs(pg - currentPage) > 2) next.delete(pg);
            }
          });
          return next;
        });
      },
      { root: container, rootMargin: '150% 0px', threshold: 0 }
    );

    const slots = container.querySelectorAll('[data-page]');
    slots.forEach(s => renderObserverRef.current!.observe(s));
    return () => renderObserverRef.current?.disconnect();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pdfDoc, numPages]);

  // ── IntersectionObserver 2: page tracker ──────────────────────────────
  useEffect(() => {
    const container = scrollRef.current;
    if (!container || !pdfDoc) return;

    trackObserverRef.current?.disconnect();
    trackObserverRef.current = new IntersectionObserver(
      (entries) => {
        if (isProgrammaticRef.current) return;
        let best: { pg: number; ratio: number } | null = null;
        entries.forEach(e => {
          const pg = Number((e.target as HTMLElement).dataset.page);
          if (!pg) return;
          if (!best || e.intersectionRatio > best.ratio) {
            best = { pg, ratio: e.intersectionRatio } as { pg: number; ratio: number };
          }
        });
        const bestResult = best as { pg: number; ratio: number } | null;
        if (bestResult && bestResult.ratio > 0.15) {
          setCurrentPage(bestResult.pg);
          setPageInput(String(bestResult.pg));
        }
      },
      { root: container, threshold: [0, 0.15, 0.5, 1.0] }
    );

    const slots = container.querySelectorAll('[data-page]');
    slots.forEach(s => trackObserverRef.current!.observe(s));
    return () => trackObserverRef.current?.disconnect();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pdfDoc, numPages]);

  // ── goToPage: single source of truth for all navigation ───────────────
  const goToPage = useCallback((n: number) => {
    if (!scrollRef.current) return;
    const clamped = Math.max(1, Math.min(numPages, n));
    setCurrentPage(clamped);
    setPageInput(String(clamped));
    // Ensure the target page and its neighbour are pre-rendered
    setNearPages(prev => new Set([...prev, clamped - 1, clamped, clamped + 1]));

    isProgrammaticRef.current = true;
    const slot = scrollRef.current.querySelector(`[data-page="${clamped}"]`) as HTMLElement | null;
    if (slot) {
      slot.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    setTimeout(() => { isProgrammaticRef.current = false; }, 900);
  }, [numPages]);

  // ── Keyboard navigation ────────────────────────────────────────────────
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === 'PageDown') {
        e.preventDefault();
        goToPage(currentPage + 1);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp' || e.key === 'PageUp') {
        e.preventDefault();
        goToPage(currentPage - 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [currentPage, goToPage]);

  // ── Download ───────────────────────────────────────────────────────────
  const handleDownload = () => {
    if (!file) return;
    if (file instanceof File) triggerDownload(file, file.name);
    else if (file instanceof Blob) triggerDownload(file, filename ?? 'document.pdf');
    else { const a = document.createElement('a'); a.href = file; a.download = filename ?? 'document.pdf'; a.click(); }
  };

  if (!file) return null;

  const zoomPresets = [0.75, 1.0, 1.5];

  return (
    <div className="flex flex-col w-full bg-slate-50 rounded-xl border border-slate-200 overflow-hidden text-slate-800" style={{ minHeight: '580px', maxHeight: '85vh' }}>

      {/* ── Toolbar ─────────────────────────────────────────────── */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-white px-3 py-2 border-b border-slate-200 shrink-0 shadow-sm">

        {/* Left: page navigation */}
        <div className="flex items-center gap-1.5">
          <button
            aria-label="Previous page"
            disabled={currentPage <= 1 || docLoading}
            onClick={() => goToPage(currentPage - 1)}
            className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-indigo-50 hover:text-indigo-600 disabled:opacity-30 transition border border-transparent hover:border-indigo-100"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <div className="flex items-center gap-1 px-2.5 py-1 bg-slate-100 rounded-lg border border-slate-200 min-w-[72px]">
            <input
              type="text"
              inputMode="numeric"
              value={pageInput}
              onChange={e => setPageInput(e.target.value)}
              onBlur={() => { const n = parseInt(pageInput, 10); goToPage(isNaN(n) ? currentPage : n); }}
              onKeyDown={e => {
                if (e.key === 'Enter') {
                  const n = parseInt(pageInput, 10);
                  goToPage(isNaN(n) ? currentPage : n);
                  (e.target as HTMLInputElement).blur();
                }
              }}
              className="w-7 text-center text-xs font-bold bg-transparent outline-none text-slate-800"
              aria-label="Page number"
            />
            <span className="text-[10px] text-slate-400 font-medium select-none whitespace-nowrap">/ {numPages || '—'}</span>
          </div>

          <button
            aria-label="Next page"
            disabled={currentPage >= numPages || docLoading}
            onClick={() => goToPage(currentPage + 1)}
            className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-indigo-50 hover:text-indigo-600 disabled:opacity-30 transition border border-transparent hover:border-indigo-100"
          >
            <ChevronRight className="h-4 w-4" />
          </button>

          {numPages > 0 && (
            <span className="hidden sm:inline text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-600 border border-indigo-100 ml-0.5 select-none">
              {numPages} page{numPages !== 1 ? 's' : ''}
            </span>
          )}
        </div>

        {/* Right: zoom presets + zoom +/- + rotate + download */}
        <div className="flex items-center gap-1.5">
          {/* Zoom preset buttons */}
          <div className="hidden sm:flex items-center gap-0.5 bg-slate-100 border border-slate-200 rounded-lg p-0.5">
            {zoomPresets.map(z => (
              <button
                key={z}
                onClick={() => setUserZoom(z)}
                className={`px-1.5 py-0.5 rounded text-[10px] font-bold transition ${
                  Math.abs(userZoom - z) < 0.01
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-500 hover:bg-white hover:text-indigo-600'
                }`}
              >
                {Math.round(z * 100)}%
              </button>
            ))}
          </div>

          {/* Fine zoom */}
          <div className="flex items-center gap-0.5 bg-slate-100 border border-slate-200 rounded-lg p-0.5">
            <button
              aria-label="Zoom out"
              disabled={userZoom <= 0.5 || docLoading}
              onClick={() => setUserZoom(z => Math.max(0.5, parseFloat((z - 0.1).toFixed(2))))}
              className="p-1 rounded hover:bg-white hover:shadow-xs disabled:opacity-30 transition"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => setUserZoom(1.0)}
              title="Reset zoom"
              className="text-[10px] font-bold px-1 select-none min-w-[38px] text-center rounded hover:bg-white transition text-slate-600 hover:text-indigo-600"
            >
              {Math.round(userZoom * 100)}%
            </button>
            <button
              aria-label="Zoom in"
              disabled={userZoom >= 3.0 || docLoading}
              onClick={() => setUserZoom(z => Math.min(3.0, parseFloat((z + 0.1).toFixed(2))))}
              className="p-1 rounded hover:bg-white hover:shadow-xs disabled:opacity-30 transition"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            aria-label="Rotate"
            disabled={docLoading}
            onClick={() => setRotation(r => (r + 90) % 360)}
            className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-slate-100 border border-slate-200 transition"
          >
            <RotateCw className="h-3.5 w-3.5" />
          </button>

          <button
            aria-label="Download"
            disabled={docLoading}
            onClick={handleDownload}
            className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-slate-100 border border-slate-200 transition"
          >
            <Download className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* ── Scroll container: scroll-snap proximity ──────────────── */}
      <div
        ref={scrollRef}
        className="relative flex-1 min-h-0 overflow-y-auto overflow-x-hidden bg-slate-100"
        style={{
          scrollSnapType: 'y proximity',
          scrollBehavior: 'auto',
        }}
      >
        {docLoading && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-100/95 z-30 gap-2">
            <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
            <p className="text-xs font-semibold text-slate-500">Loading document…</p>
          </div>
        )}

        {error ? (
          <div className="flex flex-col items-center justify-center p-8 text-center gap-2 bg-white rounded-xl border border-red-100 max-w-sm mx-auto mt-8">
            <p className="text-sm font-bold text-red-600">Failed to load PDF</p>
            <p className="text-xs text-red-500">{error}</p>
          </div>
        ) : pdfDoc ? (
          Array.from({ length: numPages }, (_, i) => {
            const pg = i + 1;
            const isNear = nearPages.has(pg);
            return (
              <PageSlot key={pg} pageNum={pg} containerHeight={containerHeight}>
                <PageCanvas
                  doc={pdfDoc}
                  pageNum={pg}
                  effectiveScale={effectiveScale}
                  rotation={rotation}
                  pageRotations={pageRotations}
                  isNear={isNear}
                />
              </PageSlot>
            );
          })
        ) : null}
      </div>

      {/* ── Bottom strip: dots + Prev / Next ─────────────────────── */}
      {numPages > 1 && (
        <div className="flex items-center justify-center gap-3 px-4 py-2 bg-white border-t border-slate-200 shrink-0">
          <button
            aria-label="Previous page"
            disabled={currentPage <= 1}
            onClick={() => goToPage(currentPage - 1)}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 disabled:opacity-30 transition"
          >
            <ChevronLeft className="h-3.5 w-3.5" /> Prev
          </button>

          <div className="flex items-center gap-1 overflow-hidden max-w-[200px]">
            {Array.from({ length: Math.min(numPages, 15) }, (_, i) => {
              const pg = i + 1;
              const isActive = pg === currentPage;
              return (
                <button
                  key={pg}
                  onClick={() => goToPage(pg)}
                  title={`Page ${pg}`}
                  className={`rounded-full transition-all duration-200 shrink-0 ${
                    isActive ? 'w-5 h-2 bg-indigo-600' : 'w-2 h-2 bg-slate-300 hover:bg-indigo-400'
                  }`}
                />
              );
            })}
            {numPages > 15 && (
              <span className="text-[10px] text-slate-400 ml-0.5 select-none">+{numPages - 15}</span>
            )}
          </div>

          <button
            aria-label="Next page"
            disabled={currentPage >= numPages}
            onClick={() => goToPage(currentPage + 1)}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 disabled:opacity-30 transition"
          >
            Next <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
