'use client';

import { useEffect, useRef, useState } from 'react';
import {
  ZoomIn,
  ZoomOut,
  RotateCw,
  Download,
  Loader2,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { triggerDownload } from '@/lib/tool-utils';

interface PdfViewerProps {
  file: File | Blob | string | null;
  filename?: string;
  password?: string;
  onLoaded?: () => void;
  pageRotations?: Record<number, number>;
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

export default function PdfViewer({ file, filename, password, onLoaded, pageRotations }: PdfViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [pdfDoc, setPdfDoc] = useState<any>(null);
  const pdfDocRef = useRef<any>(null);
  const [numPages, setNumPages] = useState<number>(0);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [scale, setScale] = useState<number>(1.0);
  const [rotation, setRotation] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  // Keep latest onLoaded in a ref so it never causes re-runs
  const onLoadedRef = useRef(onLoaded);
  useEffect(() => { onLoadedRef.current = onLoaded; }, [onLoaded]);

  // Load PDF document
  useEffect(() => {
    if (!file) {
      const timer = setTimeout(() => {
        setPdfDoc(null);
        setNumPages(0);
        setCurrentPage(1);
      }, 0);
      return () => clearTimeout(timer);
    }

    let isMounted = true;
    const timer = setTimeout(() => {
      setLoading(true);
      setError(null);
    }, 0);

    async function loadDocument() {
      if (pdfDocRef.current && pdfDocRef.current._file === file) {
        setLoading(false);
        return;
      }

      try {
        const pdfjs = await loadPdfJs();
        if (!pdfjs) return;

        let docData: any;
        if (file instanceof File || file instanceof Blob) {
          const buffer = await file.arrayBuffer();
          docData = { data: new Uint8Array(buffer) };
          // Only pass password if provided and non-empty
          if (password) docData.password = password;
        } else {
          docData = { url: file };
          if (password) docData.password = password;
        }

        const loadingTask = pdfjs.getDocument(docData);
        const doc = await loadingTask.promise;

        if (isMounted) {
          doc._file = file;
          pdfDocRef.current = doc;
          setPdfDoc(doc);
          setNumPages(doc.numPages);
          setCurrentPage(1);
          setLoading(false);
          onLoadedRef.current?.();
        }
      } catch (err: any) {
        // Suppress PasswordException logging - it's expected for encrypted PDFs
        if (err.name !== 'PasswordException') {
          console.error('Error loading PDF:', err);
        }
        if (isMounted) {
          setError(err.message || 'Failed to load PDF document.');
          setLoading(false);
        }
      }
    }

    loadDocument();

    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  // Only re-run when the actual file or password changes — NOT when pdfDoc or onLoaded change
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file, password]);

  // Render all pages in the container when document, scale or rotation changes
  useEffect(() => {
    if (!pdfDoc || !containerRef.current) return;

    let isMounted = true;
    const container = containerRef.current;

    async function renderPages() {
      try {
        container.innerHTML = ''; // Clear previous pages

        for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum += 1) {
          if (!isMounted) break;

          const page = await pdfDoc.getPage(pageNum);
          const pageSpecificRotation = pageRotations?.[pageNum - 1] || 0;
          const viewport = page.getViewport({
            scale,
            rotation: (page.rotate || 0) + pageSpecificRotation + rotation,
          });

          const canvas = document.createElement('canvas');
          canvas.className = 'shadow-md border border-slate-200 bg-white rounded-lg transition-transform mx-auto block mb-4 max-w-full';
          const context = canvas.getContext('2d');

          if (context) {
            const pixelRatio = window.devicePixelRatio || 1;
            canvas.width = viewport.width * pixelRatio;
            canvas.height = viewport.height * pixelRatio;
            canvas.style.width = `${viewport.width}px`;
            canvas.style.height = `${viewport.height}px`;
            context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

            const renderContext = {
              canvasContext: context,
              viewport,
            };

            await page.render(renderContext).promise;

            const pageWrapper = document.createElement('div');
            pageWrapper.setAttribute('data-page-number', pageNum.toString());
            pageWrapper.appendChild(canvas);
            container.appendChild(pageWrapper);
          }
        }
      } catch (err) {
        console.error('Error rendering PDF pages:', err);
      }
    }

    renderPages();

    return () => {
      isMounted = false;
    };
  }, [pdfDoc, scale, rotation, pageRotations]);

  // Handle scroll to track current page
  const handleScroll = () => {
    if (!containerRef.current || !pdfDoc) return;
    const children = containerRef.current.children;
    let visiblePage = 1;
    const containerHeight = containerRef.current.clientHeight;

    for (let i = 0; i < children.length; i += 1) {
      const child = children[i] as HTMLElement;
      const rect = child.getBoundingClientRect();
      const parentRect = containerRef.current.getBoundingClientRect();

      // Find page that occupies the center/top of the scroll viewport
      const offsetTop = rect.top - parentRect.top;
      if (offsetTop < containerHeight / 2) {
        const pageNumAttr = child.getAttribute('data-page-number');
        if (pageNumAttr) {
          visiblePage = Number(pageNumAttr);
        }
      }
    }
    setCurrentPage(visiblePage);
  };

  const scrollToPage = (pageNum: number) => {
    if (!containerRef.current) return;
    const pageEl = containerRef.current.querySelector(`[data-page-number="${pageNum}"]`);
    if (pageEl) {
      pageEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setCurrentPage(pageNum);
    }
  };

  const handleDownload = () => {
    if (!file) return;
    if (file instanceof File) {
      triggerDownload(file, file.name);
    } else if (file instanceof Blob) {
      triggerDownload(file, filename || 'document.pdf');
    } else {
      // Create element links
      const link = document.createElement('a');
      link.href = file;
      link.download = filename || 'document.pdf';
      link.click();
    }
  };

  if (!file) return null;

  return (
    <div className="flex flex-col h-full w-full bg-slate-100 rounded-xl border border-slate-200 overflow-hidden text-slate-800">
      {/* PDF Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-white px-4 py-2 border-b border-slate-200">
        {/* Page navigation */}
        <div className="flex items-center gap-1.5">
          <button
            aria-label="Previous page"
            disabled={currentPage <= 1 || loading}
            onClick={() => scrollToPage(currentPage - 1)}
            className="p-1 rounded-lg hover:bg-slate-100 disabled:opacity-30 transition"
          >
            <ChevronUp className="h-4 w-4" />
          </button>
          <span className="text-xs font-semibold select-none">
            Page {currentPage} of {numPages || '?'}
          </span>
          <button
            aria-label="Next page"
            disabled={currentPage >= numPages || loading}
            onClick={() => scrollToPage(currentPage + 1)}
            className="p-1 rounded-lg hover:bg-slate-100 disabled:opacity-30 transition"
          >
            <ChevronDown className="h-4 w-4" />
          </button>
        </div>

        {/* Zoom & Rotation controls */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-lg p-0.5">
            <button
              aria-label="Zoom out"
              disabled={scale <= 0.5 || loading}
              onClick={() => setScale((s) => Math.max(0.5, s - 0.1))}
              className="p-1 rounded hover:bg-white hover:shadow-xs disabled:opacity-30 transition"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <span className="text-[11px] font-bold px-1 select-none min-w-[36px] text-center">
              {Math.round(scale * 100)}%
            </span>
            <button
              aria-label="Zoom in"
              disabled={scale >= 3.0 || loading}
              onClick={() => setScale((s) => Math.min(3.0, s + 0.1))}
              className="p-1 rounded hover:bg-white hover:shadow-xs disabled:opacity-30 transition"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            aria-label="Rotate clockwise"
            disabled={loading}
            onClick={() => setRotation((r) => (r + 90) % 360)}
            className="p-1.5 rounded-lg hover:bg-slate-100 border border-slate-200 transition"
          >
            <RotateCw className="h-4 w-4" />
          </button>

          <button
            aria-label="Download document"
            disabled={loading}
            onClick={handleDownload}
            className="p-1.5 rounded-lg hover:bg-slate-100 border border-slate-200 transition"
          >
            <Download className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Main Canvas Scroll Area */}
      <div className="relative flex-grow overflow-auto p-4 bg-slate-100" style={{ minHeight: '260px' }}>
        {loading && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-50/80 z-20 gap-2">
            <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
            <p className="text-xs font-semibold text-slate-500">Loading pages...</p>
          </div>
        )}

        {error ? (
          <div className="flex flex-col items-center justify-center h-full p-6 text-center text-red-600 gap-2 bg-white rounded-lg border border-red-100">
            <p className="text-sm font-bold">Failed to load PDF</p>
            <p className="text-xs text-red-500">{error}</p>
          </div>
        ) : (
          <div
            ref={containerRef}
            onScroll={handleScroll}
            className="h-full w-full overflow-auto outline-none"
            style={{ scrollbarWidth: 'thin' }}
          />
        )}
      </div>
    </div>
  );
}
