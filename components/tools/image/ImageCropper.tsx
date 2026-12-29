'use client';

import { triggerDownload } from '@/lib/tool-utils';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Download, FlipHorizontal, FlipVertical, RotateCcw, Eye, Trash2 } from 'lucide-react';
import { drawSharp } from '@/lib/image-processing/frame';
import { DropZone } from '@/components/tools/shared/DropZone';
import { ActionBtn } from '@/components/tools/shared/ActionBtn';
import { useToast } from '@/lib/hooks/useToast';
import { trackUpload, trackDownload, trackSuccess, trackError } from '@/lib/analytics/tool-events';
import type { ToolRendererProps } from '@/components/tools/registry-types';
import { StickyActionBar } from '@/components/tools/shared/StickyActionBar';

interface CropBox {
  x: number; // percentage (0-100)
  y: number; // percentage (0-100)
  w: number; // percentage (0-100)
  h: number; // percentage (0-100)
}

const ASPECT_RATIO_PRESETS = [
  { label: 'Free Crop', value: 'free', ratio: 0 },
  { label: '1:1 Square', value: '1:1', ratio: 1 },
  { label: '4:3 Standard', value: '4:3', ratio: 4 / 3 },
  { label: '16:9 Widescreen', value: '16:9', ratio: 16 / 9 },
  { label: '9:16 Portrait', value: '9:16', ratio: 9 / 16 },
  { label: '3:2 Classic', value: '3:2', ratio: 3 / 2 },
  { label: 'A4 Page', value: 'A4', ratio: 1 / 1.414 },
];

export default function ImageCropper({ tool, workflowConfig }: ToolRendererProps) {
  const { success, error: toastError, info } = useToast();

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageSrc, setImageSrc] = useState<string>('');
  const [naturalWidth, setNaturalWidth] = useState<number>(0);
  const [naturalHeight, setNaturalHeight] = useState<number>(0);

  // Rendered dimensions of the image on screen to bind the crop box exactly
  const [renderedWidth, setRenderedWidth] = useState<number>(0);
  const [renderedHeight, setRenderedHeight] = useState<number>(0);

  // Crop configuration states
  const [cropBox, setCropBox] = useState<CropBox>({ x: 10, y: 10, w: 80, h: 80 });
  const [aspectPreset, setAspectPreset] = useState<string>('free');
  const [zoom, setZoom] = useState<number>(1);
  const [rotation, setRotation] = useState<number>(0);
  const [flipH, setFlipH] = useState<boolean>(false);
  const [flipV, setFlipV] = useState<boolean>(false);
  const [outputFormat, setOutputFormat] = useState<string>('original');
  const [outputQuality, setOutputQuality] = useState<number>(0.92);
  const [overrideW, setOverrideW] = useState<number>(0);
  const [overrideH, setOverrideH] = useState<number>(0);

  // UX states
  const [compareMode, setCompareMode] = useState<boolean>(false);
  const [previewSrc, setPreviewSrc] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);

  const cropContainerRef = useRef<HTMLDivElement | null>(null);
  const sourceImageRef = useRef<HTMLImageElement | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const touchStartDistRef = useRef<number | null>(null);
  const touchStartZoomRef = useRef<number>(1);

  const updateRenderedSize = useCallback(() => {
    if (sourceImageRef.current) {
      setRenderedWidth(sourceImageRef.current.clientWidth);
      setRenderedHeight(sourceImageRef.current.clientHeight);
    }
  }, []);

  // Sync rendered size on window resize
  useEffect(() => {
    window.addEventListener('resize', updateRenderedSize);
    return () => window.removeEventListener('resize', updateRenderedSize);
  }, [updateRenderedSize]);

  // Synchronize suggestions / presets from AI assistant
  useEffect(() => {
    if (!workflowConfig) return;
    const { aspectRatio, width, height } = workflowConfig;
    const timer = setTimeout(() => {
      if (aspectRatio) {
        const match = ASPECT_RATIO_PRESETS.find(p => p.value === aspectRatio);
        if (match) {
          setAspectPreset(match.value);
        }
      }
      if (width) setOverrideW(width);
      if (height) setOverrideH(height);
    }, 0);
    return () => clearTimeout(timer);
  }, [workflowConfig]);

  // Sync rendered size when transformation state changes
  useEffect(() => {
    if (imageSrc) {
      const timer = setTimeout(updateRenderedSize, 100);
      return () => clearTimeout(timer);
    }
  }, [imageSrc, rotation, zoom, flipH, flipV, updateRenderedSize]);

  // Load image file source
  const handleFilesSelected = (files: File[]) => {
    if (files.length === 0) return;
    const file = files[0];
    setImageFile(file);
    trackUpload(tool.id, file.name, file.size);

    const reader = new FileReader();
    reader.onload = (e) => {
      const src = e.target?.result as string;
      setImageSrc(src);
      // Reset tools state
      setCropBox({ x: 10, y: 10, w: 80, h: 80 });
      setAspectPreset('free');
      setZoom(1);
      setRotation(0);
      setFlipH(false);
      setFlipV(false);
      setCompareMode(false);
      setPreviewSrc('');
      setRenderedWidth(0);
      setRenderedHeight(0);
    };
    reader.readAsDataURL(file);
  };

  const handleClearImage = () => {
    setImageFile(null);
    setImageSrc('');
    setNaturalWidth(0);
    setNaturalHeight(0);
    setRenderedWidth(0);
    setRenderedHeight(0);
    setPreviewSrc('');
    info('Cleared.');
  };

  const handleImageLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    setNaturalWidth(img.naturalWidth);
    setNaturalHeight(img.naturalHeight);
    setRenderedWidth(img.clientWidth);
    setRenderedHeight(img.clientHeight);
  };

  // Dragging cropbox boundaries
  const startDrag = (e: React.MouseEvent | React.TouchEvent, handle: string) => {
    // Only prevent default on mouse event to prevent text/image selection
    if (e.cancelable && !('touches' in e)) {
      e.preventDefault();
    }
    const isTouch = 'touches' in e;
    const clientX = isTouch ? e.touches[0].clientX : e.clientX;
    const clientY = isTouch ? e.touches[0].clientY : e.clientY;

    const initialBox = { ...cropBox };
    const rect = cropContainerRef.current?.getBoundingClientRect();
    if (!rect) return;

    const selectedPreset = ASPECT_RATIO_PRESETS.find((p) => p.value === aspectPreset);
    const ratio = selectedPreset?.ratio ?? 0;
    const containerRatio = rect.width / rect.height;

    const onMove = (moveEvent: MouseEvent | TouchEvent) => {
      if (moveEvent.cancelable) {
        moveEvent.preventDefault(); // Prevent scrolling while actively dragging the crop box
      }
      const moveIsTouch = 'touches' in moveEvent;
      const moveX = moveIsTouch ? moveEvent.touches[0].clientX : moveEvent.clientX;
      const moveY = moveIsTouch ? moveEvent.touches[0].clientY : moveEvent.clientY;

      const dx = ((moveX - clientX) / rect.width) * 100;
      const dy = ((moveY - clientY) / rect.height) * 100;

      let newBox = { ...initialBox };

      if (handle === 'move') {
        newBox.x = Math.max(0, Math.min(100 - newBox.w, initialBox.x + dx));
        newBox.y = Math.max(0, Math.min(100 - newBox.h, initialBox.y + dy));
      } else {
        if (handle.includes('w')) {
          const newX = Math.max(0, Math.min(initialBox.x + initialBox.w - 5, initialBox.x + dx));
          newBox.w = initialBox.x + initialBox.w - newX;
          newBox.x = newX;
        }
        if (handle.includes('e')) {
          newBox.w = Math.max(5, Math.min(100 - initialBox.x, initialBox.w + dx));
        }
        if (handle.includes('t') || handle === 'nw' || handle === 'ne') {
          const newY = Math.max(0, Math.min(initialBox.y + initialBox.h - 5, initialBox.y + dy));
          newBox.h = initialBox.y + initialBox.h - newY;
          newBox.y = newY;
        }
        if (handle.includes('b') || handle === 'sw' || handle === 'se') {
          newBox.h = Math.max(5, Math.min(100 - initialBox.y, initialBox.h + dy));
        }

        if (ratio > 0) {
          const targetH = (newBox.w * containerRatio) / ratio;
          if (newBox.y + targetH <= 100) {
            newBox.h = targetH;
            if (handle.includes('t') || handle === 'nw' || handle === 'ne') {
              newBox.y = initialBox.y + initialBox.h - newBox.h;
            }
          } else {
            newBox.h = 100 - newBox.y;
            newBox.w = (newBox.h * ratio) / containerRatio;
            if (handle.includes('w')) {
              newBox.x = initialBox.x + initialBox.w - newBox.w;
            }
          }
        }
      }

      setCropBox(newBox);
    };

    const onEnd = () => {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onEnd);
      document.removeEventListener('touchmove', onMove);
      document.removeEventListener('touchend', onEnd);
    };

    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onEnd);
    document.addEventListener('touchmove', onMove, { passive: false });
    document.addEventListener('touchend', onEnd);
  };

  // Trigger aspect ratio adjustment
  const handlePresetChange = (presetValue: string) => {
    setAspectPreset(presetValue);
    const selected = ASPECT_RATIO_PRESETS.find((p) => p.value === presetValue);
    if (!selected || selected.value === 'free') return;

    const ratio = selected.ratio;
    const rect = cropContainerRef.current?.getBoundingClientRect();
    if (!rect) return;

    const containerRatio = rect.width / rect.height;

    let targetW = 60;
    let targetH = (targetW * containerRatio) / ratio;

    if (targetH > 80) {
      targetH = 80;
      targetW = (targetH * ratio) / containerRatio;
    }

    setCropBox({
      x: (100 - targetW) / 2,
      y: (100 - targetH) / 2,
      w: targetW,
      h: targetH,
    });
  };

  // Generate crop on canvas
  const generateCroppedBlob = useCallback((): Promise<Blob | null> => {
    return new Promise((resolve) => {
      if (!imageSrc) {
        resolve(null);
        return;
      }

      const draw = (img: HTMLImageElement) => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }

        // Percentage to pixel conversion
        const xPx = (cropBox.x / 100) * naturalWidth;
        const yPx = (cropBox.y / 100) * naturalHeight;
        const wPx = (cropBox.w / 100) * naturalWidth;
        const hPx = (cropBox.h / 100) * naturalHeight;

        // Establish output boundaries based on crop box dimensions and zoom
        let outW = Math.round(wPx * zoom);
        let outH = Math.round(hPx * zoom);

        if (overrideW > 0 && overrideH > 0) {
          outW = overrideW;
          outH = overrideH;
        }

        if (outW <= 0 || outH <= 0) {
          resolve(null);
          return;
        }

        canvas.width = outW;
        canvas.height = outH;

        ctx.clearRect(0, 0, outW, outH);
        ctx.save();

        // Translate to middle to support rotation & flip transforms on center
        ctx.translate(outW / 2, outH / 2);

        // Mirror flips
        ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);

        // Rotation angles
        if (rotation !== 0) {
          ctx.rotate((rotation * Math.PI) / 180);
        }

        // Draw cropped section from center coordinates
        drawSharp(
          ctx,
          img,
          { sx: xPx, sy: yPx, sw: wPx, sh: hPx },
          -outW / 2,
          -outH / 2,
          outW,
          outH
        );

        ctx.restore();

        const mime = outputFormat === 'original' ? (imageFile?.type || 'image/png') : outputFormat;
        canvas.toBlob((blob) => {
          resolve(blob);
        }, mime, outputQuality);
      };

      // Use mounted DOM image if available and complete, to avoid re-decoding base64
      const domImg = sourceImageRef.current;
      if (domImg && domImg.complete) {
        draw(domImg);
      } else {
        const img = new Image();
        img.onload = () => draw(img);
        img.onerror = () => resolve(null);
        img.src = imageSrc;
      }
    });
  }, [imageSrc, cropBox, naturalWidth, naturalHeight, zoom, rotation, flipH, flipV, imageFile, outputFormat, outputQuality, overrideW, overrideH]);

  // Update live preview when transformations or selections adjust
  useEffect(() => {
    let active = true;
    if (!imageSrc) return;

    const timer = setTimeout(async () => {
      const blob = await generateCroppedBlob();
      if (!active || !blob) return;
      const url = URL.createObjectURL(blob);
      setPreviewSrc((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return url;
      });
    }, 250);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [generateCroppedBlob, imageSrc]);

  // Handle file download
  const handleDownloadCrop = async () => {
    if (!imageFile || !imageSrc) return;
    if (naturalWidth === 0 || naturalHeight === 0) {
      toastError('Image has not finished loading. Please wait a moment and try again.');
      return;
    }
    setIsProcessing(true);
    const startMs = Date.now();

    try {
      const blob = await generateCroppedBlob();
      if (!blob || blob.size === 0) {
        throw new Error('Crop output was empty. The selected region may be too small or the image failed to render.');
      }

      // Determine extension from original file type
      const ext = imageFile.type === 'image/png' ? 'png'
        : imageFile.type === 'image/webp' ? 'webp'
        : 'jpg';
      const baseName = imageFile.name.replace(/\.[^.]+$/, '');
      const outputName = `cropped_${baseName}.${ext}`;

      triggerDownload(blob, outputName);

      trackDownload(tool.id, outputName, blob.size, Date.now() - startMs);
      trackSuccess(tool.id, Date.now() - startMs);
      success('Image cropped and downloaded successfully.');
    } catch (err: any) {
      trackError(tool.id, err.message || 'Crop failure');
      toastError(err.message || 'Could not generate crop output. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };


  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      const dist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      touchStartDistRef.current = dist;
      touchStartZoomRef.current = zoom;
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 2 && touchStartDistRef.current !== null) {
      const dist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      const factor = dist / touchStartDistRef.current;
      const newZoom = Math.max(0.5, Math.min(5, touchStartZoomRef.current * factor));
      setZoom(Number(newZoom.toFixed(2)));
    }
  };

  const handleTouchEnd = () => {
    touchStartDistRef.current = null;
  };

  const resetAllTransforms = () => {
    setCropBox({ x: 10, y: 10, w: 80, h: 80 });
    setAspectPreset('free');
    setZoom(1);
    setRotation(0);
    setFlipH(false);
    setFlipV(false);
    info('Settings reset.');
  };

  return (
    <div className="min-w-0 w-full max-w-full">
      {!imageSrc ? (
        <DropZone
          accept="image/*"
          onFilesSelected={handleFilesSelected}
          sublabel="JPG, PNG or WebP"
        />
      ) : (
        <div className="grid min-w-0 gap-5 lg:grid-cols-[1fr_340px]">
          {/* ════ LEFT — Crop Editor / Preview ════ */}
          <div className="min-w-0 space-y-4 order-1 lg:order-1">
            <div className="flex items-center justify-between bg-slate-100 p-2.5 rounded-2xl dark:bg-slate-800">
              <span className="text-xs font-bold text-slate-600 px-2 dark:text-slate-400">
                {compareMode ? 'Preview of Cropped Outcome' : 'Crop'}
              </span>
              <button
                type="button"
                onClick={() => setCompareMode(!compareMode)}
                className={`flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
                  compareMode
                    ? 'bg-indigo-600 text-white shadow'
                    : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-300 dark:border-slate-800 dark:hover:bg-slate-800'
                }`}
              >
                <Eye className="h-3.5 w-3.5" />
                {compareMode ? 'Back to crop' : 'Live Preview Cropped'}
              </button>
            </div>

            <div className="flex-1 flex items-start justify-center rounded-2xl border border-slate-200 bg-slate-50/50 p-6 min-h-[350px] dark:border-slate-800 dark:bg-slate-950/40">
              {compareMode ? (
                // Live cropped output preview panel
                <div className="flex flex-col items-center gap-4 w-full">
                  {previewSrc ? (
                    <img
                      src={previewSrc}
                      alt="Cropped preview"
                      className="max-h-[380px] object-contain rounded-xl border border-slate-200 shadow bg-white dark:border-slate-800 dark:bg-slate-900"
                    />
                  ) : (
                    <div className="h-44 w-full flex items-center justify-center text-xs text-slate-400">
                      Generating preview...
                    </div>
                  )}
                  {naturalWidth > 0 && (
                    <p className="text-[10px] text-slate-400 font-mono">
                      Estimated Resolution: {Math.round(naturalWidth * (cropBox.w / 100))} × {Math.round(naturalHeight * (cropBox.h / 100))}px
                    </p>
                  )}
                </div>
              ) : (
                // Crop drag boundingbox selection
                <div
                  ref={cropContainerRef}
                  onTouchStart={handleTouchStart}
                  onTouchMove={handleTouchMove}
                  onTouchEnd={handleTouchEnd}
                  style={{
                    width: renderedWidth ? `${renderedWidth}px` : 'auto',
                    height: renderedHeight ? `${renderedHeight}px` : 'auto',
                  }}
                  className="relative select-none overflow-hidden max-h-[350px] max-w-full flex items-center justify-center"
                >
                  <img
                    ref={sourceImageRef}
                    src={imageSrc}
                    alt="Source file crop boundaries"
                    onLoad={handleImageLoad}
                    style={{
                      transform: `rotate(${rotation}deg) scale(${zoom}) ${flipH ? 'scaleX(-1)' : ''} ${flipV ? 'scaleY(-1)' : ''}`,
                      transition: 'transform 0.1s ease-out',
                    }}
                    className="max-h-[350px] max-w-full object-contain rounded-xl shadow border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
                  />

                  {/* Bounding box wrapper */}
                  <div
                    style={{
                      left: `${cropBox.x}%`,
                      top: `${cropBox.y}%`,
                      width: `${cropBox.w}%`,
                      height: `${cropBox.h}%`,
                    }}
                    className="absolute border-2 border-indigo-600 shadow-[0_0_0_9999px_rgba(0,0,0,0.6)] cursor-move touch-none z-10"
                    onMouseDown={(e) => startDrag(e, 'move')}
                    onTouchStart={(e) => startDrag(e, 'move')}
                  >
                    {/* Grid Lines helper for rule of thirds */}
                    <div className="absolute inset-0 grid grid-cols-3 pointer-events-none opacity-30">
                      <div className="border-r border-dashed border-white" />
                      <div className="border-r border-dashed border-white" />
                      <div />
                    </div>
                    <div className="absolute inset-0 grid grid-rows-3 pointer-events-none opacity-30">
                      <div className="border-b border-dashed border-white" />
                      <div className="border-b border-dashed border-white" />
                      <div />
                    </div>

                    {/* Top left corner handle */}
                    <div
                      onMouseDown={(e) => {
                        e.stopPropagation();
                        startDrag(e, 'nw');
                      }}
                      onTouchStart={(e) => {
                        e.stopPropagation();
                        startDrag(e, 'nw');
                      }}
                      className="absolute -left-2 -top-2 h-4 w-4 rounded-full border-2 border-white bg-indigo-600 cursor-nwse-resize shadow touch-none z-20"
                    />
                    {/* Top right corner handle */}
                    <div
                      onMouseDown={(e) => {
                        e.stopPropagation();
                        startDrag(e, 'ne');
                      }}
                      onTouchStart={(e) => {
                        e.stopPropagation();
                        startDrag(e, 'ne');
                      }}
                      className="absolute -right-2 -top-2 h-4 w-4 rounded-full border-2 border-white bg-indigo-600 cursor-nesw-resize shadow touch-none z-20"
                    />
                    {/* Bottom left corner handle */}
                    <div
                      onMouseDown={(e) => {
                        e.stopPropagation();
                        startDrag(e, 'sw');
                      }}
                      onTouchStart={(e) => {
                        e.stopPropagation();
                        startDrag(e, 'sw');
                      }}
                      className="absolute -left-2 -bottom-2 h-4 w-4 rounded-full border-2 border-white bg-indigo-600 cursor-nesw-resize shadow touch-none z-20"
                    />
                    {/* Bottom right corner handle */}
                    <div
                      onMouseDown={(e) => {
                        e.stopPropagation();
                        startDrag(e, 'se');
                      }}
                      onTouchStart={(e) => {
                        e.stopPropagation();
                        startDrag(e, 'se');
                      }}
                      className="absolute -right-2 -bottom-2 h-4 w-4 rounded-full border-2 border-white bg-indigo-600 cursor-nwse-resize shadow touch-none z-20"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* ════ RIGHT — Options ════ */}
          <div className="order-2 lg:order-2 lg:sticky lg:top-6 lg:self-start space-y-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2 dark:border-slate-800">
                <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400">
                  Options
                </h3>
                <button
                  type="button"
                  onClick={handleClearImage}
                  className="text-xs font-bold text-rose-600 hover:text-rose-700 flex items-center gap-1 dark:text-rose-400 dark:hover:text-rose-300"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Clear
                </button>
              </div>

              {/* Presets Grid */}
              <div>
                <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 block mb-1">
                  Shape
                </label>
                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                  {ASPECT_RATIO_PRESETS.map((preset) => (
                    <button
                      key={preset.value}
                      type="button"
                      onClick={() => handlePresetChange(preset.value)}
                      className={`rounded-xl border py-2 px-2 text-left text-xs font-bold transition-all truncate ${
                        aspectPreset === preset.value
                          ? 'border-indigo-400 bg-indigo-50 text-indigo-700 font-bold shadow-sm dark:bg-indigo-950/40 dark:text-indigo-300'
                          : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 hover:bg-white dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-400 dark:hover:bg-slate-800'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Transformations */}
              <div className="border-t border-slate-100 pt-3 space-y-3 dark:border-slate-800">
                <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 block">
                  Size and turn
                </label>

                {/* Manual Dimension Override */}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label htmlFor="override-w-input" className="text-[11px] font-bold text-slate-600 block dark:text-slate-400">
                      Width (px)
                    </label>
                    <input
                      id="override-w-input"
                      type="number"
                      placeholder="Auto"
                      value={overrideW || ''}
                      onChange={(e) => setOverrideW(Math.max(0, Number(e.target.value)))}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-mono font-bold text-slate-800 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-200"
                    />
                  </div>
                  <div>
                    <label htmlFor="override-h-input" className="text-[11px] font-bold text-slate-600 block dark:text-slate-400">
                      Height (px)
                    </label>
                    <input
                      id="override-h-input"
                      type="number"
                      placeholder="Auto"
                      value={overrideH || ''}
                      onChange={(e) => setOverrideH(Math.max(0, Number(e.target.value)))}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-mono font-bold text-slate-800 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-200"
                    />
                  </div>
                </div>

                {/* Rotation angle */}
                <div>
                  <div className="flex justify-between text-xs font-bold text-slate-600 dark:text-slate-400">
                    <label htmlFor="rotation-slider">Turn</label>
                    <span className="font-mono text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded dark:text-indigo-400 dark:bg-indigo-950/40">{rotation}°</span>
                  </div>
                  <input
                    id="rotation-slider"
                    type="range"
                    min="-180"
                    max="180"
                    value={rotation}
                    onChange={(e) => setRotation(Number(e.target.value))}
                    className="w-full accent-indigo-600 cursor-pointer mt-1"
                  />
                </div>

                {/* Zoom factor */}
                <div>
                  <div className="flex justify-between text-xs font-bold text-slate-600 dark:text-slate-400">
                    <label htmlFor="zoom-slider">Zoom</label>
                    <span className="font-mono text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded dark:text-indigo-400 dark:bg-indigo-950/40">{zoom.toFixed(1)}x</span>
                  </div>
                  <input
                    id="zoom-slider"
                    type="range"
                    min="1.0"
                    max="4.0"
                    step="0.1"
                    value={zoom}
                    onChange={(e) => setZoom(Number(e.target.value))}
                    className="w-full accent-indigo-600 cursor-pointer mt-1"
                  />
                </div>

                {/* Flips */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setFlipH(!flipH)}
                    className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-bold transition-all ${
                      flipH
                        ? 'border-indigo-600 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300'
                        : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-400'
                    }`}
                  >
                    <FlipHorizontal className="h-3.5 w-3.5" /> Flip Horiz
                  </button>
                  <button
                    type="button"
                    onClick={() => setFlipV(!flipV)}
                    className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-bold transition-all ${
                      flipV
                        ? 'border-indigo-600 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300'
                        : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-400'
                    }`}
                  >
                    <FlipVertical className="h-3.5 w-3.5" /> Flip Vert
                  </button>
                </div>
              </div>

              {/* Output Format & Quality */}
              <div className="border-t border-slate-100 pt-3 space-y-3 dark:border-slate-800">
                <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 block">
                  Save as
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label htmlFor="output-format-select" className="text-[11px] font-bold text-slate-600 block dark:text-slate-400">
                      Format
                    </label>
                    <select
                      id="output-format-select"
                      value={outputFormat}
                      onChange={(e) => setOutputFormat(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-2 py-1.5 text-xs font-bold text-slate-700 mt-0.5 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-300"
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
                        <label htmlFor="quality-slider">Quality</label>
                        <span className="font-mono">{Math.round(outputQuality * 100)}%</span>
                      </div>
                      <input
                        id="quality-slider"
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

              {/* Reset Control */}
              <button
                type="button"
                onClick={resetAllTransforms}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-slate-200 py-2.5 text-xs font-bold text-slate-500 hover:border-indigo-300 hover:text-indigo-600 transition dark:border-slate-800 dark:text-slate-400 dark:hover:text-indigo-400"
              >
                <RotateCcw className="h-4 w-4" /> Reset Changes
              </button>
            </div>


            {/* Action Buttons */}
            <StickyActionBar>
              <ActionBtn
                onClick={handleDownloadCrop}
                disabled={isProcessing}
                className="w-full py-4 text-sm flex items-center justify-center gap-2 shadow-lg shadow-indigo-100"
              >
                <Download className="h-4 w-4" />
                {isProcessing ? 'Cropping...' : 'Crop and download'}
              </ActionBtn>
            </StickyActionBar>
          </div>
        </div>
      )}
    </div>
  );
}
