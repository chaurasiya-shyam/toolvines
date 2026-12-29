'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import { Download, Trash2, Eye, Paintbrush, Pipette, Sparkles } from 'lucide-react';
import { DropZone } from '@/components/tools/shared/DropZone';
import { ActionBtn } from '@/components/tools/shared/ActionBtn';
import { useToast } from '@/lib/hooks/useToast';
import { exportOutputFile } from '@/lib/tool-utils';
import { trackUpload, trackDownload, trackSuccess, trackError } from '@/lib/analytics/tool-events';
import type { ToolRendererProps } from '@/components/tools/registry-types';
import { StickyActionBar } from '@/components/tools/shared/StickyActionBar';

interface ReplacementBackground {
  type: 'transparent' | 'color' | 'image' | 'blur';
  color: string;
  gradient?: string;
  imageSrc?: string;
}

export default function ImageBackgroundRemover({ tool }: ToolRendererProps) {
  const { success, error: toastError, info } = useToast();

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageSrc, setImageSrc] = useState<string>('');
  const [naturalWidth, setNaturalWidth] = useState<number>(0);
  const [naturalHeight, setNaturalHeight] = useState<number>(0);

  // Background removal options
  const [chromaColor, setChromaColor] = useState<string>('#ffffff');
  const [similarity, setSimilarity] = useState<number>(30); // color threshold
  const [feather, setFeather] = useState<number>(2); // edge refinement

  // Background replacement
  const [bgType, setBgType] = useState<'transparent' | 'color' | 'image' | 'blur'>('transparent');
  const [replaceColor, setReplaceColor] = useState<string>('#147a5c');
  const [customBgSrc, setCustomBgSrc] = useState<string>('');
  const [customBgFile, setCustomBgFile] = useState<File | null>(null);
  const [outputFormat, setOutputFormat] = useState<string>('image/png');


  // Eyedropper mode
  const [eyedropperActive, setEyedropperActive] = useState<boolean>(false);

  // Compare mode before/after slider ratio
  const [compareRatio, setCompareRatio] = useState<number>(50); // percentage (0-100)
  const [isComparing, setIsComparing] = useState<boolean>(false);

  // Preview sources
  const [previewSrc, setPreviewSrc] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const displayImageRef = useRef<HTMLImageElement | null>(null);

  const handleFilesSelected = (files: File[]) => {
    if (files.length === 0) return;
    const file = files[0];
    setImageFile(file);
    trackUpload(tool.id, file.name, file.size);

    const reader = new FileReader();
    reader.onload = (e) => {
      setImageSrc(e.target?.result as string);
      setPreviewSrc('');
      setEyedropperActive(false);
    };
    reader.readAsDataURL(file);
  };

  const handleCustomBgSelected = (files: File[]) => {
    if (files.length === 0) return;
    const file = files[0];
    setCustomBgFile(file);

    const reader = new FileReader();
    reader.onload = (e) => {
      setCustomBgSrc(e.target?.result as string);
      success('Background replacement image uploaded.');
    };
    reader.readAsDataURL(file);
  };

  const handleClearImage = () => {
    setImageFile(null);
    setImageSrc('');
    setNaturalWidth(0);
    setNaturalHeight(0);
    setPreviewSrc('');
    setCustomBgSrc('');
    setCustomBgFile(null);
    info('Cleared.');
  };

  const handleImageLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    setNaturalWidth(img.naturalWidth);
    setNaturalHeight(img.naturalHeight);
  };

  // Convert hex color to rgb array
  const hexToRgb = (hex: string) => {
    const clean = hex.replace('#', '');
    const num = parseInt(clean, 16);
    return [
      (num >> 16) & 255,
      (num >> 8) & 255,
      num & 255
    ];
  };

  // Process pixel data to extract color keys and replace background
  const processImageBackground = useCallback((): Promise<Blob | null> => {
    return new Promise((resolve) => {
      if (!imageSrc) {
        resolve(null);
        return;
      }

      const img = new Image();
      img.onload = async () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }

        const w = img.naturalWidth;
        const h = img.naturalHeight;
        canvas.width = w;
        canvas.height = h;

        // Draw original base image first to sample from
        ctx.drawImage(img, 0, 0);

        const imgData = ctx.getImageData(0, 0, w, h);
        const data = imgData.data;

        // Target color to isolate
        const [targetR, targetG, targetB] = hexToRgb(chromaColor);
        const tolerance = similarity * 2.5; // Scale tolerance coordinate
        const featherWidth = feather * 6;

        // Iterate pixel indices
        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];

          // Compute Euclidean color distance
          const dist = Math.sqrt(
            Math.pow(r - targetR, 2) +
            Math.pow(g - targetG, 2) +
            Math.pow(b - targetB, 2)
          );

          if (dist < tolerance) {
            // Apply transparency mapping
            data[i + 3] = 0; // Alpha
          } else if (featherWidth > 0 && dist < tolerance + featherWidth) {
            // Smooth edge alpha transition
            const alphaFactor = (dist - tolerance) / featherWidth;
            data[i + 3] = Math.round(data[i + 3] * alphaFactor);
          }
        }

        // Put modified transparent buffer back
        ctx.putImageData(imgData, 0, 0);

        // Create output canvas to support replacements
        const outCanvas = document.createElement('canvas');
        outCanvas.width = w;
        outCanvas.height = h;
        const outCtx = outCanvas.getContext('2d');
        if (!outCtx) {
          resolve(null);
          return;
        }

        // Render target background types
        if (bgType === 'color') {
          outCtx.fillStyle = replaceColor;
          outCtx.fillRect(0, 0, w, h);
        } else if (bgType === 'blur') {
          // Draw heavily blurred source base as background
          outCtx.save();
          outCtx.filter = 'blur(25px)';
          outCtx.drawImage(img, -20, -20, w + 40, h + 40);
          outCtx.restore();
        } else if (bgType === 'image' && customBgSrc) {
          const bgImg = new Image();
          await new Promise<void>((bgResolve) => {
            bgImg.onload = () => bgResolve();
            bgImg.src = customBgSrc;
          });
          // Fit replacement image to canvas dimensions
          outCtx.drawImage(bgImg, 0, 0, w, h);
        }

        // Overlay transparent foreground cutout on top
        outCtx.drawImage(canvas, 0, 0);

        outCanvas.toBlob((blob) => {
          resolve(blob);
        }, outputFormat);
      };
      img.src = imageSrc;
    });
  }, [imageSrc, chromaColor, similarity, feather, bgType, replaceColor, customBgSrc, outputFormat]);


  // Update live preview
  useEffect(() => {
    let active = true;
    if (!imageSrc) return;

    const timer = setTimeout(async () => {
      const blob = await processImageBackground();
      if (!active || !blob) return;
      const url = URL.createObjectURL(blob);
      setPreviewSrc((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return url;
      });
    }, 350);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [processImageBackground, imageSrc]);

  // Canvas Eyedropper click handler
  const handleCanvasClick = (e: React.MouseEvent<HTMLImageElement>) => {
    if (!eyedropperActive || !displayImageRef.current) return;

    const img = displayImageRef.current;
    const rect = img.getBoundingClientRect();

    // Map click dimensions relative to actual image natural resolution
    const x = Math.floor(((e.clientX - rect.left) / rect.width) * img.naturalWidth);
    const y = Math.floor(((e.clientY - rect.top) / rect.height) * img.naturalHeight);

    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(img, 0, 0);
    const pixel = ctx.getImageData(x, y, 1, 1).data;

    // Convert pixel RGB components back to HEX format
    const hex = `#${((1 << 24) + (pixel[0] << 16) + (pixel[1] << 8) + pixel[2]).toString(16).slice(1)}`;
    setChromaColor(hex);
    setEyedropperActive(false);
    success(`Selected color: ${hex}`);
  };

  // Slider events for before/after comparison
  const handleSliderMove = (e: React.MouseEvent<HTMLDivElement> | React.TouchEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const isTouch = 'touches' in e;
    const clientX = isTouch ? e.touches[0].clientX : e.clientX;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setCompareRatio(Math.max(0, Math.min(100, pct)));
  };

  // Export background removed file
  const handleExportRemover = async () => {
    if (!imageFile || !imageSrc) return;
    setIsProcessing(true);
    const startMs = Date.now();

    try {
      const blob = await processImageBackground();
      if (!blob) throw new Error('Background removal failed.');

      const ext = outputFormat.split('/')[1] || 'png';
      const baseName = imageFile.name.substring(0, imageFile.name.lastIndexOf('.')) || imageFile.name;
      const outputName = `bg_removed_${baseName}.${ext}`;

      exportOutputFile({
        blob,
        filename: outputName,
        mimeType: blob.type,
      });

      trackDownload(tool.id, outputName, blob.size, Date.now() - startMs);
      trackSuccess(tool.id, Date.now() - startMs);
      success('Background processed successfully.');
    } catch (err: any) {
      trackError(tool.id, err.message || 'Background remover failure');
      toastError(err.message || 'Could not complete background removal.');
    } finally {
      setIsProcessing(false);
    }
  };


  return (
    <div className="space-y-6 pb-20 md:pb-0">
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Settings side panel */}
        <div className={imageSrc ? 'min-w-0 space-y-5 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 lg:col-span-5 dark:border-slate-800 dark:bg-slate-900' : 'min-w-0 lg:col-span-12'}>
          <div className={imageSrc ? 'flex items-center justify-between' : 'hidden'}>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">Options</h3>
            {imageSrc && (
              <button
                type="button"
                onClick={handleClearImage}
                className="text-xs font-bold text-rose-600 hover:underline flex items-center gap-1 dark:text-rose-400"
              >
                <Trash2 className="h-3.5 w-3.5" /> Start over
              </button>
            )}
          </div>

          {!imageSrc ? (
            <DropZone
              accept="image/*"
              onFilesSelected={handleFilesSelected}
              sublabel="JPG, PNG or WebP"
            />
          ) : (
            <div className="space-y-4">
              {/* Eyedropper activation button */}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setEyedropperActive(!eyedropperActive)}
                  className={`flex-1 flex items-center justify-center gap-2 rounded-xl border py-2.5 text-xs font-bold transition-all ${
                    eyedropperActive
                      ? 'border-indigo-600 bg-indigo-50 text-indigo-700 ring-2 ring-indigo-100 dark:bg-indigo-950/40 dark:text-indigo-300'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-slate-800'
                  }`}
                >
                  <Pipette className="h-4 w-4" />
                  {eyedropperActive ? 'Click Image to Pick' : 'Pick the colour from the photo'}
                </button>
              </div>

              {/* Color details */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="tv-label" htmlFor="chroma-color-picker">Colour to remove</label>
                  <input
                    id="chroma-color-picker"
                    type="color"
                    value={chromaColor}
                    onChange={(e) => setChromaColor(e.target.value)}
                    className="w-full h-9 border rounded-xl cursor-pointer mt-1"
                  />
                </div>
                <div>
                  <label className="tv-label" htmlFor="chroma-hex-input">Colour code</label>
                  <input
                    id="chroma-hex-input"
                    type="text"
                    value={chromaColor}
                    onChange={(e) => setChromaColor(e.target.value)}
                    className="tv-input mt-1"
                  />
                </div>
              </div>

              {/* Similarity and feather parameters sliders */}
              <div className="space-y-3 pt-2">
                <div>
                  <div className="flex justify-between text-xs font-bold text-slate-600 dark:text-slate-400">
                    <label htmlFor="similarity-slider">How much to remove</label>
                    <span className="font-mono">{similarity}%</span>
                  </div>
                  <input
                    id="similarity-slider"
                    type="range"
                    min="5"
                    max="90"
                    value={similarity}
                    onChange={(e) => setSimilarity(Number(e.target.value))}
                    className="w-full h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer mt-1 accent-indigo-600 dark:bg-slate-800"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs font-bold text-slate-600 dark:text-slate-400">
                    <label htmlFor="feather-slider">Soften edges</label>
                    <span className="font-mono">{feather}px</span>
                  </div>
                  <input
                    id="feather-slider"
                    type="range"
                    min="0"
                    max="8"
                    value={feather}
                    onChange={(e) => setFeather(Number(e.target.value))}
                    className="w-full h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer mt-1 accent-indigo-600 dark:bg-slate-800"
                  />
                </div>
              </div>

              {/* Background replacement options */}
              <div className="border-t border-slate-100 pt-4 space-y-4 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-slate-400" />
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    New background
                  </span>
                </div>

                {/* Replacement selection grids */}
                <div className="grid grid-cols-2 gap-2">
                  {[
                    ['transparent', 'Transparent'],
                    ['color', 'Solid Color'],
                    ['image', 'Custom Image'],
                    ['blur', 'Blur Original'],
                  ].map(([type, label]) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setBgType(type as any)}
                      className={`rounded-xl border py-2 text-center text-xs font-bold transition-all ${
                        bgType === type
                          ? 'border-indigo-600 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-slate-800'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {/* Color replacement specific controls */}
                {bgType === 'color' && (
                  <div>
                    <label className="tv-label" htmlFor="bg-replace-color-picker">Colour</label>
                    <div className="flex gap-2 mt-1">
                      <input
                        id="bg-replace-color-picker"
                        type="color"
                        value={replaceColor}
                        onChange={(e) => setReplaceColor(e.target.value)}
                        className="h-10 w-12 border rounded-xl cursor-pointer"
                      />
                      <input
                        aria-label="Hex background replacement"
                        type="text"
                        value={replaceColor}
                        onChange={(e) => setReplaceColor(e.target.value)}
                        className="tv-input flex-1"
                      />
                    </div>
                  </div>
                )}

                {/* Image replacement specific controls */}
                {bgType === 'image' && (
                  <div className="space-y-2">
                    <label className="tv-label">Picture</label>
                    {!customBgSrc ? (
                      <DropZone
                        accept="image/*"
                        onFilesSelected={handleCustomBgSelected}
                        label="Background picture"
                      />
                    ) : (
                      <div className="flex items-center justify-between border border-slate-200 p-2 rounded-xl bg-slate-50 text-xs dark:border-slate-800 dark:bg-slate-950/40">
                        <div className="flex items-center gap-2">
                          <img src={customBgSrc} className="h-8 w-8 object-cover rounded" alt="" />
                          <span className="truncate max-w-[150px] font-medium text-slate-700 dark:text-slate-300">
                            {customBgFile?.name}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setCustomBgSrc('')}
                          className="text-[10px] font-bold text-rose-600 hover:underline dark:text-rose-400"
                        >
                          Change BG
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Save as Preference */}
              <div className="border-t border-slate-100 pt-3 space-y-2 dark:border-slate-800">
                <label htmlFor="remover-format-select" className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  Save as
                </label>
                <select
                  id="remover-format-select"
                  value={outputFormat}
                  onChange={(e) => setOutputFormat(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
                >
                  <option value="image/png">PNG (see-through)</option>
                  <option value="image/webp">WebP</option>
                  <option value="image/jpeg">JPG (no transparency)</option>
                </select>
              </div>


              {/* Action trigger button */}
              <div className="border-t border-slate-100 pt-4 dark:border-slate-800">
                <StickyActionBar>
                  <ActionBtn
                    onClick={handleExportRemover}
                    disabled={isProcessing}
                    className="flex-1 py-3 text-sm flex items-center justify-center gap-2 shadow-md shadow-indigo-100 md:max-w-xs"
                  >
                    <Download className="h-4 w-4" />
                    {isProcessing ? 'Processing...' : 'Apply & Export'}
                  </ActionBtn>
                </StickyActionBar>
              </div>
            </div>
          )}
        </div>

        {/* Live Canvas Preview Panel */}
        <div className={imageSrc ? 'order-first min-w-0 lg:order-none lg:col-span-7 flex flex-col gap-4' : 'hidden'}>
          {imageSrc && (
            <div className="bg-slate-100 p-2.5 rounded-2xl flex items-center justify-between text-xs font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-400">
              <span className="px-2">
                {eyedropperActive ? 'Tap the colour you want to remove' : 'Preview'}
              </span>
              <button
                type="button"
                onClick={() => setIsComparing(!isComparing)}
                className={`flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
                  isComparing
                    ? 'bg-indigo-600 text-white shadow'
                    : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-300 dark:border-slate-800 dark:hover:bg-slate-800'
                }`}
              >
                <Eye className="h-3.5 w-3.5" />
                {isComparing ? 'Close Comparison' : 'Before/After Slider'}
              </button>
            </div>
          )}

          <div className="flex-1 flex items-center justify-center rounded-2xl border border-slate-200 bg-slate-50/50 p-6 min-h-[350px] dark:border-slate-800 dark:bg-slate-950/40">
            {!imageSrc ? (
              <div className="text-center text-slate-400 max-w-xs">
                <Paintbrush className="h-10 w-10 text-slate-300 mx-auto mb-2" />
                <p className="text-xs font-semibold">Upload an image to remove or replace background components live.</p>
              </div>
            ) : isComparing ? (
              // Before/After comparison sliding curtain
              <div
                className="relative select-none max-h-[350px] w-full max-w-md overflow-hidden rounded-xl shadow border border-slate-200 cursor-ew-resize bg-white dark:border-slate-800 dark:bg-slate-900"
                onMouseMove={handleSliderMove}
                onTouchMove={handleSliderMove}
              >
                {/* Before Image (Left Side) */}
                <img
                  src={imageSrc}
                  className="w-full h-full max-h-[350px] object-contain pointer-events-none"
                  alt="Original"
                />

                {/* After Image (Right Side Overlay) */}
                <div
                  style={{ clipPath: `inset(0 0 0 ${compareRatio}%)` }}
                  className="absolute inset-0 w-full h-full"
                >
                  <img
                    src={previewSrc || imageSrc}
                    className="w-full h-full max-h-[350px] object-contain pointer-events-none"
                    alt="Processed"
                  />
                </div>

                {/* Sliding separator handle */}
                <div
                  style={{ left: `${compareRatio}%` }}
                  className="absolute top-0 bottom-0 w-1 bg-indigo-600 pointer-events-none"
                >
                  <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-8 w-8 rounded-full border-2 border-indigo-600 bg-white shadow flex items-center justify-center text-[10px] font-bold text-indigo-600 dark:bg-slate-900 dark:text-indigo-400">
                    ↔
                  </div>
                </div>
              </div>
            ) : (
              // Clickable preview with optional Eyedropper mode
              <div className="flex flex-col items-center gap-4 w-full">
                <div className="relative border border-slate-200 bg-white p-2.5 rounded-xl shadow-sm overflow-hidden flex items-center justify-center min-h-[280px] w-full dark:border-slate-800 dark:bg-slate-900">
                  <img
                    ref={displayImageRef}
                    src={eyedropperActive ? imageSrc : previewSrc || imageSrc}
                    alt="Background removed preview"
                    onLoad={handleImageLoad}
                    onClick={handleCanvasClick}
                    className={`max-h-[350px] max-w-full object-contain rounded-lg ${
                      eyedropperActive ? 'cursor-crosshair border border-indigo-500 animate-pulse' : 'bg-[repeating-conic-gradient(#e2e8f0_0_25%,#ffffff_0_50%)] bg-[length:20px_20px]'
                    }`}
                  />
                </div>
                <div className="flex items-center justify-between w-full text-[10px] text-slate-400 font-mono">
                  <span>Width: {naturalWidth}px</span>
                  <span>Height: {naturalHeight}px</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
