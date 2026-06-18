'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Download, FlipHorizontal, FlipVertical, RotateCcw, ZoomIn, ZoomOut, Check, Eye, Trash2, Sliders } from 'lucide-react';
import { DropZone } from '@/components/tools/shared/DropZone';
import { ActionBtn } from '@/components/tools/shared/ActionBtn';
import { useToast } from '@/lib/hooks/useToast';
import { exportOutputFile } from '@/lib/tool-utils';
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

export default function ImageCropper({ tool }: ToolRendererProps) {
  const { success, error: toastError, info } = useToast();

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageSrc, setImageSrc] = useState<string>('');
  const [naturalWidth, setNaturalWidth] = useState<number>(0);
  const [naturalHeight, setNaturalHeight] = useState<number>(0);

  // Crop configuration states
  const [cropBox, setCropBox] = useState<CropBox>({ x: 10, y: 10, w: 80, h: 80 });
  const [aspectPreset, setAspectPreset] = useState<string>('free');
  const [zoom, setZoom] = useState<number>(1);
  const [rotation, setRotation] = useState<number>(0);
  const [flipH, setFlipH] = useState<boolean>(false);
  const [flipV, setFlipV] = useState<boolean>(false);

  // UX states
  const [compareMode, setCompareMode] = useState<boolean>(false);
  const [previewSrc, setPreviewSrc] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);

  const cropContainerRef = useRef<HTMLDivElement | null>(null);
  const sourceImageRef = useRef<HTMLImageElement | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);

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
    };
    reader.readAsDataURL(file);
  };

  const handleClearImage = () => {
    setImageFile(null);
    setImageSrc('');
    setNaturalWidth(0);
    setNaturalHeight(0);
    setPreviewSrc('');
    info('Workspace cleared.');
  };

  const handleImageLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    setNaturalWidth(img.naturalWidth);
    setNaturalHeight(img.naturalHeight);
  };

  // Dragging cropbox boundaries
  const startDrag = (e: React.MouseEvent | React.TouchEvent, handle: string) => {
    e.preventDefault();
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
      if (!sourceImageRef.current) {
        resolve(null);
        return;
      }

      const img = new Image();
      img.onload = () => {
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
        const outW = Math.round(wPx * zoom);
        const outH = Math.round(hPx * zoom);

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
        ctx.drawImage(
          img,
          xPx,
          yPx,
          wPx,
          hPx,
          -outW / 2,
          -outH / 2,
          outW,
          outH
        );

        ctx.restore();

        canvas.toBlob((blob) => {
          resolve(blob);
        }, imageFile?.type || 'image/png');
      };
      img.src = imageSrc;
    });
  }, [imageSrc, cropBox, naturalWidth, naturalHeight, zoom, rotation, flipH, flipV, imageFile]);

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
    setIsProcessing(true);
    const startMs = Date.now();

    try {
      const blob = await generateCroppedBlob();
      if (!blob) throw new Error('Failed to generate crop output.');

      const outputName = `cropped_${imageFile.name}`;
      exportOutputFile({
        blob,
        filename: outputName,
        mimeType: imageFile.type,
      });

      trackDownload(tool.id, outputName, blob.size, Date.now() - startMs);
      trackSuccess(tool.id, Date.now() - startMs);
      success('Image cropped successfully.');
    } catch (err: any) {
      trackError(tool.id, err.message || 'Crop failure');
      toastError(err.message || 'Could not crop image.');
    } finally {
      setIsProcessing(false);
    }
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
    <div className="space-y-6 pb-20 md:pb-0">
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Settings Side Panel */}
        <div className="lg:col-span-5 space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700">
              Crop Designer Panel
            </h3>
            {imageSrc && (
              <button
                type="button"
                onClick={handleClearImage}
                className="text-xs font-bold text-rose-600 hover:underline flex items-center gap-1"
              >
                <Trash2 className="h-3.5 w-3.5" /> Clear Image
              </button>
            )}
          </div>

          {!imageSrc ? (
            <DropZone
              accept="image/*"
              onFilesSelected={handleFilesSelected}
              label="Upload source image to crop"
              sublabel="Supports JPG, JPEG, PNG, and WEBP formats up to 25MB"
            />
          ) : (
            <div className="space-y-4">
              {/* Presets Grid */}
              <div>
                <label className="tv-label">Aspect Ratio Presets</label>
                <div className="grid grid-cols-2 gap-2 mt-1 sm:grid-cols-3">
                  {ASPECT_RATIO_PRESETS.map((preset) => (
                    <button
                      key={preset.value}
                      type="button"
                      onClick={() => handlePresetChange(preset.value)}
                      className={`rounded-xl border px-3 py-2 text-left text-xs font-bold transition-all ${
                        aspectPreset === preset.value
                          ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-indigo-200 hover:bg-slate-50'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Sliders and Flips */}
              <div className="border-t border-slate-100 pt-4 space-y-4">
                <div className="flex items-center gap-2">
                  <Sliders className="h-4 w-4 text-slate-400" />
                  <span className="text-xs font-black uppercase tracking-wider text-slate-500">
                    Transformations
                  </span>
                </div>

                {/* Rotation angle */}
                <div>
                  <div className="flex justify-between text-xs font-bold text-slate-600">
                    <span>Rotate Angle</span>
                    <span className="font-mono">{rotation}°</span>
                  </div>
                  <input
                    type="range"
                    min="-180"
                    max="180"
                    value={rotation}
                    onChange={(e) => setRotation(Number(e.target.value))}
                    className="w-full h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer mt-1 accent-indigo-600"
                  />
                </div>

                {/* Zoom factor */}
                <div>
                  <div className="flex justify-between text-xs font-bold text-slate-600">
                    <span>DPI Output Zoom</span>
                    <span className="font-mono">{zoom.toFixed(1)}x</span>
                  </div>
                  <input
                    type="range"
                    min="1.0"
                    max="4.0"
                    step="0.1"
                    value={zoom}
                    onChange={(e) => setZoom(Number(e.target.value))}
                    className="w-full h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer mt-1 accent-indigo-600"
                  />
                </div>

                {/* Flips */}
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setFlipH(!flipH)}
                    className={`flex items-center justify-center gap-2 rounded-xl border py-2.5 text-xs font-bold transition-all ${
                      flipH
                        ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <FlipHorizontal className="h-4 w-4" /> Flip Horiz
                  </button>
                  <button
                    type="button"
                    onClick={() => setFlipV(!flipV)}
                    className={`flex items-center justify-center gap-2 rounded-xl border py-2.5 text-xs font-bold transition-all ${
                      flipV
                        ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <FlipVertical className="h-4 w-4" /> Flip Vert
                  </button>
                </div>
              </div>

              {/* Reset Control */}
              <div className="pt-2">
                <button
                  type="button"
                  onClick={resetAllTransforms}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 py-2.5 text-xs font-bold text-slate-500 hover:border-slate-400 hover:text-slate-700 transition"
                >
                  <RotateCcw className="h-4 w-4" /> Reset All Changes
                </button>
              </div>

              {/* Action output buttons */}
              <div className="border-t border-slate-100 pt-4 flex gap-2">
                <StickyActionBar>
                  <ActionBtn
                    onClick={handleDownloadCrop}
                    disabled={isProcessing}
                    className="flex-1 py-3 text-sm flex items-center justify-center gap-2 shadow-md shadow-indigo-100 md:max-w-xs"
                  >
                    <Download className="h-4 w-4" />
                    {isProcessing ? 'Cropping...' : 'Export & Save'}
                  </ActionBtn>
                </StickyActionBar>
              </div>
            </div>
          )}
        </div>

        {/* Live Canvas Preview Panel */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          {imageSrc && (
            <div className="flex items-center justify-between bg-slate-100 p-2.5 rounded-2xl">
              <span className="text-xs font-bold text-slate-600 px-2">
                {compareMode ? 'Preview of Cropped Outcome' : 'Crop Boundaries Drag Area'}
              </span>
              <button
                type="button"
                onClick={() => setCompareMode(!compareMode)}
                className={`flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
                  compareMode
                    ? 'bg-indigo-600 text-white shadow'
                    : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
                }`}
              >
                <Eye className="h-3.5 w-3.5" />
                {compareMode ? 'View Boundaries Editor' : 'Live Preview Cropped'}
              </button>
            </div>
          )}

          <div className="flex-1 flex items-center justify-center rounded-2xl border border-slate-200 bg-slate-50/50 p-6 min-h-[350px]">
            {!imageSrc ? (
              <div className="text-center text-slate-400 max-w-xs">
                <span className="text-4xl block mb-2">✂️</span>
                <p className="text-xs font-medium">Upload an image on the left to activate the interactive crop boundaries overlay.</p>
              </div>
            ) : compareMode ? (
              // Live cropped output preview panel
              <div className="flex flex-col items-center gap-4 w-full">
                {previewSrc ? (
                  <img
                    src={previewSrc}
                    alt="Cropped preview"
                    className="max-h-[380px] object-contain rounded-xl border border-slate-200 shadow bg-white"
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
                className="relative select-none max-h-[380px] w-full flex items-center justify-center"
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
                  className="max-h-[350px] max-w-full object-contain rounded-xl shadow border border-slate-200 bg-white"
                />

                {/* Bounding box wrapper */}
                <div
                  style={{
                    left: `${cropBox.x}%`,
                    top: `${cropBox.y}%`,
                    width: `${cropBox.w}%`,
                    height: `${cropBox.h}%`,
                  }}
                  className="absolute border-2 border-indigo-600 shadow-[0_0_0_9999px_rgba(0,0,0,0.6)] cursor-move"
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
                    className="absolute -left-2 -top-2 h-4 w-4 rounded-full border-2 border-white bg-indigo-600 cursor-nwse-resize shadow"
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
                    className="absolute -right-2 -top-2 h-4 w-4 rounded-full border-2 border-white bg-indigo-600 cursor-nesw-resize shadow"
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
                    className="absolute -left-2 -bottom-2 h-4 w-4 rounded-full border-2 border-white bg-indigo-600 cursor-nesw-resize shadow"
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
                    className="absolute -right-2 -bottom-2 h-4 w-4 rounded-full border-2 border-white bg-indigo-600 cursor-nwse-resize shadow"
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
