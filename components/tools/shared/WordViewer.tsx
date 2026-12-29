'use client';

import { useEffect, useRef, useState } from 'react';
import { Loader2, Maximize2, Minimize2, ZoomIn, ZoomOut } from 'lucide-react';
import type { WordPages } from '@/lib/document/word-pages';

const BUTTON = 'inline-flex h-10 min-w-10 items-center justify-center rounded-lg px-2 text-slate-600 transition hover:bg-slate-100 disabled:opacity-35 dark:text-slate-300 dark:hover:bg-slate-800';

/** Shows a .docx file as pages, the way Word does. */
export default function WordViewer({ file, onOpened, onError, className = 'h-[min(80vh,900px)] min-h-[420px]' }: {
  file: Blob;
  onOpened?: (pages: WordPages) => void;
  onError?: (message: string) => void;
  className?: string;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const paper = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<{ file: Blob; count: number; width: number; error: string }>({ file, count: 0, width: 0, error: '' });
  const [room, setRoom] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [full, setFull] = useState(false);
  const callbacks = useRef({ onOpened, onError });
  useEffect(() => { callbacks.current = { onOpened, onError }; });
  if (state.file !== file) setState({ file, count: 0, width: 0, error: '' });

  useEffect(() => {
    const target = paper.current;
    if (!target) return;
    let stopped = false;
    // Measure the pages at their real size, away from the zoom of the viewer.
    const stage = document.createElement('div');
    stage.setAttribute('aria-hidden', 'true');
    stage.style.cssText = 'position:fixed;left:-20000px;top:0;width:2400px;';
    document.body.append(stage);
    void (async () => {
      try {
        const { openWord } = await import('@/lib/document/word-pages');
        const result = await openWord(file, stage);
        if (stopped) return;
        const width = Math.max(...result.pages.map((p) => p.offsetWidth));
        target.replaceChildren(result.host);
        setState({ file, count: result.pages.length, width, error: '' });
        callbacks.current.onOpened?.(result);
      } catch (e) {
        if (stopped) return;
        const error = e instanceof Error ? e.message : 'This Word file could not be opened.';
        setState({ file, count: 0, width: 0, error });
        callbacks.current.onError?.(error);
      } finally { stage.remove(); }
    })();
    return () => { stopped = true; target.replaceChildren(); stage.remove(); };
  }, [file]);

  useEffect(() => {
    if (!scroller.current || typeof ResizeObserver === 'undefined') return;
    const watcher = new ResizeObserver(([entry]) => setRoom(entry.contentRect.width));
    watcher.observe(scroller.current);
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

  const scale = (state.width && room ? Math.min(1.25, (room - 4) / state.width) : 1) * zoom;
  return (
    <div className={full
      ? 'fixed inset-0 z-[100] flex flex-col bg-slate-100 dark:bg-slate-950'
      : `flex w-full flex-col overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-950 ${className}`}
    >
      <div className="flex shrink-0 items-center gap-1 border-b border-slate-200 bg-white px-2 py-1 dark:border-slate-800 dark:bg-slate-900" role="toolbar" aria-label="Document controls">
        <span className="px-2 text-sm text-slate-600 dark:text-slate-300">{state.count ? `${state.count} page${state.count === 1 ? '' : 's'}` : ''}</span>
        <span className="flex-1" />
        <button type="button" className={BUTTON} aria-label="Zoom out" disabled={!state.count || zoom <= 0.4} onClick={() => setZoom((z) => Math.max(0.4, z / 1.2))}><ZoomOut className="h-5 w-5" /></button>
        <button type="button" className={`${BUTTON} text-sm font-semibold`} title="Fit to width" disabled={!state.count} onClick={() => setZoom(1)}>{Math.round(zoom * 100)}%</button>
        <button type="button" className={BUTTON} aria-label="Zoom in" disabled={!state.count || zoom >= 4} onClick={() => setZoom((z) => Math.min(4, z * 1.2))}><ZoomIn className="h-5 w-5" /></button>
        <button type="button" className={BUTTON} aria-label={full ? 'Close full screen' : 'Full screen'} disabled={!state.count} onClick={() => setFull((v) => !v)}>{full ? <Minimize2 className="h-5 w-5" /> : <Maximize2 className="h-5 w-5" />}</button>
      </div>
      <div ref={scroller} tabIndex={0} role="region" aria-label="Document pages" className="relative min-h-0 flex-1 overflow-auto p-2">
        {state.error ? <p className="mx-auto mt-8 max-w-sm rounded-xl bg-white p-4 text-center text-sm text-rose-700 dark:bg-slate-900 dark:text-rose-300">{state.error}</p>
          : !state.count && <div className="flex h-full items-center justify-center gap-2 text-sm text-slate-500 dark:text-slate-400"><Loader2 className="h-5 w-5 animate-spin" /> Opening…</div>}
        <div ref={paper} style={{ zoom: scale }} hidden={!state.count} />
      </div>
    </div>
  );
}
