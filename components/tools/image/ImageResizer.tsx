'use client';

import { useRevealResult } from '@/lib/hooks/useRevealResult';
import { Download, FileImage, Link2, Link2Off, RefreshCcw, Sparkles, Zap } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { Tool } from '@/lib/catalog';
import { DropZone } from '@/components/tools/shared/DropZone';
import { PreviewPanel } from '@/components/tools/shared/PreviewPanel';
import { StatRow } from '@/components/tools/shared/StatRow';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';
import { inspectImage, prepareImage, IMAGE_PREPARATION_LIMITS } from '@/lib/image-processing/browser';
import { formatBytes, formatPercentChange, triggerDownload } from '@/lib/tool-utils';
import type { ToolAssistantSuggestion, ToolResultSummary } from '@/lib/tool-types';
import { errorStatus, type UiStatus } from '@/lib/ui-status';
import { clampInteger, IMAGE_LIMITS, parseIntegerInput, sanitizeDownloadFilename, validateImageProcessingOptions } from '@/lib/validation';

type Props = {
  tool: Tool;
  workflowConfig?: ToolAssistantSuggestion | null;
  onResultChange?: (result: ToolResultSummary | null) => void;
};

const SCALE_PRESETS = [
  { label: '25%', value: 25 },
  { label: '50%', value: 50 },
  { label: '75%', value: 75 },
  { label: '100%', value: 100 },
];

const SIZE_PRESETS = [
  { label: '50 KB', value: '50' },
  { label: '100 KB', value: '100', recommended: true },
  { label: '200 KB', value: '200' },
  { label: '500 KB', value: '500' },
] as const;

/** Print units: how many of each fit in one inch. */
const PRINT_UNITS = { cm: 2.54, mm: 25.4, inch: 1 } as const;
type PrintUnit = keyof typeof PRINT_UNITS;

function asDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = () => reject(new Error('Preview failed.')); reader.readAsDataURL(blob); });
}

export default function ImageResizer({ tool, workflowConfig, onResultChange }: Props) {
  const [loading, setLoading] = useState(false);
  const job = useRef<AbortController | null>(null);
  useEffect(() => () => job.current?.abort(), []);

  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState('');
  const [prepared, setPrepared] = useState<{ dataUrl: string; blob: Blob; settingsKey: string; note: string } | null>(null);
  const [origW, setOrigW] = useState(0);
  const [origH, setOrigH] = useState(0);
  const [width, setWidth] = useState(0);
  const [height, setHeight] = useState(0);
  const [widthInput, setWidthInput] = useState('');
  const [heightInput, setHeightInput] = useState('');
  const [scale, setScale] = useState(100);
  const [quality, setQuality] = useState(80);
  const [outputFormat, setOutputFormat] = useState<'jpeg' | 'png' | 'webp'>('jpeg');
  const [useTargetSize, setUseTargetSize] = useState(true);
  const [targetKb, setTargetKb] = useState('');
  const [locked, setLocked] = useState(true);
  const [printUnit, setPrintUnit] = useState<PrintUnit>('cm');
  const [dpi, setDpi] = useState(300);
  const [rawStatus, setRawStatus] = useState<UiStatus>(null);
  const [statusKey, setStatusKey] = useState<string | null>(null);

  const settingsKey = JSON.stringify([widthInput.trim(), heightInput.trim(), outputFormat, quality, useTargetSize, targetKb.trim()]);
  const status = statusKey === null || statusKey === settingsKey ? rawStatus : null;
  function setStatus(next: UiStatus, key: string | null = settingsKey) { setRawStatus(next); setStatusKey(key); }
  const current = prepared?.settingsKey === settingsKey ? prepared : null;
  const output = current?.dataUrl ?? '';
  const outputBlob = current?.blob ?? null;
  const resultRef = useRevealResult(outputBlob);
  const sizeNote = current?.note ?? '';
  const ratio = origW / Math.max(origH, 1);

  useEffect(() => {
    if (!workflowConfig) return;
    const { width: w, height: h, quality: q, format: fmt, maxKb } = workflowConfig;
    const timer = setTimeout(() => {
      if (file && origW > 0 && origH > 0) {
        const nW = clampInteger(w ?? origW, IMAGE_LIMITS.minDimension, IMAGE_PREPARATION_LIMITS.maxDimension, origW);
        const nH = clampInteger(h ?? origH, IMAGE_LIMITS.minDimension, IMAGE_PREPARATION_LIMITS.maxDimension, origH);
        setWidth(nW);
        setHeight(nH);
        setWidthInput(String(nW));
        setHeightInput(String(nH));
        setScale(Math.round((nW / origW) * 100));
      } else {
        if (w) setWidthInput(String(w));
        if (h) setHeightInput(String(h));
      }
      if (q) setQuality(clampInteger(q, IMAGE_LIMITS.minQuality, IMAGE_LIMITS.maxQuality, 80));
      if (fmt && ['jpeg', 'png', 'webp'].includes(fmt)) setOutputFormat(fmt as 'jpeg' | 'png' | 'webp');
      if (maxKb) {
        setUseTargetSize(true);
        setTargetKb(String(maxKb));
      } else {
        setUseTargetSize(false);
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [workflowConfig, file, origW, origH]);
 
  async function onFiles(files: File[]) {
    const next = files[0];
    if (!next) return;
    job.current?.abort(); const controller = new AbortController(); job.current = controller; setLoading(true);
    try {
      setStatus(null);
      const img = await inspectImage(next);
      const src = await asDataUrl(next);
      if (controller.signal.aborted) return;
      setFile(next); setPreview(src);
      setOrigW(img.width); setOrigH(img.height);
      const nW = clampInteger(workflowConfig?.width ?? img.width, IMAGE_LIMITS.minDimension, IMAGE_PREPARATION_LIMITS.maxDimension, img.width);
      const nH = clampInteger(workflowConfig?.height ?? img.height, IMAGE_LIMITS.minDimension, IMAGE_PREPARATION_LIMITS.maxDimension, img.height);
      setWidth(nW); setHeight(nH);
      setWidthInput(String(nW)); setHeightInput(String(nH));
      setScale(Math.round((nW / img.width) * 100));
      setQuality(clampInteger(workflowConfig?.quality ?? 80, IMAGE_LIMITS.minQuality, IMAGE_LIMITS.maxQuality, 80));
      if (workflowConfig?.format && ['jpeg', 'png', 'webp'].includes(workflowConfig.format)) {
        setOutputFormat(workflowConfig.format as 'jpeg' | 'png' | 'webp');
      }
      if (workflowConfig) {
        if (workflowConfig.maxKb) {
          setUseTargetSize(true);
          setTargetKb(String(workflowConfig.maxKb));
        } else {
          setUseTargetSize(false);
        }
      }
      setPrepared(null);
    } catch (e) {
      if (!controller.signal.aborted) { setStatus(errorStatus(e instanceof Error ? e.message : 'Could not read this image file.'), null); setFile(null); setPreview(''); setPrepared(null); setWidthInput(''); setHeightInput(''); onResultChange?.(null); }
    } finally { if (job.current === controller) { job.current = null; setLoading(false); } }
  }

  function commitWidth(raw: string) {
    const { value, error } = parseIntegerInput(raw, { label: 'Width', min: IMAGE_LIMITS.minDimension, max: IMAGE_PREPARATION_LIMITS.maxDimension });
    if (error || value === null) return { error: error ?? 'Invalid width.', value: null as number | null };
    setWidth(value); setWidthInput(String(value));
    if (locked) { const nH = Math.max(1, Math.round(value / ratio)); setHeight(nH); setHeightInput(String(nH)); }
    if (origW > 0) setScale(Math.round((value / origW) * 100));
    return { error: null, value };
  }

  function commitHeight(raw: string) {
    const { value, error } = parseIntegerInput(raw, { label: 'Height', min: IMAGE_LIMITS.minDimension, max: IMAGE_PREPARATION_LIMITS.maxDimension });
    if (error || value === null) return { error: error ?? 'Invalid height.', value: null as number | null };
    setHeight(value); setHeightInput(String(value));
    if (locked) { const nW = Math.max(1, Math.round(value * ratio)); setWidth(nW); setWidthInput(String(nW)); }
    if (origH > 0) setScale(Math.round((value / origH) * 100));
    return { error: null, value };
  }

  /** A blank or unchanged field keeps the exact pixels instead of a rounded copy. */
  function commitPrintSize(raw: string, shown: string, commit: typeof commitWidth) {
    if (!raw.trim() || raw === shown) return;
    const size = Number(raw.replace(',', '.'));
    if (!(size > 0)) { setStatus(errorStatus('Enter a size above 0, such as 3.5.')); return; }
    const result = commit(String(Math.round((size / PRINT_UNITS[printUnit]) * dpi)));
    setStatus(result.error ? errorStatus(result.error) : null);
  }

  function onScaleChange(s: number) {
    setScale(s);
    if (origW > 0 && origH > 0) {
      const nW = Math.max(1, Math.round(origW * (s / 100)));
      const nH = Math.max(1, Math.round(origH * (s / 100)));
      setWidth(nW); setWidthInput(String(nW));
      setHeight(nH); setHeightInput(String(nH));
    }
    if (status?.type === 'error') setStatus(null);
  }

  async function resizeImage() {
    if (!preview || !file || loading) return;
    setPrepared(null); setStatus(null);
    const wr = parseIntegerInput(widthInput, {label:'Width',min:1,max:IMAGE_PREPARATION_LIMITS.maxDimension});
    const hr = parseIntegerInput(heightInput, {label:'Height',min:1,max:IMAGE_PREPARATION_LIMITS.maxDimension});
    if (wr.error || hr.error || wr.value === null || hr.value === null) { setStatus(errorStatus(wr.error ?? hr.error ?? 'Invalid dimensions.')); return; }
    const nW = wr.value, nH = hr.value;
    const optErr = validateImageProcessingOptions(nW, nH, quality);
    if (optErr) { setStatus(errorStatus(optErr)); return; }
    const parsed = Number(targetKb.trim());
    if (useTargetSize && targetKb.trim() && (!Number.isFinite(parsed) || parsed <= 0 || parsed*1000 > IMAGE_PREPARATION_LIMITS.outputBytes)) { setStatus(errorStatus('Enter a valid file-size limit (up to 20 MB).')); return; }
    const maxBytes = useTargetSize && targetKb.trim() ? Math.floor(parsed * 1000) : undefined;
    const controller = new AbortController(); job.current?.abort(); job.current = controller; setLoading(true);
    setWidth(nW); setHeight(nH);
    try {
      const result = await prepareImage(file, {format: outputFormat,width:nW,height:nH,fit:'stretch',maxBytes,quality:maxBytes && !workflowConfig?.quality ? .95 : quality/100,signal:controller.signal});
      const dataUrl = await asDataUrl(result.blob);
      if (controller.signal.aborted) return;
      setPrepared({ dataUrl, blob: result.blob, settingsKey, note: maxBytes ? `Under your limit of ${maxBytes / 1000} KB.` : `Prepared ${result.width} × ${result.height}px.` });
    } catch (e) {
      if (!controller.signal.aborted) setStatus(errorStatus(e instanceof Error ? e.message : 'Resize failed. Please try again.'));
    } finally { if (job.current === controller) { job.current = null; setLoading(false); } }
  }

  function reset() {
    job.current?.abort(); job.current = null; setLoading(false); setStatus(null); setFile(null); setPreview(''); setPrepared(null);
    setWidthInput(''); setHeightInput(''); setScale(100); onResultChange?.(null);
  }

  const outputSize = outputBlob?.size ?? 0;
  const inputSize = file?.size ?? 0;

  useEffect(() => {
    if (!onResultChange) return;
    if (!file || !outputBlob) { onResultChange(null); return; }
    onResultChange({
      title: `${tool.name} output ready`,
      inputSizeBytes: file.size, outputSizeBytes: outputBlob.size,
      inputDimensions: `${origW}x${origH}`, outputDimensions: `${width}x${height}`,
      percentSaved: ((file.size - outputBlob.size) / file.size) * 100,
      outputFormat, modeLabel: 'Dimension resize',
      targetLabel: `${width}x${height}px`, statusLabel: 'Output ready', outputCount: 1,
    });
  }, [file, outputBlob, onResultChange, origH, origW, outputFormat, tool.name, width, height]);

  // ── UPLOAD STATE ──────────────────────────────────────────────────
  if (!file) {
    return (
      <div className="min-w-0 w-full max-w-full">
        <DropZone
          accept="image/png,image/jpeg,image/webp"
          imageValidation="tool"
          maxSize={IMAGE_PREPARATION_LIMITS.inputBytes}
          onFiles={onFiles}
          sublabel="JPG, PNG or WebP"
          icon={<FileImage className="h-5 w-5" />}
        />
        {loading && <p role="status" className="mt-2 text-sm">Opening your photo…</p>}
        {status && <div className="mt-3"><StatusBadge type={status.type}>{status.message}</StatusBadge></div>}
      </div>
    );
  }

  // ── WORKING STATE ─────────────────────────────────────────────────
  return (
    <div className="min-w-0 w-full max-w-full">
      <div className="grid min-w-0 gap-5 lg:grid-cols-[1fr_340px]">

        {/* ════════════════════════════════════════════════════════
            LEFT — Before / After preview
            ════════════════════════════════════════════════════════ */}
        <div className="min-w-0 space-y-4 order-2 lg:order-1">
          <div className="grid grid-cols-2 gap-3">

            {/* BEFORE */}
            <div className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between px-3 py-2 border-b border-slate-100 dark:border-slate-800">
                <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Original</span>
                <span className="text-xs font-bold text-slate-700 tabular-nums dark:text-slate-300">{formatBytes(inputSize)}</span>
              </div>
              <PreviewPanel
                title="Original"
                src={preview}
                alt="Original"
                emptyLabel="Original"
                onCrop={loading ? undefined : (croppedBlob, croppedDataUrl) => {
                  if (job.current) return;
                  setPrepared(null);
                  const croppedFile = new File([croppedBlob], file.name, { type: croppedBlob.type });
                  setFile(croppedFile);
                  setPreview(croppedDataUrl);
                  const img = new Image();
                  img.onload = () => {
                    setOrigW(img.width);
                    setOrigH(img.height);
                    setWidth(img.width);
                    setHeight(img.height);
                    setWidthInput(String(img.width));
                    setHeightInput(String(img.height));
                    setScale(100);
                  };
                  img.src = croppedDataUrl;
                }}
              />
              <div className="px-3 py-2.5 space-y-1 border-t border-slate-50">
                <StatRow label="Dimensions" value={`${origW} × ${origH}px`} />
                <StatRow label="Format" value={file.type.replace('image/', '').toUpperCase()} />
              </div>
            </div>

            {/* AFTER */}
            <div className={`min-w-0 overflow-hidden rounded-2xl border shadow-sm transition-all ${
              outputBlob ? 'border-indigo-200 bg-indigo-50/30 dark:border-indigo-800 dark:bg-indigo-950/40' : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
            }`}>
              <div className="flex items-center justify-between px-3 py-2 border-b border-slate-100 dark:border-slate-800">
                <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Resized</span>
                {outputSize > 0 ? (
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-indigo-700 tabular-nums dark:text-indigo-300">{formatBytes(outputSize)}</span>
                    <span className="text-[10px] font-bold text-indigo-600 bg-indigo-100 px-1.5 py-0.5 rounded-full dark:text-indigo-400 dark:bg-indigo-950/40">
                      {formatPercentChange(outputSize, inputSize)}
                    </span>
                  </div>
                ) : (
                  <span className="text-[10px] text-slate-400 italic">not yet</span>
                )}
              </div>
              {output ? (
                <>
                  <PreviewPanel title="Resized" src={output} alt="Resized" emptyLabel="" />
                  <div className="px-3 py-2.5 space-y-1 border-t border-slate-50">
                    <StatRow label="Dimensions" value={`${width} × ${height}px`} highlight />
                    <StatRow label="Format" value={outputFormat.replace('jpeg', 'jpg').toUpperCase()} />
                  </div>
                </>
              ) : (
                <div className="flex flex-col items-center justify-center py-10 text-center px-4">
                  {loading ? (
                    <>
                      <div className="h-8 w-8 rounded-full border-[3px] border-indigo-200 border-t-indigo-600 animate-spin mb-3 dark:border-indigo-800" />
                      <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">Resizing…</p>
                    </>
                  ) : (
                    <>
                      <div className="h-12 w-12 rounded-full bg-slate-100 flex items-center justify-center mb-3 dark:bg-slate-800">
                        <Zap className="h-5 w-5 text-slate-300" />
                      </div>
                      <p className="text-xs font-semibold text-slate-400">Press <span className="text-indigo-600 dark:text-indigo-400">Resize</span> to preview</p>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Result bar */}
          {outputBlob && (
            <div ref={resultRef} className="scroll-mt-24 rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-50 to-indigo-50 p-4 shadow-sm dark:border-indigo-800 dark:from-indigo-950/40 dark:to-indigo-950/40">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-6 flex-wrap">
                  <div className="text-center">
                    <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide mb-0.5">Original</p>
                    <p className="text-lg font-bold text-slate-700 tabular-nums leading-none dark:text-slate-300">{origW} × {origH}px</p>
                  </div>
                  <div className="text-slate-300 font-light text-xl">→</div>
                  <div className="text-center">
                    <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide mb-0.5">Resized</p>
                    <p className="text-lg font-bold text-indigo-600 tabular-nums leading-none dark:text-indigo-400">{width} × {height}px</p>
                  </div>
                  <div className="text-center">
                    <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide mb-0.5">File size</p>
                    <p className="text-lg font-bold text-indigo-600 leading-none dark:text-indigo-400">{formatBytes(outputSize)}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => triggerDownload(outputBlob, sanitizeDownloadFilename(`${tool.id}-${width}x${height}.${outputFormat === 'jpeg' ? 'jpg' : outputFormat}`, `resized.jpg`))}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white shadow-md shadow-indigo-200 hover:bg-indigo-700 transition-all"
                >
                  <Download className="h-4 w-4" />
                  Download
                </button>
              </div>
              {sizeNote && (
                <p className="mt-2.5 flex items-center gap-1.5 text-[11px] text-indigo-700 dark:text-indigo-300">
                  <Sparkles className="h-3 w-3 shrink-0" />
                  {sizeNote}
                </p>
              )}
              {outputSize > inputSize && (
                <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 flex items-start gap-2 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
                  <span className="text-sm shrink-0">⚠️</span>
                  <div>
                    <strong className="font-bold">Bigger file:</strong> The resized image file size ({formatBytes(outputSize)}) is larger than the original image ({formatBytes(inputSize)}).
                    <p className="mt-1 opacity-90">For a smaller file, choose JPG, a smaller size or a lower quality.</p>
                  </div>
                </div>
              )}
            </div>
          )}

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
                  onClick={() => setOutputFormat(f)}
                  className={`flex-1 rounded-xl py-2.5 text-xs font-bold uppercase transition-all ${
                    outputFormat === f
                      ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-200'
                      : 'border border-slate-200 text-slate-500 hover:border-indigo-200 hover:text-indigo-600 bg-slate-50 dark:border-slate-800 dark:text-slate-400 dark:bg-slate-950/40 dark:hover:text-indigo-400'
                  }`}
                >
                  {f === 'jpeg' ? 'JPG' : f.toUpperCase()}
                </button>
              ))}
            </div>
          </div>

          {/* ── Dimensions ── */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-3 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Dimensions</label>
              <button
                type="button"
                onClick={() => setLocked((l) => !l)}
                title={locked ? 'Aspect ratio locked' : 'Aspect ratio unlocked'}
                className={`flex items-center gap-1.5 rounded-lg px-2 py-1 text-[10px] font-bold transition-all ${
                  locked
                    ? 'bg-indigo-50 text-indigo-600 border border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-400 dark:border-indigo-800'
                    : 'bg-slate-100 text-slate-500 border border-slate-200 hover:border-indigo-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-800'
                }`}
              >
                {locked ? <Link2 className="h-3 w-3" /> : <Link2Off className="h-3 w-3" />}
                {locked ? 'Ratio locked' : 'Ratio free'}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] font-semibold text-slate-500 block mb-1 dark:text-slate-400">Width (px)</label>
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  aria-label="Output width in pixels"
                  value={widthInput}
                  onChange={(e) => { setWidthInput(e.target.value); if (status?.type === 'error') setStatus(null); }}
                  onBlur={() => {
                    if (!widthInput.trim()) {
                      // blank = keep original
                      setWidthInput(String(origW));
                      setWidth(origW);
                      if (locked) { setHeight(origH); setHeightInput(String(origH)); }
                      setScale(100);
                      setStatus(null);
                      return;
                    }
                    const r = commitWidth(widthInput);
                    if (r.error) setStatus(errorStatus(r.error)); else setStatus(null);
                  }}
                  className="tv-input font-bold text-slate-800 text-center dark:text-slate-200"
                  placeholder={String(origW)}
                />
              </div>
              <div>
                <label className="text-[10px] font-semibold text-slate-500 block mb-1 dark:text-slate-400">Height (px)</label>
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  aria-label="Output height in pixels"
                  value={heightInput}
                  onChange={(e) => { setHeightInput(e.target.value); if (status?.type === 'error') setStatus(null); }}
                  onBlur={() => {
                    if (!heightInput.trim()) {
                      // blank = keep original
                      setHeightInput(String(origH));
                      setHeight(origH);
                      if (locked) { setWidth(origW); setWidthInput(String(origW)); }
                      setScale(100);
                      setStatus(null);
                      return;
                    }
                    const r = commitHeight(heightInput);
                    if (r.error) setStatus(errorStatus(r.error)); else setStatus(null);
                  }}
                  className="tv-input font-bold text-slate-800 text-center dark:text-slate-200"
                  placeholder={String(origH)}
                />
              </div>
            </div>
            <p className="text-[10px] text-slate-400 leading-snug">Leave one empty to keep the shape.</p>

            <details className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
              <summary className="cursor-pointer text-xs font-semibold text-slate-700 dark:text-slate-200">Set the size in cm, mm or inches</summary>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {([['Width', width, commitWidth], ['Height', height, commitHeight]] as const).map(([label, pixels, commit]) => {
                  const shown = String(Number(((pixels / dpi) * PRINT_UNITS[printUnit]).toFixed(2)));
                  return (
                    <label key={label} className="block text-xs text-slate-600 dark:text-slate-300">
                      {label} ({printUnit})
                      <input key={`${pixels}-${dpi}-${printUnit}`} type="text" inputMode="decimal" defaultValue={shown} onBlur={(event) => commitPrintSize(event.target.value, shown, commit)} className="tv-input mt-1 text-center font-bold" />
                    </label>
                  );
                })}
                <label className="block text-xs text-slate-600 dark:text-slate-300">
                  Unit
                  <select value={printUnit} onChange={(event) => setPrintUnit(event.target.value as PrintUnit)} className="tv-input mt-1">
                    {Object.keys(PRINT_UNITS).map((unit) => <option key={unit}>{unit}</option>)}
                  </select>
                </label>
                <label className="block text-xs text-slate-600 dark:text-slate-300">
                  Print quality
                  <select value={dpi} onChange={(event) => setDpi(Number(event.target.value))} className="tv-input mt-1">
                    {[72, 96, 150, 200, 300, 600].map((value) => <option key={value} value={value}>{value} DPI</option>)}
                  </select>
                </label>
              </div>
              <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">
                {width} × {height} pixels at {dpi} DPI. To set both sides yourself, press “Ratio locked” first. Crop the photo to the right shape before that, or it will look stretched.
              </p>
            </details>

            {/* Scale % presets */}
            <div>
              <label className="text-[10px] font-semibold text-slate-500 block mb-1.5 dark:text-slate-400">Or make it smaller or bigger</label>
              <div className="flex gap-1.5">
                {SCALE_PRESETS.map((p) => (
                  <button
                    key={p.value}
                    type="button"
                    onClick={() => onScaleChange(p.value)}
                    className={`flex-1 rounded-xl py-2 text-xs font-bold transition-all ${
                      scale === p.value
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'border border-slate-200 bg-slate-50 text-slate-600 hover:border-indigo-200 hover:text-indigo-600 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-400 dark:hover:text-indigo-400'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Any size slider */}
            <div>
              <div className="flex justify-between items-center mb-1.5">
                <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">Any size</span>
                <span className="text-xs font-bold text-indigo-600 tabular-nums bg-indigo-50 px-2 py-0.5 rounded-lg dark:text-indigo-400 dark:bg-indigo-950/40">{scale}%</span>
              </div>
              <input aria-label="Any size"
                type="range" min={5} max={200} value={scale}
                onChange={(e) => onScaleChange(Number(e.target.value))}
                className="w-full accent-indigo-600 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-slate-400 mt-0.5 font-medium">
                <span>5%</span><span>100% (original)</span><span>200%</span>
              </div>
            </div>
          </div>

          {/* ── Quality / Target Size ── */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-3 dark:border-slate-800 dark:bg-slate-900">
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

            {!useTargetSize ? (
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">Quality</span>
                  <span className="text-sm font-bold text-indigo-600 tabular-nums bg-indigo-50 px-2 py-0.5 rounded-lg dark:text-indigo-400 dark:bg-indigo-950/40">{quality}%</span>
                </div>
                <input aria-label="Quality"
                  type="range" min={10} max={100} value={quality}
                  onChange={(e) => { setQuality(Number(e.target.value)); if (status?.type === 'error') setStatus(null); }}
                  className="w-full accent-indigo-600 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-slate-400 font-medium">
                  <span>Smaller file</span><span>Best quality</span>
                </div>
              </div>
            ) : (
              <div className="space-y-2.5">
                <div className="grid grid-cols-2 gap-2">
                  {SIZE_PRESETS.map((p) => (
                    <button
                      key={p.value}
                      type="button"
                      onClick={() => { setTargetKb(p.value); if (status?.type === 'error') setStatus(null); }}
                      className={`relative rounded-xl border py-2.5 text-xs font-bold transition-all ${
                        targetKb === p.value
                          ? 'border-indigo-600 bg-indigo-600 text-white shadow-sm shadow-indigo-200'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-indigo-300 hover:text-indigo-700 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-300 dark:hover:text-indigo-300'
                      }`}
                    >
                      {p.label}
                      {'recommended' in p && p.recommended && targetKb !== p.value && (
                        <span className="absolute -top-1.5 -right-1 bg-amber-400 text-[7px] font-bold text-white px-1 rounded-full leading-4">BEST</span>
                      )}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text" inputMode="decimal" aria-label="Maximum file size in KB" value={targetKb}
                    onChange={(e) => { setTargetKb(e.target.value); if (status?.type === 'error') setStatus(null); }}
                    placeholder="Custom KB…"
                    className="tv-input flex-1 text-sm font-bold text-indigo-700 dark:text-indigo-300"
                  />
                  <span className="shrink-0 rounded-xl border border-slate-200 bg-slate-100 px-3 py-2.5 text-xs font-bold text-slate-500 select-none dark:border-slate-800 dark:bg-slate-800 dark:text-slate-400">KB</span>
                </div>
              </div>
            )}
          </div>

          {/* ── Primary action ── */}
          <button
            type="button"
            onClick={resizeImage}
            disabled={loading}
            className="tv-main-action w-full flex items-center justify-center gap-2.5 rounded-2xl bg-indigo-600 px-6 py-4 text-sm font-bold text-white shadow-lg shadow-indigo-200 hover:bg-indigo-700 hover:shadow-xl active:scale-[0.97] transition-all disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {loading ? (
              <>
                <div className="h-4 w-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
                Resizing…
              </>
            ) : (
              <>
                <Zap className="h-4 w-4" />
                Resize Image
              </>
            )}
          </button>

          {/* ── Secondary actions ── */}
          <div className="flex gap-2">
            {outputBlob && (
              <button
                type="button"
                onClick={() => triggerDownload(outputBlob, sanitizeDownloadFilename(`${tool.id}-${width}x${height}.${outputFormat === 'jpeg' ? 'jpg' : outputFormat}`, `resized.jpg`))}
                className="flex-1 flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:border-indigo-300 hover:text-indigo-700 transition-all shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:text-indigo-300"
              >
                <Download className="h-3.5 w-3.5" />
                Download
              </button>
            )}
            <button
              type="button"
              onClick={reset}
              className="flex-1 flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-500 hover:text-rose-600 hover:border-rose-200 transition-all shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:text-rose-400"
            >
              <RefreshCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          </div>

          {/* AI preset badge */}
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
