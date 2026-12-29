'use client';

import { useRevealResult } from '@/lib/hooks/useRevealResult';
import { useState, useCallback, useRef } from 'react';
import { ZoomIn, Download, AlertCircle, Loader2 } from 'lucide-react';
import { DropZone } from '@/components/tools/shared/DropZone';
import { PreviewPanel } from '@/components/tools/shared/PreviewPanel';
import { ActionBtn } from '@/components/tools/shared/ActionBtn';
import { useToast } from '@/lib/hooks/useToast';
import { triggerDownload, formatBytes } from '@/lib/tool-utils';
import { trackUpload, trackDownload, trackSuccess, trackError } from '@/lib/analytics/tool-events';
import type { ToolRendererProps } from '@/components/tools/registry-types';

type ScaleFactor = 2 | 3 | 4;
type OutputFormat = 'image/png' | 'image/jpeg' | 'image/webp';

/**
 * Applies a subtle unsharp mask sharpening filter on canvas pixels to crisp up edges.
 */
function applyUnsharpMask(ctx: CanvasRenderingContext2D, width: number, height: number, strength: number) {
  if (strength <= 0) return;
  try {
    const imgData = ctx.getImageData(0, 0, width, height);
    const data = imgData.data;
    // Simple 3x3 sharpening kernel
    const copy = new Uint8ClampedArray(data);
    const amount = (strength / 100) * 0.4; // Map slider 0-100 to 0-0.4 amount

    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const i = (y * width + x) * 4;
        for (let c = 0; c < 3; c++) {
          const center = copy[i + c];
          const top = copy[((y - 1) * width + x) * 4 + c];
          const bottom = copy[((y + 1) * width + x) * 4 + c];
          const left = copy[(y * width + (x - 1)) * 4 + c];
          const right = copy[(y * width + (x + 1)) * 4 + c];

          const sharpened = center * 5 - top - bottom - left - right;
          data[i + c] = Math.min(255, Math.max(0, center + (sharpened - center) * amount));
        }
      }
    }
    ctx.putImageData(imgData, 0, 0);
  } catch {
    // Ignore pixel manipulation errors for cross-origin or canvas limits
  }
}

/**
 * High-quality resampler supporting stepped, standard, and nearest neighbor upscaling.
 */
function upscaleWithCanvas(
  src: HTMLImageElement,
  targetW: number,
  targetH: number,
  format: OutputFormat,
  quality: number,
  scalingMode: 'stepped' | 'nearest' | 'standard',
  sharpenStrength: number,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    let currentCanvas = document.createElement('canvas');

    if (scalingMode === 'nearest') {
      currentCanvas.width = targetW;
      currentCanvas.height = targetH;
      const ctx = currentCanvas.getContext('2d')!;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(src, 0, 0, targetW, targetH);
    } else if (scalingMode === 'standard') {
      currentCanvas.width = targetW;
      currentCanvas.height = targetH;
      const ctx = currentCanvas.getContext('2d')!;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(src, 0, 0, targetW, targetH);
    } else {
      // Stepped Bilinear (default)
      const steps = Math.ceil(Math.log2(targetW / src.naturalWidth));
      let currentW = src.naturalWidth;
      let currentH = src.naturalHeight;
      currentCanvas.width = currentW;
      currentCanvas.height = currentH;
      const initCtx = currentCanvas.getContext('2d')!;
      initCtx.drawImage(src, 0, 0, currentW, currentH);

      for (let step = 0; step < Math.max(steps, 1); step++) {
        const stepW = step === steps - 1 ? targetW : Math.min(currentW * 2, targetW);
        const stepH = step === steps - 1 ? targetH : Math.min(currentH * 2, targetH);

        const nextCanvas = document.createElement('canvas');
        nextCanvas.width = stepW;
        nextCanvas.height = stepH;
        const ctx = nextCanvas.getContext('2d')!;
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(currentCanvas, 0, 0, stepW, stepH);

        currentCanvas = nextCanvas;
        currentW = stepW;
        currentH = stepH;
      }
    }

    // Apply sharpening pass to final canvas (disabled for nearest neighbor to preserve crisp edges)
    const finalCtx = currentCanvas.getContext('2d');
    if (finalCtx && scalingMode !== 'nearest' && sharpenStrength > 0) {
      applyUnsharpMask(finalCtx, currentCanvas.width, currentCanvas.height, sharpenStrength);
    }

    currentCanvas.toBlob(
      (blob) => {
        if (!blob) { reject(new Error('Export failed')); return; }
        resolve(blob);
      },
      format,
      quality,
    );
  });
}

export default function ImageUpscaler({ tool }: ToolRendererProps) {
  const { success, error: toastError } = useToast();

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageSrc, setImageSrc] = useState('');
  const [naturalW, setNaturalW] = useState(0);
  const [naturalH, setNaturalH] = useState(0);

  const [scale, setScale] = useState<ScaleFactor>(2);
  const [format, setFormat] = useState<OutputFormat>('image/jpeg');
  const [quality, setQuality] = useState(0.85);
  const [scalingMode, setScalingMode] = useState<'stepped' | 'nearest' | 'standard'>('stepped');
  const [sharpenStrength, setSharpenStrength] = useState(25);

  const [isProcessing, setIsProcessing] = useState(false);
  const [previewSrc, setPreviewSrc] = useState('');
  const outputRef = useRef<Blob | null>(null);
  const resultRef = useRevealResult(previewSrc);
  const [outputSize, setOutputSize] = useState(0);


  const handleFiles = useCallback((files: File[]) => {
    if (!files.length) return;
    const file = files[0];
    setImageFile(file);
    setPreviewSrc('');
    setOutputSize(0);
    trackUpload(tool.id, file.name, file.size);

    // Auto-detect format to optimize size
    if (file.type === 'image/png') {
      setFormat('image/png');
    } else if (file.type === 'image/webp') {
      setFormat('image/webp');
    } else {
      setFormat('image/jpeg');
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const src = e.target?.result as string;
      setImageSrc(src);
      const img = new Image();
      img.onload = () => {
        setNaturalW(img.naturalWidth);
        setNaturalH(img.naturalHeight);
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  }, [tool.id]);

  const upscale = useCallback(async () => {
    if (!imageFile || !imageSrc) return;
    setIsProcessing(true);
    try {
      const img = new Image();
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Image load failed'));
        img.src = imageSrc;
      });

      const targetW = naturalW * scale;
      const targetH = naturalH * scale;

      // Warn for very large outputs
      if (targetW > 8000 || targetH > 8000) {
        toastError('Output dimensions exceed 8000px — reduce scale or use a smaller image.');
        setIsProcessing(false);
        return;
      }

      const blob = await upscaleWithCanvas(img, targetW, targetH, format, quality, scalingMode, sharpenStrength);
      setOutputSize(blob.size);
      outputRef.current = blob;

      const previewUrl = URL.createObjectURL(blob);
      setPreviewSrc(previewUrl);

      trackSuccess(tool.id);
      success(`Upscaled to ${targetW}×${targetH}px!`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Upscale failed';
      toastError(msg);
      trackError(tool.id, msg);
    } finally {
      setIsProcessing(false);
    }
  }, [imageFile, imageSrc, naturalW, naturalH, scale, format, quality, scalingMode, sharpenStrength, tool.id, success, toastError]);

  const outputW = naturalW * scale;
  const outputH = naturalH * scale;

  const reset = () => {
    setImageFile(null);
    setImageSrc('');
    setNaturalW(0);
    setNaturalH(0);
    setPreviewSrc('');
    setOutputSize(0);
    setScalingMode('stepped');
    setSharpenStrength(25);
  };

  // ── UPLOAD STATE ──────────────────────────────────────────────────
  if (!imageFile) {
    return (
      <div className="min-w-0 w-full max-w-full">
        <DropZone
          accept={['image/jpeg', 'image/png', 'image/webp']}
          multiple={false}
          onFiles={handleFiles}
          sublabel="JPG, PNG or WebP"
          maxSize={30 * 1024 * 1024}
          icon={<ZoomIn className="h-5 w-5" />}
        />
      </div>
    );
  }

  // ── WORKING STATE ─────────────────────────────────────────────────
  return (
    <div className="min-w-0 w-full max-w-full">
      <div className="grid min-w-0 gap-5 lg:grid-cols-[1fr_340px]">
        {/* LEFT COLUMN — Previews */}
        <div className="min-w-0 space-y-4 order-2 lg:order-1">
          <div className="grid grid-cols-2 gap-3">
            {/* ORIGINAL */}
            <div className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs">
              <div className="flex items-center justify-between px-3 py-2 border-b border-slate-100 dark:border-slate-800/60">
                <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Original</span>
                <span className="text-xs font-bold text-slate-700 dark:text-slate-350 tabular-nums">{formatBytes(imageFile.size)}</span>
              </div>
              <PreviewPanel
                title="Original"
                src={imageSrc}
                alt="Original"
                emptyLabel="Original"
                onCrop={(croppedBlob, croppedDataUrl) => {
                  const croppedFile = new File([croppedBlob], imageFile.name, { type: croppedBlob.type });
                  setImageFile(croppedFile);
                  setImageSrc(croppedDataUrl);
                  setPreviewSrc('');
                  const img = new Image();
                  img.onload = () => {
                    setNaturalW(img.width);
                    setNaturalH(img.height);
                  };
                  img.src = croppedDataUrl;
                }}
              />
              <div className="px-3 py-2.5 space-y-1">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-400 font-semibold">Dimensions</span>
                  <span className="font-bold text-slate-700 dark:text-slate-300">{naturalW} × {naturalH}px</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-400 font-semibold">Format</span>
                  <span className="font-bold text-slate-700 dark:text-slate-300">{imageFile.type.split('/')[1]?.toUpperCase() || 'IMG'}</span>
                </div>
              </div>
            </div>

            {/* UPSCALED */}
            <div className={`min-w-0 overflow-hidden rounded-2xl border shadow-xs transition-all ${
              previewSrc ? 'border-emerald-250 dark:border-emerald-950 bg-emerald-50/5 dark:bg-emerald-950/5' : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
            }`}>
              <div className="flex items-center justify-between px-3 py-2 border-b border-slate-100 dark:border-slate-800/60">
                <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Upscaled</span>
                {previewSrc ? (
                  <span className="text-xs font-bold text-emerald-700 dark:text-emerald-450 tabular-nums">{formatBytes(outputSize)}</span>
                ) : (
                  <span className="text-[10px] text-slate-400 italic">not yet</span>
                )}
              </div>
              {isProcessing ? (
                <div className="flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-4 h-64 border-b border-slate-100 dark:border-slate-800/60">
                  <div className="flex flex-col items-center justify-center gap-2">
                    <Loader2 className="h-8 w-8 text-indigo-650 animate-spin dark:text-indigo-400" />
                    <span className="text-xs text-slate-500 dark:text-slate-400">Making it bigger…</span>
                  </div>
                </div>
              ) : (
                <PreviewPanel
                  title="Upscaled"
                  src={previewSrc || undefined}
                  alt="Upscaled"
                  emptyLabel="Click Upscale to preview"
                />
              )}
              <div className="px-3 py-2.5 space-y-1">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-400 font-semibold">Dimensions</span>
                  <span className="font-bold text-slate-700 dark:text-slate-300">{outputW} × {outputH}px</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-400 font-semibold">Format</span>
                  <span className="font-bold text-slate-700 dark:text-slate-300">{format.split('/')[1]?.toUpperCase()}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Download Action button */}
          {previewSrc && !isProcessing && (
            <div ref={resultRef} className="scroll-mt-24 rounded-2xl border border-indigo-100 dark:border-indigo-900 bg-white dark:bg-slate-900 p-4 space-y-3 shadow-xs">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-550 dark:text-slate-400 font-semibold">Your photo is ready</h3>
              <div className="flex flex-wrap items-center gap-2.5">
                <ActionBtn
                  onClick={() => {
                    const ext = format === 'image/png' ? 'png' : format === 'image/webp' ? 'webp' : 'jpg';
                    const filename = (imageFile.name.replace(/\.[^.]+$/, '') ?? 'upscaled') + `_${scale}x.` + ext;
                    if (outputRef.current) triggerDownload(outputRef.current, filename);
                    trackDownload(tool.id, filename, outputSize);
                  }}
                  variant="primary"
                  size="md"
                  icon={<Download className="h-4 w-4" />}
                >
                  Download Image
                </ActionBtn>
              </div>
            </div>
          )}
        </div>

        {/* RIGHT COLUMN — Settings & Actions */}
        <div className="min-w-0 space-y-4 order-1 lg:order-2">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-4 shadow-xs">
            <div className="flex items-center justify-between pb-1 border-b border-slate-100 dark:border-slate-800/60">
              <h2 className="text-sm font-bold text-slate-800 dark:text-white">Options</h2>
              <button
                type="button"
                onClick={reset}
                className="text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-red-500 cursor-pointer"
              >
                Reset
              </button>
            </div>

            {/* How much bigger Preset pills */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">How much bigger</label>
              <div className="grid grid-cols-3 gap-2">
                {([2, 3, 4] as ScaleFactor[]).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => { setScale(s); setPreviewSrc(''); }}
                    className={`rounded-xl border p-2.5 text-center transition-all cursor-pointer ${
                      scale === s
                        ? 'border-indigo-600 bg-indigo-50/50 dark:bg-indigo-950/20 text-indigo-750 dark:text-indigo-400 font-bold'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:border-indigo-300'
                    }`}
                  >
                    <span className="block text-base font-bold">{s}×</span>
                    <span className="block text-[9px] text-slate-500 mt-0.5 dark:text-slate-400">{naturalW * s}px</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Output format pills */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Format</label>
              <div className="grid grid-cols-3 gap-2">
                {([
                  { value: 'image/png' as OutputFormat, label: 'PNG' },
                  { value: 'image/jpeg' as OutputFormat, label: 'JPG' },
                  { value: 'image/webp' as OutputFormat, label: 'WebP' },
                ] as const).map((f) => (
                  <button
                    key={f.value}
                    type="button"
                    onClick={() => { setFormat(f.value); setPreviewSrc(''); }}
                    className={`rounded-xl border p-2 text-center transition-all text-xs cursor-pointer ${
                      format === f.value
                        ? 'border-indigo-600 bg-indigo-50/50 dark:bg-indigo-950/20 text-indigo-750 dark:text-indigo-400 font-bold'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:border-indigo-300'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Look */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Look</label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { value: 'stepped', label: 'Stepped (Smooth)' },
                  { value: 'nearest', label: 'Nearest (Pixel Art)' },
                  { value: 'standard', label: 'Bilinear (Fast)' },
                ].map((mode) => (
                  <button
                    key={mode.value}
                    type="button"
                    onClick={() => { setScalingMode(mode.value as any); setPreviewSrc(''); }}
                    className={`rounded-xl border p-1.5 text-center transition-all text-[10px] leading-tight cursor-pointer flex flex-col items-center justify-center min-h-[44px] ${
                      scalingMode === mode.value
                        ? 'border-indigo-600 bg-indigo-50/50 dark:bg-indigo-950/20 text-indigo-750 dark:text-indigo-400 font-bold'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:border-indigo-300'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Sharpen Slider */}
            {scalingMode !== 'nearest' && (
              <div className="space-y-1.5">
                <div className="flex justify-between items-center text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  <span>Sharpen</span>
                  <span className="text-slate-600 dark:text-slate-350">{sharpenStrength}%</span>
                </div>
                <input aria-label="Sharpen"
                  type="range" min={0} max={100} step={5}
                  value={sharpenStrength}
                  onChange={(e) => { setSharpenStrength(parseInt(e.target.value)); setPreviewSrc(''); }}
                  className="w-full accent-indigo-600"
                />
              </div>
            )}

            {/* Quality Slider for JPEG / WebP */}
            {(format === 'image/jpeg' || format === 'image/webp') && (
              <div className="space-y-1.5">
                <div className="flex justify-between items-center text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  <span>Quality</span>
                  <span className="text-slate-600 dark:text-slate-350">{Math.round(quality * 100)}%</span>
                </div>
                <input aria-label="Quality"
                  type="range" min={0.5} max={1} step={0.01}
                  value={quality}
                  onChange={(e) => { setQuality(parseFloat(e.target.value)); setPreviewSrc(''); }}
                  className="w-full accent-indigo-600"
                />
              </div>
            )}

            {/* Processing Large Output Alert */}
            {outputW > 4000 && (
              <div className="flex items-start gap-2 rounded-xl bg-amber-50/50 dark:bg-amber-950/10 border border-amber-200 dark:border-amber-900/50 p-2.5">
                <AlertCircle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                <p className="text-[11px] text-amber-700 dark:text-amber-400 font-semibold leading-relaxed">
                  Large {outputW}×{outputH}px output. Upscaling may take several seconds.
                </p>
              </div>
            )}

            <ActionBtn
              onClick={upscale}
              disabled={isProcessing}
              loading={isProcessing}
              size="md"
              icon={<ZoomIn className="h-4 w-4" />}
            >
              {isProcessing ? 'Making it bigger…' : 'Upscale Image'}
            </ActionBtn>
          </div>
        </div>
      </div>
    </div>
  );
}
