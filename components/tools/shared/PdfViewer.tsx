'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, Loader2, Maximize2, Minimize2, RotateCw, Search, X, ZoomIn, ZoomOut } from 'lucide-react';
import { loadPdfJs } from '@/lib/pdf/loader';
import { triggerDownload } from '@/lib/tool-utils';

interface PdfViewerProps {
  file: File | Blob | string | null;
  filename?: string;
  password?: string;
  onLoaded?: () => void;
  onError?: (error: Error) => void;
  pageRotations?: Record<number, number>;
  /** Fill the space that is given instead of a fixed height. */
  className?: string;
}

type PageSize = { width: number; height: number; rotate: number };
const BUTTON = 'inline-flex h-10 min-w-10 items-center justify-center rounded-lg px-2 text-slate-600 transition hover:bg-slate-100 disabled:opacity-35 dark:text-slate-300 dark:hover:bg-slate-800';

/** One page. It is drawn only when it is close to the screen, so a 500 page file opens as fast as a short one. */
function Page({ doc, number, size, scale, turn, query }: { doc: any; number: number; size: PageSize; scale: number; turn: number; query: string }) {
  const box = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(number <= 2);
  const [ready, setReady] = useState(0);

  useEffect(() => {
    if (!box.current || typeof IntersectionObserver === 'undefined') return;
    const watcher = new IntersectionObserver(([entry]) => setNear(entry.isIntersecting), { rootMargin: '900px 0px' });
    watcher.observe(box.current);
    return () => watcher.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current, text = textRef.current;
    if (!near || !canvas || !text) return;
    let stopped = false;
    let task: any, layer: any;
    void (async () => {
      try {
        const page = await doc.getPage(number);
        const viewport = page.getViewport({ scale, rotation: (size.rotate + turn) % 360 });
        const sharp = Math.min(window.devicePixelRatio || 1, 2.5, Math.sqrt(12_000_000 / (viewport.width * viewport.height)));
        // Draw next to the old picture and swap, so zooming never flashes white.
        const next = document.createElement('canvas');
        next.width = Math.floor(viewport.width * sharp);
        next.height = Math.floor(viewport.height * sharp);
        const context = next.getContext('2d');
        if (stopped || !context) return;
        task = page.render({ canvas: null, canvasContext: context, viewport, transform: [sharp, 0, 0, sharp, 0, 0] });
        await task.promise;
        if (stopped) return;
        canvas.width = next.width;
        canvas.height = next.height;
        canvas.getContext('2d')?.drawImage(next, 0, 0);
        next.width = next.height = 0;
        const { TextLayer } = await loadPdfJs();
        text.replaceChildren();
        text.style.setProperty('--total-scale-factor', String(scale));
        text.style.setProperty('--scale-factor', String(scale));
        layer = new TextLayer({ textContentSource: page.streamTextContent(), container: text, viewport });
        await layer.render();
        if (!stopped) setReady((n) => n + 1);
      } catch (error) {
        if ((error as Error)?.name !== 'RenderingCancelledException' && !stopped) console.error('PDF page', number, error);
      }
    })();
    return () => { stopped = true; task?.cancel?.(); layer?.cancel?.(); };
  }, [near, doc, number, scale, turn, size.rotate]);

  useEffect(() => {
    const needle = query.trim().toLowerCase();
    textRef.current?.querySelectorAll('span').forEach((span) => {
      span.classList.toggle('pdf-hit', needle.length > 1 && (span.textContent ?? '').toLowerCase().includes(needle));
    });
  }, [query, ready]);

  const flipped = (size.rotate + turn) % 180 !== 0;
  const width = (flipped ? size.height : size.width) * scale, height = (flipped ? size.width : size.height) * scale;
  return (
    <div ref={box} data-page={number} className="relative mx-auto mb-3 bg-white shadow-md dark:bg-slate-900" style={{ width, height }}>
      <canvas ref={canvasRef} className="block h-full w-full" role="img" aria-label={`Page ${number}`} />
      <div ref={textRef} className="pdf-text-layer" />
    </div>
  );
}

export default function PdfViewer({ file, filename, password, onLoaded, onError, pageRotations, className = 'h-[min(80vh,900px)] min-h-[420px]' }: PdfViewerProps) {
  const frame = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const [doc, setDoc] = useState<any>(null);
  const [sizes, setSizes] = useState<PageSize[]>([]);
  const [current, setCurrent] = useState(1);
  const [typed, setTyped] = useState<string | null>(null);
  const [room, setRoom] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [turn, setTurn] = useState(0);
  const [error, setError] = useState('');
  const [full, setFull] = useState(false);
  const [finding, setFinding] = useState(false);
  const [query, setQuery] = useState('');
  const [hits, setHits] = useState<number[] | null>(null);
  const callbacks = useRef({ onLoaded, onError });
  useEffect(() => { callbacks.current = { onLoaded, onError }; });

  const [opened, setOpened] = useState({ file, password });
  if (opened.file !== file || opened.password !== password) {
    setOpened({ file, password });
    setDoc(null); setSizes([]); setError(''); setCurrent(1); setHits(null);
  }

  useEffect(() => {
    if (!file) return;
    let stopped = false;
    let task: any;
    void (async () => {
      try {
        const pdfjs = await loadPdfJs();
        const source = typeof file === 'string' ? { url: file } : { data: new Uint8Array(await file.arrayBuffer()) };
        if (stopped) return;
        task = pdfjs.getDocument({ isEvalSupported: false, ...source, password: password || undefined });
        const pdf = await task.promise;
        const first = await pdf.getPage(1);
        const measure = (page: any): PageSize => { const { width, height } = page.getViewport({ scale: 1, rotation: 0 }); return { width, height, rotate: page.rotate ?? 0 }; };
        if (stopped) return;
        const same = Array<PageSize>(pdf.numPages).fill(measure(first));
        setSizes(same);
        setDoc(pdf);
        callbacks.current.onLoaded?.();
        // Pages may differ in size. Correct them quietly after the first page is on screen.
        const real = [...same];
        for (let n = 2; n <= Math.min(pdf.numPages, 1500) && !stopped; n++) real[n - 1] = measure(await pdf.getPage(n));
        if (!stopped && real.some((s, i) => s !== same[i] && (s.width !== same[i].width || s.height !== same[i].height || s.rotate !== same[i].rotate))) setSizes(real);
      } catch (e) {
        if (stopped) return;
        const problem = e as Error;
        setError(problem.name === 'PasswordException' ? 'This PDF is locked with a password.' : 'This PDF could not be opened. The file may be damaged.');
        callbacks.current.onError?.(problem);
      }
    })();
    return () => { stopped = true; void task?.destroy?.().catch(() => {}); };
  }, [file, password]);

  useEffect(() => {
    const el = scroller.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const watcher = new ResizeObserver(([entry]) => setRoom(entry.contentRect.width));
    watcher.observe(el);
    return () => watcher.disconnect();
  }, []);

  useEffect(() => {
    if (!full) return;
    const close = (e: KeyboardEvent) => { if (e.key === 'Escape') setFull(false); };
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', close);
    return () => { document.body.style.overflow = overflow; window.removeEventListener('keydown', close); };
  }, [full]);

  const first = sizes[0];
  const flipped = first ? (first.rotate + turn + (pageRotations?.[0] ?? 0)) % 180 !== 0 : false;
  const fit = first && room ? Math.min(room - 16, 1100) / (flipped ? first.height : first.width) : 1;
  const scale = Math.max(0.1, fit * zoom);

  const goTo = useCallback((n: number) => {
    const page = Math.max(1, Math.min(sizes.length, n)), el = scroller.current;
    const target = el?.querySelector<HTMLElement>(`[data-page="${page}"]`);
    if (el && target) el.scrollTo?.({ top: target.offsetTop - 8 });
    setCurrent(page);
  }, [sizes.length]);

  const onScroll = () => {
    const el = scroller.current;
    if (!el) return;
    const line = el.scrollTop + el.clientHeight * 0.35;
    let page = 1;
    for (const node of el.querySelectorAll<HTMLElement>('[data-page]')) {
      if (node.offsetTop > line) break;
      page = Number(node.dataset.page);
    }
    setCurrent(page);
  };

  const search = async (next = 1) => {
    const needle = query.trim().toLowerCase();
    if (!doc || needle.length < 2) return;
    let found = hits;
    if (!found) {
      found = [];
      for (let n = 1; n <= sizes.length; n++) {
        const content = await (await doc.getPage(n)).getTextContent();
        if (content.items.map((i: any) => (i.str ?? '') + (i.hasEOL ? ' ' : '')).join('').toLowerCase().includes(needle)) found.push(n);
      }
      setHits(found);
      if (found.length) goTo(found.find((n) => n >= current) ?? found[0]);
      return;
    }
    if (!found.length) return;
    goTo(next > 0 ? (found.find((n) => n > current) ?? found[0]) : (found.findLast((n) => n < current) ?? found[found.length - 1]));
  };

  if (!file) return null;
  const download = () => {
    if (typeof file === 'string') { const a = document.createElement('a'); a.href = file; a.download = filename ?? 'document.pdf'; a.click(); }
    else triggerDownload(file, filename ?? (file instanceof File ? file.name : 'document.pdf'));
  };

  return (
    <div
      ref={frame}
      className={full
        ? 'fixed inset-0 z-[100] flex flex-col bg-slate-100 dark:bg-slate-950'
        : `flex w-full flex-col overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-950 ${className}`}
    >
      <div className="flex shrink-0 flex-wrap items-center gap-x-1 border-b border-slate-200 bg-white px-2 py-1 dark:border-slate-800 dark:bg-slate-900" role="toolbar" aria-label="PDF controls">
        <button type="button" className={BUTTON} aria-label="Previous page" disabled={!doc || current <= 1} onClick={() => goTo(current - 1)}><ChevronLeft className="h-5 w-5" /></button>
        <input
          type="text" inputMode="numeric" aria-label="Page number"
          value={typed ?? String(current)}
          onChange={(e) => setTyped(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
          onBlur={() => { const n = parseInt(typed ?? '', 10); if (n) goTo(n); setTyped(null); }}
          className="h-9 w-11 rounded-lg border border-slate-200 bg-transparent text-center text-sm font-semibold text-slate-800 dark:border-slate-700 dark:text-slate-100"
        />
        <span className="px-1 text-sm text-slate-500 dark:text-slate-400">of {sizes.length || '–'}</span>
        <button type="button" className={BUTTON} aria-label="Next page" disabled={!doc || current >= sizes.length} onClick={() => goTo(current + 1)}><ChevronRight className="h-5 w-5" /></button>
        <span className="flex-1" />
        <button type="button" className={BUTTON} aria-label="Zoom out" disabled={!doc || zoom <= 0.4} onClick={() => setZoom((z) => Math.max(0.4, z / 1.2))}><ZoomOut className="h-5 w-5" /></button>
        <button type="button" className={`${BUTTON} hidden text-sm font-semibold sm:inline-flex`} title="Fit to width" disabled={!doc} onClick={() => setZoom(1)}>{Math.round(zoom * 100)}%</button>
        <button type="button" className={BUTTON} aria-label="Zoom in" disabled={!doc || zoom >= 4} onClick={() => setZoom((z) => Math.min(4, z * 1.2))}><ZoomIn className="h-5 w-5" /></button>
        <button type="button" className={BUTTON} aria-label="Find in this PDF" aria-expanded={finding} disabled={!doc} onClick={() => { setFinding((v) => !v); setQuery(''); setHits(null); }}><Search className="h-5 w-5" /></button>
        <button type="button" className={BUTTON} aria-label="Turn the pages" disabled={!doc} onClick={() => setTurn((t) => (t + 90) % 360)}><RotateCw className="h-5 w-5" /></button>
        <button type="button" className={`${BUTTON} hidden sm:inline-flex`} aria-label="Download" disabled={!doc} onClick={download}><Download className="h-5 w-5" /></button>
        <button type="button" className={BUTTON} aria-label={full ? 'Close full screen' : 'Full screen'} disabled={!doc} onClick={() => setFull((v) => !v)}>{full ? <Minimize2 className="h-5 w-5" /> : <Maximize2 className="h-5 w-5" />}</button>
      </div>
      {finding && (
        <form className="flex shrink-0 items-center gap-1 border-b border-slate-200 bg-white px-2 py-1 dark:border-slate-800 dark:bg-slate-900" onSubmit={(e) => { e.preventDefault(); void search(); }}>
          <input autoFocus aria-label="Find a word" placeholder="Find a word" value={query} onChange={(e) => { setQuery(e.target.value); setHits(null); }} className="h-10 min-w-0 flex-1 rounded-lg border border-slate-200 bg-transparent px-3 text-sm text-slate-800 dark:border-slate-700 dark:text-slate-100" />
          <span className="px-1 text-sm text-slate-500 dark:text-slate-400" role="status">{hits && (hits.length ? `On ${hits.length} page${hits.length === 1 ? '' : 's'}` : 'Not found')}</span>
          {!!hits?.length && <button type="button" className={BUTTON} aria-label="Previous result" onClick={() => void search(-1)}><ChevronLeft className="h-5 w-5" /></button>}
          <button type="submit" className={`${BUTTON} text-sm font-semibold`}>{hits?.length ? 'Next' : 'Find'}</button>
          <button type="button" className={BUTTON} aria-label="Close find" onClick={() => { setFinding(false); setQuery(''); setHits(null); }}><X className="h-5 w-5" /></button>
        </form>
      )}
      <div ref={scroller} onScroll={onScroll} tabIndex={0} role="region" aria-label="PDF pages" className="relative min-h-0 flex-1 overflow-auto p-2">
        {error ? <p className="mx-auto mt-8 max-w-sm rounded-xl bg-white p-4 text-center text-sm text-rose-700 dark:bg-slate-900 dark:text-rose-300">{error}</p>
          : !doc ? <div className="flex h-full items-center justify-center gap-2 text-sm text-slate-500 dark:text-slate-400"><Loader2 className="h-5 w-5 animate-spin" /> Opening…</div>
            : sizes.map((size, i) => <Page key={i} doc={doc} number={i + 1} size={size} scale={scale} turn={turn + (pageRotations?.[i] ?? 0)} query={query} />)}
      </div>
    </div>
  );
}
