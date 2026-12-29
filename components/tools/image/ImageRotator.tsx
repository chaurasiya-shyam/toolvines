'use client';

import { useEffect, useState } from 'react';
import { Download, FlipHorizontal, FlipVertical, RotateCcw, RotateCw, Trash2, LayoutGrid } from 'lucide-react';
import { DropZone } from '@/components/tools/shared/DropZone';
import { ActionBtn } from '@/components/tools/shared/ActionBtn';
import { useToast } from '@/lib/hooks/useToast';
import { exportOutputFile } from '@/lib/tool-utils';
import { trackUpload, trackDownload, trackSuccess, trackError } from '@/lib/analytics/tool-events';
import type { ToolRendererProps } from '@/components/tools/registry-types';

interface ImageFileItem {
  file: File;
  src: string;
  width: number;
  height: number;
  rotation: number;
  flipH: boolean;
  flipV: boolean;
}

export default function ImageRotator({ tool, workflowConfig }: ToolRendererProps) {
  const { success, error: toastError, info } = useToast();

  const [images, setImages] = useState<ImageFileItem[]>([]);
  const [selectedIdx, setSelectedIdx] = useState<number>(0);

  // Global settings applied live to selected image
  const [rotation, setRotation] = useState<number>(0);
  const [customAngle, setCustomAngle] = useState<number>(0);
  const [useCustomAngle, setUseCustomAngle] = useState<boolean>(false);
  const [flipH, setFlipH] = useState<boolean>(false);
  const [flipV, setFlipV] = useState<boolean>(false);
  const [outputFormat, setOutputFormat] = useState<string>('original');
  const [outputQuality, setOutputQuality] = useState<number>(0.92);

  const [isProcessing, setIsProcessing] = useState<boolean>(false);

  const handleFilesSelected = async (files: File[]) => {
    const loadedItems: ImageFileItem[] = [];

    for (const file of files) {
      trackUpload(tool.id, file.name, file.size);
      const src = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = (e) => resolve(e.target?.result as string);
        reader.readAsDataURL(file);
      });

      const dimensions = await new Promise<{ w: number; h: number }>((resolve) => {
        const img = new Image();
        img.onload = () => resolve({ w: img.naturalWidth, h: img.naturalHeight });
        img.src = src;
      });

      loadedItems.push({
        file,
        src,
        width: dimensions.w,
        height: dimensions.h,
        rotation: useCustomAngle ? customAngle : rotation,
        flipH,
        flipV,
      });
    }

    setImages((prev) => {
      const next = [...prev, ...loadedItems];
      return next;
    });
    // Auto-select the first newly added image if none selected
    if (images.length === 0) {
      setSelectedIdx(0);
    }
    success(`Uploaded ${files.length} image${files.length > 1 ? 's' : ''}.`);
  };

  const handleRemoveImage = (idx: number) => {
    const next = images.filter((_, i) => i !== idx);
    // Keep the same picture selected when an earlier one is removed; if the selected one
    // is removed, select its neighbour. Then show that picture's own rotation and flips.
    const nextSelected = idx < selectedIdx
      ? selectedIdx - 1
      : Math.max(0, Math.min(selectedIdx, next.length - 1));
    setImages(next);
    setSelectedIdx(nextSelected);
    const selected = next[nextSelected];
    if (selected) {
      setRotation(selected.rotation);
      setFlipH(selected.flipH);
      setFlipV(selected.flipV);
      setUseCustomAngle(false);
    }
  };

  const handleClearAll = () => {
    setImages([]);
    setSelectedIdx(0);
    info('All images removed.');
  };

  // ── Rotation helpers ──────────────────────────────────────────────

  /** Apply a preset degree to selected image and update live preview */
  const applyPreset = (deg: number) => {
    setUseCustomAngle(false);
    setRotation(deg);
    setCustomAngle(0);
    setImages((prev) =>
      prev.map((item, i) => (i === selectedIdx ? { ...item, rotation: deg } : item))
    );
  };

  /** Apply the custom slider angle to selected image */
  const applyCustom = (deg: number) => {
    setUseCustomAngle(true);
    setCustomAngle(deg);
    setImages((prev) =>
      prev.map((item, i) => (i === selectedIdx ? { ...item, rotation: deg } : item))
    );
  };

  // Synchronize suggestions / presets from AI assistant
  useEffect(() => {
    if (!workflowConfig) return;
    const { rotation: rot } = workflowConfig;
    const timer = setTimeout(() => {
      if (rot !== undefined) {
        if ([0, 90, 180, 270].includes(rot)) {
          applyPreset(rot);
        } else {
          setUseCustomAngle(true);
          setCustomAngle(rot);
          setImages((prev) =>
            prev.map((item, i) => (i === selectedIdx ? { ...item, rotation: rot } : item))
          );
        }
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [workflowConfig, selectedIdx]);

  /** Rotate the selected image by +90° (relative to current) */
  const rotateCW = () => {
    setUseCustomAngle(false);
    setImages((prev) =>
      prev.map((item, i) => {
        if (i !== selectedIdx) return item;
        const next = ((item.rotation + 90) % 360 + 360) % 360;
        setRotation(next);
        return { ...item, rotation: next };
      })
    );
  };

  /** Rotate the selected image by -90° (relative to current) */
  const rotateCCW = () => {
    setUseCustomAngle(false);
    setImages((prev) =>
      prev.map((item, i) => {
        if (i !== selectedIdx) return item;
        const next = ((item.rotation - 90) % 360 + 360) % 360;
        setRotation(next);
        return { ...item, rotation: next };
      })
    );
  };

  const toggleFlipH = () => {
    const nextVal = !flipH;
    setFlipH(nextVal);
    setImages((prev) =>
      prev.map((item, i) => (i === selectedIdx ? { ...item, flipH: nextVal } : item))
    );
  };

  const toggleFlipV = () => {
    const nextVal = !flipV;
    setFlipV(nextVal);
    setImages((prev) =>
      prev.map((item, i) => (i === selectedIdx ? { ...item, flipV: nextVal } : item))
    );
  };

  const applyToAll = () => {
    if (images.length === 0) return;
    const targetDeg = useCustomAngle ? customAngle : rotation;
    setImages((prev) =>
      prev.map((item) => ({
        ...item,
        rotation: targetDeg,
        flipH,
        flipV,
      }))
    );
    success('Rotation & flip applied to all images.');
  };

  // ── Canvas rendering ──────────────────────────────────────────────

  const generateRotatedBlob = (item: ImageFileItem): Promise<Blob | null> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) { resolve(null); return; }

        const angleRad = (item.rotation * Math.PI) / 180;
        const absCos = Math.abs(Math.cos(angleRad));
        const absSin = Math.abs(Math.sin(angleRad));
        const newWidth = Math.round(item.width * absCos + item.height * absSin);
        const newHeight = Math.round(item.width * absSin + item.height * absCos);

        canvas.width = newWidth;
        canvas.height = newHeight;
        ctx.save();
        ctx.translate(newWidth / 2, newHeight / 2);
        ctx.scale(item.flipH ? -1 : 1, item.flipV ? -1 : 1);
        ctx.rotate(angleRad);
        ctx.drawImage(img, -item.width / 2, -item.height / 2, item.width, item.height);
        ctx.restore();

        const mime = outputFormat === 'original' ? (item.file.type || 'image/png') : outputFormat;
        canvas.toBlob((blob) => resolve(blob), mime, outputQuality);
      };
      img.src = item.src;
    });
  };

  const handleExportAll = async () => {
    if (images.length === 0) return;
    setIsProcessing(true);
    let successCount = 0;
    const startMs = Date.now();

    try {
      if (images.length > 1) {
        const JSZip = (await import('jszip')).default;
        const zip = new JSZip();
        for (const item of images) {
          const blob = await generateRotatedBlob(item);
          if (blob) {
            const ext = outputFormat === 'original'
              ? (item.file.name.split('.').pop() || 'png')
              : outputFormat.split('/')[1];
            const nameWithoutExt = item.file.name.substring(0, item.file.name.lastIndexOf('.')) || item.file.name;
            zip.file(`rotated_${nameWithoutExt}.${ext}`, blob);
            successCount++;
          }
        }
        const zipBlob = await zip.generateAsync({ type: 'blob' });
        const zipName = `rotated_images_${Date.now()}.zip`;
        exportOutputFile({ blob: zipBlob, filename: zipName, mimeType: 'application/zip' });
        trackDownload(tool.id, zipName, zipBlob.size, Date.now() - startMs);
      } else {
        for (const item of images) {
          const blob = await generateRotatedBlob(item);
          if (blob) {
            const ext = outputFormat === 'original'
              ? (item.file.name.split('.').pop() || 'png')
              : outputFormat.split('/')[1];
            const nameWithoutExt = item.file.name.substring(0, item.file.name.lastIndexOf('.')) || item.file.name;
            const outName = `rotated_${nameWithoutExt}.${ext}`;
            exportOutputFile({ blob, filename: outName, mimeType: blob.type });
            trackDownload(tool.id, outName, blob.size, Date.now() - startMs);
            successCount++;
          }
        }
      }
      trackSuccess(tool.id, Date.now() - startMs);
      success(`Exported ${successCount} rotated image${successCount > 1 ? 's' : ''}.`);
    } catch (err: any) {
      trackError(tool.id, err.message || 'Rotation export failure');
      toastError(err.message || 'Failed to export rotated images.');
    } finally {
      setIsProcessing(false);
    }
  };


  const activeImage = images[selectedIdx];
  const currentRotation = activeImage?.rotation ?? 0;
  const currentFlipH = activeImage?.flipH ?? false;
  const currentFlipV = activeImage?.flipV ?? false;

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-12">
        {/* ── Settings Panel (left) ─────────────────────────────────── */}
        <div className={images.length > 0 ? 'min-w-0 space-y-5 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 lg:col-span-5 dark:border-slate-800 dark:bg-slate-900' : 'min-w-0 lg:col-span-12'}>
          <div className={images.length > 0 ? 'flex items-center justify-between' : 'hidden'}>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">Options</h3>
            {images.length > 0 && (
              <button
                type="button"
                onClick={handleClearAll}
                className="text-xs font-bold text-rose-600 hover:underline flex items-center gap-1 dark:text-rose-400"
              >
                <Trash2 className="h-3.5 w-3.5" /> Clear All
              </button>
            )}
          </div>

          <DropZone
            accept="image/*"
            allowMultiple={true}
            onFilesSelected={handleFilesSelected}
            sublabel="You can pick several"
            compactLabel={images.length > 0 ? 'Add more photos' : undefined}
          />

          {images.length > 0 && (
            <div className="space-y-5 pt-1">
              {/* ── Turn CW/CCW ── */}
              <div>
                <label className="tv-label">Turn</label>
                <div className="grid grid-cols-2 gap-2 mt-1">
                  <button
                    type="button"
                    onClick={rotateCCW}
                    className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-2.5 text-xs font-bold text-slate-600 hover:bg-indigo-50 hover:border-indigo-200 hover:text-indigo-700 transition-all dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-indigo-950/40 dark:hover:text-indigo-300"
                  >
                    <RotateCcw className="h-4 w-4" /> −90°
                  </button>
                  <button
                    type="button"
                    onClick={rotateCW}
                    className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-2.5 text-xs font-bold text-slate-600 hover:bg-indigo-50 hover:border-indigo-200 hover:text-indigo-700 transition-all dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-indigo-950/40 dark:hover:text-indigo-300"
                  >
                    <RotateCw className="h-4 w-4" /> +90°
                  </button>
                </div>
              </div>

              {/* ── Preset Angles ── */}
              <div>
                <label className="tv-label">Common angles</label>
                <div className="grid grid-cols-4 gap-2 mt-1">
                  {([0, 90, 180, 270] as const).map((deg) => (
                    <button
                      key={deg}
                      type="button"
                      onClick={() => applyPreset(deg)}
                      className={`rounded-xl border py-2 text-center text-xs font-bold transition-all ${
                        !useCustomAngle && currentRotation === deg
                          ? 'border-indigo-600 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-indigo-50 hover:border-indigo-200 hover:text-indigo-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-indigo-950/40 dark:hover:text-indigo-300'
                      }`}
                    >
                      {deg}°
                    </button>
                  ))}
                </div>
              </div>

              {/* ── Any angle Slider ── */}
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="tv-label !mb-0">Any angle</label>
                  <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded font-mono dark:text-indigo-400 dark:bg-indigo-950/40">
                    {useCustomAngle ? customAngle : currentRotation}°
                  </span>
                </div>
                <input aria-label="Any angle"
                  type="range"
                  min="-180"
                  max="180"
                  value={useCustomAngle ? customAngle : currentRotation}
                  onChange={(e) => applyCustom(Number(e.target.value))}
                  className="w-full h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-indigo-600 dark:bg-slate-800"
                />
                <div className="flex justify-between text-[10px] text-slate-400 px-1 mt-0.5 font-medium">
                  <span>−180°</span>
                  <span>0°</span>
                  <span>+180°</span>
                </div>
              </div>

              {/* ── Flip Buttons ── */}
              <div>
                <label className="tv-label">Flip</label>
                <div className="grid grid-cols-2 gap-3 mt-1">
                  <button
                    type="button"
                    onClick={toggleFlipH}
                    className={`flex items-center justify-center gap-2 rounded-xl border py-2.5 text-xs font-bold transition-all ${
                      currentFlipH
                        ? 'border-indigo-600 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-indigo-50 hover:border-indigo-200 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-indigo-950/40'
                    }`}
                  >
                    <FlipHorizontal className="h-4 w-4" /> Horizontal
                  </button>
                  <button
                    type="button"
                    onClick={toggleFlipV}
                    className={`flex items-center justify-center gap-2 rounded-xl border py-2.5 text-xs font-bold transition-all ${
                      currentFlipV
                        ? 'border-indigo-600 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-indigo-50 hover:border-indigo-200 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-indigo-950/40'
                    }`}
                  >
                    <FlipVertical className="h-4 w-4" /> Vertical
                  </button>
                </div>
              </div>

              {/* ── Save as ── */}
              <div className="border-t border-slate-100 pt-3 space-y-3 dark:border-slate-800">
                <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 block">
                  Save as
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label htmlFor="rotator-output-format" className="text-[11px] font-bold text-slate-600 block dark:text-slate-400">
                      Format
                    </label>
                    <select
                      id="rotator-output-format"
                      value={outputFormat}
                      onChange={(e) => setOutputFormat(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-2 py-1.5 text-xs font-bold text-slate-700 mt-0.5 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
                    >
                      <option value="original">Same as my photo</option>
                      <option value="image/png">PNG</option>
                      <option value="image/jpeg">JPEG</option>
                      <option value="image/webp">WEBP</option>
                    </select>
                  </div>
                  {(outputFormat === 'image/jpeg' || outputFormat === 'image/webp') && (
                    <div>
                      <div className="flex justify-between text-[11px] font-bold text-slate-600 dark:text-slate-400">
                        <label htmlFor="rotator-quality-slider">Quality</label>
                        <span className="font-mono">{Math.round(outputQuality * 100)}%</span>
                      </div>
                      <input
                        id="rotator-quality-slider"
                        type="range"
                        min="0.4"
                        max="1.0"
                        step="0.05"
                        value={outputQuality}
                        onChange={(e) => setOutputQuality(Number(e.target.value))}
                        className="w-full accent-indigo-600 cursor-pointer mt-1"
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* ── Apply to All (batch) ── */}
              {images.length > 1 && (
                <button
                  type="button"
                  onClick={applyToAll}
                  className="w-full rounded-xl border border-dashed border-indigo-200 bg-indigo-50/20 py-2.5 text-xs font-bold text-indigo-600 hover:bg-indigo-50 transition dark:border-indigo-800 dark:bg-indigo-950/40 dark:text-indigo-400 dark:hover:bg-indigo-950/40"
                >
                  Apply Settings to All {images.length} Images
                </button>
              )}


              {/* ── Primary Action ── */}
              <div className="tv-main-action rounded-xl">
                <ActionBtn
                  onClick={handleExportAll}
                  disabled={isProcessing}
                  className="w-full py-3 text-sm flex items-center justify-center gap-2 shadow-md shadow-indigo-100"
                >
                  <Download className="h-4 w-4" />
                  {isProcessing
                    ? 'Processing…'
                    : images.length > 1
                    ? `Download all (${images.length})`
                    : 'Rotate and download'}
                </ActionBtn>
              </div>
            </div>
          )}
        </div>

        {/* ── Live Preview Panel (right) ──────────────────────────────── */}
        <div className={images.length > 0 ? 'order-first min-w-0 lg:order-none lg:col-span-7 space-y-4 flex flex-col min-h-[400px]' : 'hidden'}>
          {/* Batch image strip */}
          {images.length > 0 && (
            <div className="bg-slate-100 p-2.5 rounded-2xl flex items-center gap-2 overflow-x-auto max-w-full dark:bg-slate-800">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 pl-2 pr-4 shrink-0">
                Photos ({images.length})
              </span>
              <div className="flex gap-2">
                {images.map((item, idx) => (
                  <div
                    key={idx}
                    onClick={() => {
                      setSelectedIdx(idx);
                      setRotation(item.rotation);
                      setFlipH(item.flipH);
                      setFlipV(item.flipV);
                      setUseCustomAngle(false);
                    }}
                    className={`relative cursor-pointer h-12 w-12 rounded-lg border overflow-hidden shrink-0 transition ${
                      selectedIdx === idx ? 'border-indigo-600 ring-2 ring-indigo-100' : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
                    }`}
                  >
                    <img src={item.src} className="h-full w-full object-cover" alt="" />
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRemoveImage(idx);
                      }}
                      className="absolute top-0 right-0 p-0.5 bg-black/60 text-white rounded-bl hover:bg-rose-600 transition"
                      title="Remove image"
                      aria-label={`Remove ${item.file.name}`}
                    >
                      <Trash2 className="h-2.5 w-2.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Main preview canvas */}
          <div className="flex-1 flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-slate-50/50 p-6 dark:border-slate-800 dark:bg-slate-950/40">
            {!activeImage ? (
              <div className="text-center text-slate-400 max-w-xs">
                <LayoutGrid className="h-10 w-10 text-slate-300 mx-auto mb-2" />
                <p className="text-xs font-semibold">
                  Upload one or more images to rotate, flip, and download.
                </p>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-4 w-full max-w-md">
                {/* Live preview with CSS transform */}
                <div className="relative border border-slate-200 bg-white p-3 rounded-xl shadow-sm overflow-hidden flex items-center justify-center min-h-[280px] w-full dark:border-slate-800 dark:bg-slate-900">
                  <img
                    src={activeImage.src}
                    alt="Rotation preview"
                    style={{
                      transform: `rotate(${activeImage.rotation}deg) scaleX(${activeImage.flipH ? -1 : 1}) scaleY(${activeImage.flipV ? -1 : 1})`,
                      transition: 'transform 0.2s ease-out',
                      maxHeight: '250px',
                      maxWidth: '100%',
                      objectFit: 'contain',
                      borderRadius: '8px',
                    }}
                  />
                  {/* Rotation badge */}
                  <div className="absolute top-2 right-2 bg-slate-800/75 text-white text-[10px] font-mono font-bold px-2 py-1 rounded-lg backdrop-blur-sm">
                    {activeImage.rotation}°
                    {activeImage.flipH ? ' ↔' : ''}
                    {activeImage.flipV ? ' ↕' : ''}
                  </div>
                </div>
                <div className="flex items-center justify-between w-full text-[10px] text-slate-400 font-mono">
                  <span className="truncate max-w-[60%]">{activeImage.file.name}</span>
                  <span>{activeImage.width} × {activeImage.height}px</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
