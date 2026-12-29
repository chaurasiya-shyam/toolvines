'use client';

import { useRevealResult } from '@/lib/hooks/useRevealResult';
import { CheckCircle2, ChevronDown, Download, FileImage, RefreshCcw, Settings2, Sparkles, Zap, SplitSquareHorizontal } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Tool } from '@/lib/catalog';
import { DropZone } from '@/components/tools/shared/DropZone';
import { PreviewPanel } from '@/components/tools/shared/PreviewPanel';
import { StatRow } from '@/components/tools/shared/StatRow';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';
import { inspectImage, prepareImage, fitWithinOutputLimit, IMAGE_PREPARATION_LIMITS } from '@/lib/image-processing/browser';
import { formatBytes, triggerDownload } from '@/lib/tool-utils';
import type { ToolAssistantSuggestion, ToolResultSummary } from '@/lib/tool-types';
import { errorStatus, type UiStatus } from '@/lib/ui-status';
import { clampInteger, sanitizeDownloadFilename } from '@/lib/validation';

type Props = {
  tool: Tool;
  workflowConfig?: ToolAssistantSuggestion | null;
  onResultChange?: (result: ToolResultSummary | null) => void;
};

type OutputFormat = 'jpeg' | 'png' | 'webp';
type DpiMode = 'original' | 'web' | 'print';

type BatchItem = {
  id: string;
  file: File;
  src: string;
  width: number;
  height: number;
  outputBlob: Blob | null;
  outputDataUrl: string;
  outputSize: number;
  outputWidth: number;
  outputHeight: number;
  status: 'pending' | 'processing' | 'done' | 'error';
  message?: string;
  note?: string;
  settingsKey?: string;
};

const SIZE_PRESETS = [
  { label: '50 KB', value: '50' },
  { label: '100 KB', value: '100', recommended: true },
  { label: '200 KB', value: '200' },
  { label: '500 KB', value: '500' },
] as const;

const QUALITY_PRESETS: { label: string; desc: string; quality: number; targetKb: string | null }[] = [
  { label: 'Website', desc: 'Best for websites & social (≤150 KB)', quality: 72, targetKb: '150' },
  { label: 'Email', desc: 'Fast attachments (≤80 KB)', quality: 60, targetKb: '80' },
  { label: 'Smallest', desc: 'Smallest possible size', quality: 30, targetKb: '50' },
  { label: 'High quality', desc: 'High quality, minimal compression', quality: 92, targetKb: null },
];

const DPI_OPTIONS: { label: string; desc: string; value: DpiMode; maxPx: number | null }[] = [
  { label: 'Original', desc: 'Keep full resolution', value: 'original', maxPx: null },
  { label: 'Web resolution', desc: 'Up to 1920px — useful for websites & social', value: 'web', maxPx: 1920 },
  { label: 'Large resolution', desc: 'Up to 3840px — retains more pixels; no print DPI guarantee', value: 'print', maxPx: 3840 },
];

function toHuman(bytes: number) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '—';
  return formatBytes(bytes);
}

function savingPct(before: number, after: number) {
  if (!before || !after || after >= before) return null;
  return ((before - after) / before) * 100;
}

async function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('Preview failed.'));
    reader.readAsDataURL(blob);
  });
}

function getValidImageFormat(fmt: unknown, fallback: OutputFormat): OutputFormat {
  return fmt === 'jpeg' || fmt === 'png' || fmt === 'webp' ? fmt : fallback;
}

export default function ImageCompressor({ tool, workflowConfig, onResultChange }: Props) {
  const [loading, setLoading] = useState(false);
  const job = useRef<AbortController | null>(null);
  const [rawItems, setItems] = useState<BatchItem[]>([]);
  const [activeId, setActiveId] = useState('');

  const [format, setFormat] = useState<OutputFormat>(() => getValidImageFormat(workflowConfig?.format, 'jpeg'));
  const [quality, setQuality] = useState(clampInteger(workflowConfig?.quality ?? 72, 5, 100, 72));
  const [useTargetSize, setUseTargetSize] = useState(true);
  const [targetKb, setTargetKb] = useState('100');
  const [dpiMode, setDpiMode] = useState<DpiMode>('original');
  const [showDpi, setShowDpi] = useState(false);
  const [maxWInput, setMaxWInput] = useState('');
  const [maxHInput, setMaxHInput] = useState('');
  const [showDimensions, setShowDimensions] = useState(false);
  const [rawStatus, setRawStatus] = useState<UiStatus>(null);
  const [statusKey, setStatusKey] = useState<string | null>(null);
  const [splitPos, setSplitPos] = useState(50);
  const [containerWidth, setContainerWidth] = useState(500);
  const splitContainerRef = useRef<HTMLDivElement>(null);
  const isDragging = useRef(false);

  useEffect(() => {
    if (!workflowConfig) return;
    const { maxKb, quality: q, format: fmt, width, height } = workflowConfig;
    const timer = setTimeout(() => {
      if (maxKb) {
        setTargetKb(String(maxKb));
        setUseTargetSize(true);
      }
      if (q) setQuality(clampInteger(q, 5, 100, 72));
      if (fmt && ['jpeg', 'png', 'webp'].includes(fmt)) setFormat(fmt as OutputFormat);
      if (width || height) {
        setShowDimensions(true);
        if (width) setMaxWInput(String(width));
        if (height) setMaxHInput(String(height));
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [workflowConfig]);

  const settingsKey = JSON.stringify([format, workflowConfig?.format, quality, workflowConfig?.quality, useTargetSize, targetKb, dpiMode, maxWInput, maxHInput]);
  const status = statusKey === null || statusKey === settingsKey ? rawStatus : null;
  function setStatus(next: UiStatus, key: string | null = settingsKey) { setRawStatus(next); setStatusKey(key); }
  const items = useMemo(() => rawItems.map(item => item.settingsKey !== undefined && item.settingsKey !== settingsKey
    ? { ...item, outputBlob: null, outputDataUrl: '', outputSize: 0, status: 'pending' as const, note: undefined, message: undefined }
    : item), [rawItems, settingsKey]);
  useEffect(() => () => job.current?.abort(), []);
  const activeItem = useMemo(() => items.find((i) => i.id === activeId) ?? null, [activeId, items]);
  const doneItems = useMemo(() => items.filter((i) => i.status === 'done' && i.outputBlob), [items]);
  const doneCount = doneItems.length;
  const resultRef = useRevealResult(activeItem?.outputBlob);
  const totalBefore = useMemo(() => items.reduce((s, i) => s + i.file.size, 0), [items]);
  const totalAfter = useMemo(() => doneItems.reduce((s, i) => s + i.outputSize, 0), [doneItems]);
  const totalSaving = savingPct(totalBefore, totalAfter);

  async function onFiles(files: File[], append = false) {
    if (!files.length) return;
    const kept = append ? rawItems : [];
    if (append && (kept.length + files.length > 20 || [...kept.map((item) => item.file), ...files].reduce((sum, file) => sum + file.size, 0) > 80 * 1024 * 1024)) {
      setStatus(errorStatus('Choose up to 20 images and 80 MB total.'), null);
      return;
    }
    job.current?.abort();
    const controller = new AbortController(); job.current = controller; setLoading(true);
    try {
      setStatus(null);
      if (files.length > 20 || files.reduce((sum, file) => sum + file.size, 0) > 80 * 1024 * 1024) throw new Error('Choose up to 20 images and 80 MB total.');
      const loaded: BatchItem[] = [];
      for (const [i, file] of files.entries()) {
          const img = await inspectImage(file);
          const src = await blobToDataUrl(file);
          if (controller.signal.aborted) return;
          loaded.push({
            id: `${Date.now()}-${i}-${file.name}`,
            file, src, width: img.width, height: img.height,
            outputBlob: null, outputDataUrl: '', outputSize: 0,
            outputWidth: img.width, outputHeight: img.height,
            status: 'pending' as const,
          });
      }
      if (append && kept.length) {
        // "Add more" keeps the images already queued, with their results.
        setItems([...kept, ...loaded]);
        setActiveId(loaded[0]?.id ?? activeId);
        return;
      }
      setItems(loaded);
      setActiveId(loaded[0]?.id ?? '');
      setFormat(getValidImageFormat(workflowConfig?.format, (loaded[0]?.file.type === 'image/png' ? 'png' : 'jpeg')));
      onResultChange?.(null);
    } catch (e) {
      if (controller.signal.aborted) return;
      if (append && kept.length) { setStatus(errorStatus(e instanceof Error ? e.message : 'Could not read files.'), null); return; }
      setStatus(errorStatus(e instanceof Error ? e.message : 'Could not read files.'), null); setItems([]); setActiveId(''); onResultChange?.(null);
    } finally { if (job.current === controller) { job.current = null; setLoading(false); } }
  }

  async function compressOne(item: BatchItem, signal: AbortSignal) {
    const dpiOpt = DPI_OPTIONS.find((d) => d.value === dpiMode)!;
    let outW = item.width, outH = item.height;
    const parseCap = (value: string) => {
      if (!value.trim()) return undefined;
      const parsed = Number(value);
      if (!/^\d+$/.test(value.trim()) || !Number.isSafeInteger(parsed) || parsed < 1 || parsed > IMAGE_PREPARATION_LIMITS.maxDimension) throw new Error('Invalid maximum dimension.');
      return parsed;
    };
    const mW = parseCap(maxWInput), mH = parseCap(maxHInput);
    const ratio = Math.min(1, (dpiOpt.maxPx ?? Infinity) / Math.max(outW, outH), (mW ?? Infinity) / outW, (mH ?? Infinity) / outH);
    outW = Math.max(1, Math.round(outW * ratio)); outH = Math.max(1, Math.round(outH * ratio));
    // Very large photos are reduced to the shared output limit; the result note shows the final size.
    const fitted = fitWithinOutputLimit(outW, outH);
    outW = fitted.width; outH = fitted.height;
    const parsedKb = Number(targetKb.trim());
    if (useTargetSize && (!targetKb.trim() || !Number.isFinite(parsedKb) || parsedKb <= 0 || parsedKb * 1000 > IMAGE_PREPARATION_LIMITS.outputBytes)) throw new Error('Enter a valid file-size limit (up to 20 MB).');
    const targetBytes = useTargetSize ? Math.floor(parsedKb * 1000) : undefined;
    const fmt = getValidImageFormat(workflowConfig?.format, format);
    const q = workflowConfig?.quality ? clampInteger(workflowConfig.quality, 5, 100, quality) : quality;
    const r = await prepareImage(item.file, {format: fmt, width: outW, height: outH, fit: 'stretch', maxBytes: targetBytes, quality: useTargetSize && !workflowConfig?.quality ? .95 : q / 100, fewerColours: true, signal});
    const dataUrl = await blobToDataUrl(r.blob);
    return { blob: r.blob, dataUrl, size: r.bytes, w: r.width, h: r.height, note: targetBytes ? `Under your limit of ${targetBytes / 1000} KB. Size: ${r.width} × ${r.height}px.` : `Prepared ${r.format.toUpperCase()} at ${r.width} × ${r.height}px.` };
  }

  async function runCompression() {
    if (!items.length || loading) return;
    job.current?.abort();
    const controller = new AbortController(); job.current = controller;
    setLoading(true); setStatus(null);
    const next: BatchItem[] = items.map(item => ({...item, outputBlob: null, outputDataUrl: '', outputSize: 0, status: 'pending' as BatchItem['status'], settingsKey, note: undefined, message: undefined}));
    setItems([...next]);
    try {
      for (let i = 0; i < next.length; i++) {
        if (controller.signal.aborted) return;
        next[i] = {...next[i], status: 'processing'}; setItems([...next]);
        try {
          const c = await compressOne(next[i], controller.signal);
          if (controller.signal.aborted) return;
          next[i] = {...next[i], outputBlob: c.blob, outputDataUrl: c.dataUrl, outputSize: c.size, outputWidth: c.w, outputHeight: c.h, status: 'done', note: c.note};
        } catch (e) {
          if (controller.signal.aborted) return;
          next[i] = {...next[i], status: 'error', message: e instanceof Error ? e.message : 'Compression failed.'};
        }
        setItems([...next]);
      }
      const ok = next.filter(i => i.status === 'done').length;
      setStatus(ok === next.length ? {type: 'success', message: `${ok} image${ok > 1 ? 's' : ''} compressed.`} : next.length === 1 ? null : errorStatus(`${ok} of ${next.length} images done. ${next.find(i=>i.status==='error')?.message ?? 'Check file requirements.'}`));
    } finally { if (job.current === controller) { job.current = null; setLoading(false); } }
  }

  function removeItem(id: string) {
    if (loading) return;
    const index = rawItems.findIndex((item) => item.id === id);
    if (index < 0) return;
    const next = rawItems.filter((item) => item.id !== id);
    if (!next.length) { reset(); return; }
    setItems(next);
    if (activeId === id) setActiveId(next[Math.min(index, next.length - 1)].id);
  }

  function reset() {
    job.current?.abort(); job.current = null; setLoading(false); setItems([]); setActiveId(''); setStatus(null); onResultChange?.(null);
  }

  function ext(f: OutputFormat) { return f === 'jpeg' ? 'jpg' : f; }

  function dlOne(item: BatchItem) {
    if (!item.outputBlob) return;
    const f = getValidImageFormat(item.outputBlob.type.replace('image/', ''), 'jpeg');
    triggerDownload(item.outputBlob, sanitizeDownloadFilename(`${item.file.name.replace(/\.[^.]+$/, '')}-compressed.${ext(f)}`, `compressed.${ext(f)}`));
  }

  async function dlAll() {
    if (!doneItems.length) return;
    if (doneItems.length === 1) { dlOne(doneItems[0]); return; }
    const JSZip = (await import('jszip')).default;
    const zip = new JSZip();
    doneItems.forEach((item, index) => {
      if (item.outputBlob) {
        const f = getValidImageFormat(item.outputBlob.type.replace('image/', ''), 'jpeg');
        zip.file(sanitizeDownloadFilename(`${index + 1}-${item.file.name.replace(/\.[^.]+$/, '')}-compressed.${ext(f)}`, `image-${index + 1}.${ext(f)}`), item.outputBlob);
      }
    });
    const blob = await zip.generateAsync({ type: 'blob' });
    triggerDownload(blob, `compressed-images.zip`);
  }

  useEffect(() => {
    if (!onResultChange || !doneCount) { onResultChange?.(null); return; }
    onResultChange({
      title: `${tool.name} results ready`,
      inputSizeBytes: totalBefore, outputSizeBytes: totalAfter,
      percentSaved: totalSaving ?? 0,
      outputFormat: workflowConfig?.format ?? format,
      modeLabel: useTargetSize ? 'Target Size' : 'Manual Quality',
      targetLabel: useTargetSize ? `≤ ${targetKb} KB` : `Quality ${quality}%`,
      statusLabel: `${doneCount}/${items.length} done`,
      outputCount: doneCount,
    });
  }, [doneCount, format, items.length, useTargetSize, targetKb, quality, onResultChange, tool.name, totalAfter, totalBefore, workflowConfig, totalSaving]);

  // ── UPLOAD STATE ──────────────────────────────────────────────────
  if (!items.length) {
    return (
      <div className="min-w-0 w-full max-w-full space-y-5">
        <DropZone
          accept="image/png,image/jpeg,image/webp"
          imageValidation="tool"
          multiple
          maxFiles={20}
          maxSize={IMAGE_PREPARATION_LIMITS.inputBytes}
          onFiles={onFiles}
          sublabel="JPG, PNG or WebP. You can pick several."
          icon={<FileImage className="h-5 w-5" />}
        />
        {loading && <p role="status" className="mt-2 text-sm">Opening your photo…</p>}
        {status && <div className="mt-3"><StatusBadge type={status.type}>{status.message}</StatusBadge></div>}
      </div>
    );
  }

  // ── WORKING STATE ─────────────────────────────────────────────────
  const pct = activeItem && activeItem.outputSize > 0
    ? savingPct(activeItem.file.size, activeItem.outputSize)
    : null;

  return (
    <div className="min-w-0 w-full max-w-full">
      {/* ── Main grid ─────────────────────────────────────────── */}
      <div className="grid min-w-0 gap-5 lg:grid-cols-[1fr_340px]">

        {/* ════════════════════════════════════════════════════════
            LEFT — Preview area
            ════════════════════════════════════════════════════════ */}
        <div className="min-w-0 space-y-4 order-2 lg:order-1">

          {/* File thumbnail strip */}
          {items.length > 0 && (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {items.map((item) => {
                const isActive = activeId === item.id;
                const itemPct = item.outputSize > 0 ? savingPct(item.file.size, item.outputSize) : null;
                return (
                  <div key={item.id} className="relative shrink-0">
                  <button
                    type="button"
                    onClick={() => setActiveId(item.id)}
                    className={`flex shrink-0 flex-col items-center gap-1.5 rounded-2xl border-2 p-2.5 text-center transition-all duration-150 w-[72px] ${
                      isActive
                        ? 'border-indigo-400 bg-indigo-50 shadow-md shadow-indigo-100 dark:bg-indigo-950/40'
                        : 'border-transparent bg-white hover:border-slate-200 hover:shadow-sm dark:bg-slate-900'
                    }`}
                  >
                    <div className="relative h-10 w-10 overflow-hidden rounded-xl border border-slate-100 bg-slate-50 shrink-0 dark:border-slate-800 dark:bg-slate-950/40">
                      <img src={item.src} alt="" className="h-full w-full object-cover" />
                      {item.status === 'processing' && (
                        <div className="absolute inset-0 bg-indigo-600/60 flex items-center justify-center">
                          <div className="h-3 w-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        </div>
                      )}
                      {item.status === 'done' && (
                        <div className="absolute inset-0 bg-emerald-600/70 flex items-center justify-center">
                          <CheckCircle2 className="h-5 w-5 text-white" />
                        </div>
                      )}
                    </div>
                    <p className="w-full truncate text-[9px] font-semibold text-slate-600 leading-none dark:text-slate-400">
                      {item.file.name.replace(/\.[^.]+$/, '')}
                    </p>
                    <span className={`text-[9px] font-bold px-1 py-0.5 rounded-full leading-none ${
                      itemPct !== null
                        ? 'bg-emerald-100 text-emerald-700 dark:text-emerald-300 dark:bg-emerald-950/40'
                        : item.status === 'error'
                        ? 'bg-red-100 text-red-600 dark:text-red-400 dark:bg-red-950/40'
                        : item.status === 'processing'
                        ? 'bg-indigo-100 text-indigo-600 dark:text-indigo-400 dark:bg-indigo-950/40'
                        : 'bg-slate-100 text-slate-400 dark:bg-slate-800'
                    }`}>
                      {itemPct !== null ? `−${itemPct.toFixed(0)}%` : item.status === 'error' ? 'Error' : item.status === 'processing' ? '…' : 'Pending'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => removeItem(item.id)}
                    disabled={loading}
                    aria-label={`Remove ${item.file.name}`}
                    title="Remove image"
                    className="absolute right-0.5 top-0.5 flex h-5 w-5 items-center justify-center rounded-full border border-slate-200 bg-white text-[11px] font-bold leading-none text-slate-500 shadow-sm hover:border-red-200 hover:text-red-600 disabled:opacity-40 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:text-red-400"
                  >
                    ×
                  </button>
                  </div>
                );
              })}

              {/* Add more */}
              <label className="flex shrink-0 flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-slate-200 cursor-pointer w-[72px] text-slate-400 hover:border-indigo-300 hover:text-indigo-400 transition-all bg-white dark:border-slate-800 dark:bg-slate-900">
                <span className="text-lg leading-none font-light">+</span>
                <span className="text-[9px] font-semibold">Add more</span>
                <input type="file" accept="image/png,image/jpeg,image/webp" multiple className="sr-only" aria-label="Add more images" disabled={loading}
                  onChange={(e) => { const picked = e.target.files ? Array.from(e.target.files) : []; e.target.value = ''; void onFiles(picked, true); }} />
              </label>
            </div>
          )}

          {/* Before / After preview */}
          {activeItem && (
            <>
              {/* Split-screen drag comparison — shown when outputDataUrl exists */}
              {activeItem.outputDataUrl && (
                <div className="rounded-2xl border border-indigo-100 bg-white shadow-sm overflow-hidden dark:border-indigo-900 dark:bg-slate-900">
                  <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-100 dark:border-slate-800">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500 flex items-center gap-1.5 dark:text-slate-400">
                      <SplitSquareHorizontal className="h-3.5 w-3.5 text-indigo-500" />
                      Drag to Compare
                    </span>
                    <span className="text-[10px] font-semibold text-slate-400">{splitPos.toFixed(0)}% original</span>
                  </div>
                  <div
                    ref={splitContainerRef}
                    className="relative select-none overflow-hidden cursor-col-resize"
                    style={{ aspectRatio: `${activeItem.width} / ${activeItem.height}`, maxHeight: '340px' }}
                    onPointerDown={(e) => {
                      isDragging.current = true;
                      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
                      setContainerWidth(e.currentTarget.getBoundingClientRect().width);
                    }}
                    onPointerUp={() => { isDragging.current = false; }}
                    onPointerMove={(e) => {
                      if (!isDragging.current || !splitContainerRef.current) return;
                      const rect = splitContainerRef.current.getBoundingClientRect();
                      const pct = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
                      setSplitPos(pct);
                      setContainerWidth(rect.width);
                    }}
                  >
                    {/* Compressed (full background) */}
                    <img
                      src={activeItem.outputDataUrl}
                      alt="Compressed"
                      className="absolute inset-0 h-full w-full object-contain pointer-events-none"
                    />
                    {/* Original clipped to left side */}
                    <div
                      className="absolute inset-0 overflow-hidden pointer-events-none"
                      style={{ width: `${splitPos}%` }}
                    >
                      <img
                        src={activeItem.src}
                        alt="Original"
                        className="h-full w-full object-contain"
                        style={{ width: `${containerWidth}px`, maxWidth: 'none' }}
                      />
                    </div>
                    {/* Drag handle */}
                    <div
                      className="absolute top-0 bottom-0 w-0.5 bg-white shadow-lg dark:bg-slate-900"
                      style={{ left: `${splitPos}%` }}
                    >
                      <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 h-8 w-8 rounded-full bg-white border-2 border-indigo-400 shadow-lg flex items-center justify-center dark:bg-slate-900">
                        <SplitSquareHorizontal className="h-4 w-4 text-indigo-500" />
                      </div>
                    </div>
                    {/* Labels */}
                    <div className="absolute bottom-2 left-2 text-[10px] font-bold text-white bg-black/40 rounded px-1.5 py-0.5 pointer-events-none">Original</div>
                    <div className="absolute bottom-2 right-2 text-[10px] font-bold text-white bg-emerald-700/70 rounded px-1.5 py-0.5 pointer-events-none">Compressed</div>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                {/* BEFORE */}
                <div className="group min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm hover:shadow-md transition-shadow dark:border-slate-800 dark:bg-slate-900">
                  {/* Header */}
                  <div className="flex items-center justify-between px-3 py-2 border-b border-slate-100 dark:border-slate-800">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Before</span>
                    <span className="text-xs font-bold text-slate-700 tabular-nums dark:text-slate-300">{toHuman(activeItem.file.size)}</span>
                  </div>
                  <PreviewPanel
                    title="Original"
                    src={activeItem.src}
                    alt="Original"
                    emptyLabel="Original"
                    onCrop={loading ? undefined : (croppedBlob, croppedDataUrl) => {
                      if (job.current) return;
                      const croppedFile = new File([croppedBlob], activeItem.file.name, { type: croppedBlob.type });
                      const img = new Image();
                      img.onload = () => {
                        if (job.current) return;
                        setItems((prev) =>
                          prev.map((item) =>
                            item.id === activeItem.id
                              ? {
                                  ...item,
                                  file: croppedFile,
                                  src: croppedDataUrl,
                                  width: img.width,
                                  height: img.height,
                                  outputBlob: null,
                                  outputDataUrl: '',
                                  outputSize: 0,
                                  status: 'pending',
                                }
                              : item
                          )
                        );
                      };
                      img.src = croppedDataUrl;
                    }}
                  />
                  <div className="px-3 py-2.5 space-y-1 border-t border-slate-50">
                    <StatRow label="Dimensions" value={`${activeItem.width} × ${activeItem.height}px`} />
                    <StatRow label="Type" value={activeItem.file.type.replace('image/', '').toUpperCase()} />
                  </div>
                </div>

                {/* AFTER */}
                <div className={`group min-w-0 overflow-hidden rounded-2xl border shadow-sm hover:shadow-md transition-all ${
                  activeItem.status === 'done'
                    ? 'border-emerald-200 bg-emerald-50/40 dark:border-emerald-900 dark:bg-emerald-950/40'
                    : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
                }`}>
                  {/* Header */}
                  <div className="flex items-center justify-between px-3 py-2 border-b border-slate-100 dark:border-slate-800">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">After</span>
                    {activeItem.outputSize > 0 ? (
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-emerald-700 tabular-nums dark:text-emerald-300">{toHuman(activeItem.outputSize)}</span>
                        {pct !== null && (
                          <span className="text-[10px] font-bold text-emerald-600 bg-emerald-100 px-1.5 py-0.5 rounded-full dark:text-emerald-400 dark:bg-emerald-950/40">−{pct.toFixed(0)}%</span>
                        )}
                      </div>
                    ) : (
                      <span className="text-[10px] text-slate-400 font-medium italic">not yet</span>
                    )}
                  </div>

                  {activeItem.outputDataUrl ? (
                    <>
                      <PreviewPanel title="Compressed" src={activeItem.outputDataUrl} alt="Compressed" emptyLabel="" />
                      <div className="px-3 py-2.5 space-y-1 border-t border-slate-50">
                        <StatRow label="Dimensions" value={`${activeItem.outputWidth} × ${activeItem.outputHeight}px`} highlight />
                        <StatRow label="Format" value={activeItem.outputBlob?.type.replace('image/', '').replace('jpeg', 'jpg').toUpperCase() ?? '—'} />
                      </div>
                    </>
                  ) : (
                    <div className="flex flex-col items-center justify-center py-10 text-center px-4">
                      {activeItem.status === 'processing' ? (
                        <>
                          <div className="h-8 w-8 rounded-full border-[3px] border-indigo-200 border-t-indigo-600 animate-spin mb-3 dark:border-indigo-800" />
                          <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">Compressing…</p>
                        </>
                      ) : (
                        <>
                          <div className="h-12 w-12 rounded-full bg-slate-100 flex items-center justify-center mb-3 dark:bg-slate-800">
                            <Zap className="h-5 w-5 text-slate-300" />
                          </div>
                          <p className="text-xs font-semibold text-slate-400">Press <span className="text-indigo-600 dark:text-indigo-400">Compress</span> to see result</p>
                        </>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* ── Result bar (shown after compression) ── */}
              {activeItem.status === 'done' && activeItem.outputBlob && (
                <div ref={resultRef} className="scroll-mt-24 rounded-2xl border border-emerald-200 bg-gradient-to-r from-emerald-50 via-teal-50 to-emerald-50 p-4 shadow-sm dark:border-emerald-900 dark:from-emerald-950/40 dark:via-teal-950/40 dark:to-emerald-950/40">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    {/* Stats */}
                    <div className="flex items-center gap-6 flex-wrap">
                      <div className="text-center">
                        <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide mb-0.5">Original</p>
                        <p className="text-lg font-bold text-slate-700 tabular-nums leading-none dark:text-slate-300">{toHuman(activeItem.file.size)}</p>
                      </div>
                      <div className="text-slate-300 font-light text-xl">→</div>
                      <div className="text-center">
                        <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide mb-0.5">Compressed</p>
                        <p className="text-lg font-bold text-emerald-600 tabular-nums leading-none dark:text-emerald-400">{toHuman(activeItem.outputSize)}</p>
                      </div>
                      {pct !== null && (
                        <div className="text-center">
                          <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide mb-0.5">Saved</p>
                          <p className="text-lg font-bold text-emerald-600 leading-none dark:text-emerald-400">{pct.toFixed(1)}%</p>
                        </div>
                      )}
                    </div>
                    {/* Download this file */}
                    <button
                      type="button"
                      onClick={() => dlOne(activeItem)}
                      className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white shadow-md shadow-emerald-200 hover:bg-emerald-700 transition-all"
                    >
                      <Download className="h-4 w-4" />
                      Download
                    </button>
                  </div>
                  {activeItem.note && (
                    <p className="mt-2.5 flex items-center gap-1.5 text-[11px] text-emerald-700 dark:text-emerald-300">
                      <Sparkles className="h-3 w-3 shrink-0" />
                      {activeItem.note}
                    </p>
                  )}
                </div>
              )}

              {activeItem.status === 'error' && activeItem.message && (
                <div className="space-y-2">
                  <StatusBadge type="error">{activeItem.message}</StatusBadge>
                  {format === 'png' && useTargetSize && !workflowConfig?.format && (
                    <button type="button" onClick={() => setFormat('jpeg')} className="rounded-xl border border-indigo-300 bg-white px-4 py-2.5 text-sm font-bold text-indigo-700 hover:bg-indigo-50 dark:bg-slate-900 dark:text-indigo-300 dark:hover:bg-indigo-950/40">
                      Use JPG instead
                    </button>
                  )}
                </div>
              )}

              {/* Batch total bar */}
              {items.length > 1 && doneCount > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
                  <div className="text-sm text-slate-600 dark:text-slate-400">
                    <span className="font-bold text-emerald-600 dark:text-emerald-400">{doneCount}</span>
                    <span className="text-slate-400"> / {items.length} done</span>
                    {totalSaving !== null && totalAfter > 0 && (
                      <>
                        {' · saved '}
                        <span className="font-bold text-emerald-600 dark:text-emerald-400">{toHuman(totalBefore - totalAfter)}</span>
                        {' '}
                        <span className="text-emerald-500">({totalSaving.toFixed(0)}%)</span>
                      </>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={dlAll}
                    disabled={!doneCount}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:border-indigo-300 hover:text-indigo-700 transition-all disabled:opacity-40 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:text-indigo-300"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download All ({doneCount})
                  </button>
                </div>
              )}
            </>
          )}

          {/* Status messages */}
          {status && <StatusBadge type={status.type}>{status.message}</StatusBadge>}
        </div>

        {/* ════════════════════════════════════════════════════════
            RIGHT — Sticky settings sidebar
            ════════════════════════════════════════════════════════ */}
        <div className="order-1 lg:order-2 lg:sticky lg:top-6 lg:self-start space-y-3">

          {/* ── Save as ── */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 block mb-2.5">Save as</label>
            <div className="flex gap-2">
              {(['jpeg', 'png', 'webp'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFormat(f)}
                  className={`flex-1 rounded-xl py-2.5 text-xs font-bold uppercase transition-all ${
                    format === f
                      ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-200'
                      : 'border border-slate-200 text-slate-500 hover:border-indigo-200 hover:text-indigo-600 bg-slate-50 dark:border-slate-800 dark:text-slate-400 dark:bg-slate-950/40 dark:hover:text-indigo-400'
                  }`}
                >
                  {f === 'jpeg' ? 'JPG' : f.toUpperCase()}
                </button>
              ))}
            </div>
          {/* PNG lossless note */}
          {(workflowConfig?.format ?? format) === 'png' && (
            <p className="mt-2 flex items-start gap-1.5 rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-[10px] text-amber-700 leading-snug font-medium dark:bg-amber-950/40 dark:border-amber-900 dark:text-amber-300">
              <span className="shrink-0 mt-0.5">ℹ️</span>
              Good for logos and screenshots. For photos, JPG or WebP is much smaller.
            </p>
          )}
          </div>

          {/* ── Quick choices ── */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-3 dark:border-slate-800 dark:bg-slate-900">
            <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 block">Quick choices</label>
            <div className="grid grid-cols-2 gap-2">
              {QUALITY_PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  title={p.desc}
                  onClick={() => {
                    if (p.targetKb) {
                      setUseTargetSize(true);
                      setTargetKb(p.targetKb);
                    } else {
                      setUseTargetSize(false);
                      setQuality(p.quality);
                    }
                    if (status?.type === 'error') setStatus(null);
                  }}
                  className="rounded-xl border border-slate-200 bg-slate-50 hover:border-indigo-300 hover:bg-indigo-50/60 hover:text-indigo-700 py-2 px-3 text-xs font-bold text-slate-700 transition-all text-left leading-snug dark:border-slate-800 dark:bg-slate-950/40 dark:hover:bg-indigo-950/40 dark:text-slate-300 dark:hover:text-indigo-300"
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* ── Compression Mode ── */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-4 dark:border-slate-800 dark:bg-slate-900">
            {/* Mode toggle */}
            <div>
              <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 block mb-2.5">Compression</label>
              <div className="flex rounded-xl bg-slate-100 p-0.5 gap-0.5 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => { setUseTargetSize(true); if (status?.type === 'error') setStatus(null); }}
                  className={`flex-1 py-2 text-xs font-bold rounded-[10px] transition-all ${
                    useTargetSize ? 'bg-white text-indigo-700 shadow-sm dark:bg-slate-900 dark:text-indigo-300' : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  Target Size
                </button>
                <button
                  type="button"
                  onClick={() => { setUseTargetSize(false); if (status?.type === 'error') setStatus(null); }}
                  className={`flex-1 py-2 text-xs font-bold rounded-[10px] transition-all ${
                    !useTargetSize ? 'bg-white text-indigo-700 shadow-sm dark:bg-slate-900 dark:text-indigo-300' : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  Quality
                </button>
              </div>
            </div>

            {/* ── Target Size content ── */}
            {useTargetSize ? (
              <div className="space-y-3">
                {/* Preset chips */}
                <div className="grid grid-cols-2 gap-2">
                  {SIZE_PRESETS.map((p) => (
                    <button
                      key={p.value}
                      type="button"
                      onClick={() => { setTargetKb(p.value); if (status?.type === 'error') setStatus(null); }}
                      className={`relative rounded-xl border py-3 text-sm font-bold transition-all ${
                        targetKb === p.value
                          ? 'border-indigo-600 bg-indigo-600 text-white shadow-sm shadow-indigo-200'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/60 hover:text-indigo-700 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-300 dark:hover:bg-indigo-950/40 dark:hover:text-indigo-300'
                      }`}
                    >
                      {p.label}
                      {'recommended' in p && p.recommended && targetKb !== p.value && (
                        <span className="absolute -top-1.5 -right-1 bg-amber-400 text-[7px] font-bold text-white px-1 rounded-full leading-4 shadow-sm">BEST</span>
                      )}
                    </button>
                  ))}
                </div>
                {/* Custom input */}
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    inputMode="decimal"
                    aria-label="Maximum file size in KB"
                    value={targetKb}
                    onChange={(e) => { setTargetKb(e.target.value); if (status?.type === 'error') setStatus(null); }}
                    placeholder="Custom KB…"
                    className="tv-input flex-1 text-sm font-bold text-indigo-700 dark:text-indigo-300"
                  />
                  <span className="shrink-0 rounded-xl border border-slate-200 bg-slate-100 px-3 py-2.5 text-xs font-bold text-slate-500 select-none dark:border-slate-800 dark:bg-slate-800 dark:text-slate-400">KB</span>
                </div>
                <p className="text-[10px] text-slate-400 leading-snug">
                  We find the best quality that fits under your size. The width and height stay the same.
                </p>
              </div>
            ) : (
              /* ── Manual Quality content ── */
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">Quality</span>
                  <span className="text-sm font-bold text-indigo-600 tabular-nums bg-indigo-50 px-2 py-0.5 rounded-lg dark:text-indigo-400 dark:bg-indigo-950/40">{quality}%</span>
                </div>
                <input aria-label="Quality"
                  type="range" min={5} max={100} value={quality}
                  onChange={(e) => { setQuality(Number(e.target.value)); if (status?.type === 'error') setStatus(null); }}
                  className="w-full accent-indigo-600 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-slate-400 font-medium">
                  <span>Smaller</span><span>Best quality</span>
                </div>
              </div>
            )}
          </div>

          {/* ── For print or screen ── */}
          <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden dark:border-slate-800 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => setShowDpi((v) => !v)}
              className="w-full flex items-center justify-between px-4 py-3 text-left hover:bg-slate-50 transition-colors dark:hover:bg-slate-800"
            >
              <div className="flex items-center gap-2">
                <Settings2 className="h-3.5 w-3.5 text-slate-400" />
                <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">For print or screen</span>
                {dpiMode !== 'original' && (
                  <span className="text-[9px] font-bold bg-indigo-100 text-indigo-600 px-1.5 rounded-full dark:text-indigo-400 dark:bg-indigo-950/40">{DPI_OPTIONS.find(d => d.value === dpiMode)?.label}</span>
                )}
              </div>
              <ChevronDown className={`h-3.5 w-3.5 text-slate-400 transition-transform ${showDpi ? 'rotate-180' : ''}`} />
            </button>
            {showDpi && (
              <div className="px-4 pb-4 space-y-1.5 border-t border-slate-100 dark:border-slate-800">
                <p className="text-[10px] text-slate-400 pt-3 pb-1">Limits the picture size for where you will use it.</p>
                {DPI_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setDpiMode(opt.value)}
                    className={`w-full flex items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-all ${
                      dpiMode === opt.value
                        ? 'border-indigo-400 bg-indigo-50 dark:bg-indigo-950/40'
                        : 'border-slate-150 bg-slate-50 hover:border-slate-200 hover:bg-white dark:bg-slate-950/40 dark:hover:bg-slate-800 dark:border-slate-800'
                    }`}
                  >
                    <div className={`h-3.5 w-3.5 rounded-full border-2 shrink-0 flex items-center justify-center ${
                      dpiMode === opt.value ? 'border-indigo-600 bg-indigo-600' : 'border-slate-300 bg-white dark:border-slate-700 dark:bg-slate-900'
                    }`}>
                      {dpiMode === opt.value && <div className="h-1.5 w-1.5 rounded-full bg-white dark:bg-slate-900" />}
                    </div>
                    <div className="min-w-0">
                      <p className={`text-xs font-bold leading-tight ${dpiMode === opt.value ? 'text-indigo-700 dark:text-indigo-300' : 'text-slate-700 dark:text-slate-300'}`}>{opt.label}</p>
                      <p className="text-[10px] text-slate-400 leading-tight mt-0.5">{opt.desc}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* ── Limit width and height cap ── */}
          <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden dark:border-slate-800 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => setShowDimensions((v) => !v)}
              className="w-full flex items-center justify-between px-4 py-3 text-left hover:bg-slate-50 transition-colors dark:hover:bg-slate-800"
            >
              <div className="flex items-center gap-2">
                <Settings2 className="h-3.5 w-3.5 text-slate-400" />
                <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Limit width and height</span>
                {(maxWInput || maxHInput) && (
                  <span className="text-[9px] font-bold bg-violet-100 text-violet-600 px-1.5 rounded-full dark:bg-violet-950/40 dark:text-violet-400">
                    {maxWInput ? `W: ${maxWInput}px` : ''}{maxWInput && maxHInput ? ' · ' : ''}{maxHInput ? `H: ${maxHInput}px` : ''}
                  </span>
                )}
              </div>
              <ChevronDown className={`h-3.5 w-3.5 text-slate-400 transition-transform ${showDimensions ? 'rotate-180' : ''}`} />
            </button>
            {showDimensions && (
              <div className="px-4 pb-4 space-y-3 border-t border-slate-100 dark:border-slate-800">
                <p className="text-[10px] text-slate-400 pt-3">Leave empty to keep the original size.</p>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] font-semibold text-slate-500 block mb-1 dark:text-slate-400">Widest (px)</label>
                    <input aria-label="Widest (px)"
                      type="text" inputMode="numeric"
                      value={maxWInput}
                      onChange={(e) => setMaxWInput(e.target.value)}
                      placeholder="e.g. 1920"
                      className="tv-input text-sm font-bold text-center"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-semibold text-slate-500 block mb-1 dark:text-slate-400">Tallest (px)</label>
                    <input aria-label="Tallest (px)"
                      type="text" inputMode="numeric"
                      value={maxHInput}
                      onChange={(e) => setMaxHInput(e.target.value)}
                      placeholder="e.g. 1080"
                      className="tv-input text-sm font-bold text-center"
                    />
                  </div>
                </div>
                {(maxWInput || maxHInput) && (
                  <button
                    type="button"
                    onClick={() => { setMaxWInput(''); setMaxHInput(''); }}
                    className="text-[10px] text-rose-500 hover:underline font-semibold"
                  >
                    Clear dimension cap
                  </button>
                )}
              </div>
            )}
          </div>

          {/* ── Primary action ── */}
          <button
            type="button"
            onClick={runCompression}
            disabled={loading}
            className="tv-main-action w-full flex items-center justify-center gap-2.5 rounded-2xl bg-indigo-600 px-6 py-4 text-sm font-bold text-white shadow-lg shadow-indigo-200 hover:bg-indigo-700 hover:shadow-xl hover:shadow-indigo-200 active:scale-[0.97] transition-all disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {loading ? (
              <>
                <div className="h-4 w-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
                Compressing…
              </>
            ) : (
              <>
                <Zap className="h-4 w-4" />
                {items.length > 1 ? `Compress ${items.length} Images` : 'Compress Image'}
              </>
            )}
          </button>

          {/* ── Secondary actions ── */}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={dlAll}
              disabled={!doneCount}
              className="flex-1 flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:border-indigo-300 hover:text-indigo-700 transition-all disabled:opacity-40 disabled:cursor-not-allowed shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:text-indigo-300"
            >
              <Download className="h-3.5 w-3.5" />
              {doneCount > 1 ? 'Download ZIP' : 'Download'}
            </button>
            <button
              type="button"
              onClick={reset}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-500 hover:text-rose-600 hover:border-rose-200 transition-all shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:text-rose-400"
            >
              <RefreshCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          </div>

          {/* AI preset badge (if active) */}
          {(workflowConfig?.maxKb || workflowConfig?.quality || workflowConfig?.format) && (
            <p className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
              <Sparkles className="h-3.5 w-3.5 shrink-0" />
              Set for you: {workflowConfig?.maxKb ? `max ${workflowConfig.maxKb}KB` : ''}
              {workflowConfig?.quality ? ` · ${workflowConfig.quality}% quality` : ''}
              {workflowConfig?.format ? ` · ${workflowConfig.format.toUpperCase()}` : ''}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
