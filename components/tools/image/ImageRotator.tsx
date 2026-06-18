'use client';

import { useState, useCallback, useEffect } from 'react';
import { Download, FlipHorizontal, FlipVertical, RotateCcw, RotateCw, Trash2, LayoutGrid, Check } from 'lucide-react';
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
  rotation: number; // custom per image, initialized from global value
  flipH: boolean;
  flipV: boolean;
}

export default function ImageRotator({ tool }: ToolRendererProps) {
  const { success, error: toastError, info } = useToast();

  const [images, setImages] = useState<ImageFileItem[]>([]);
  const [selectedIdx, setSelectedIdx] = useState<number>(0);

  // Global settings which can be applied to all or single
  const [globalRotation, setGlobalRotation] = useState<number>(90);
  const [customAngle, setCustomAngle] = useState<number>(0);
  const [useCustomAngle, setUseCustomAngle] = useState<boolean>(false);
  const [globalFlipH, setGlobalFlipH] = useState<boolean>(false);
  const [globalFlipV, setGlobalFlipV] = useState<boolean>(false);

  const [isProcessing, setIsProcessing] = useState<boolean>(false);

  // Handle image files selection from DropZone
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
        rotation: useCustomAngle ? customAngle : globalRotation,
        flipH: globalFlipH,
        flipV: globalFlipV,
      });
    }

    setImages((prev) => [...prev, ...loadedItems]);
    success(`Uploaded ${files.length} images.`);
  };

  const handleRemoveImage = (idx: number) => {
    setImages((prev) => prev.filter((_, i) => i !== idx));
    if (selectedIdx >= images.length - 1) {
      setSelectedIdx(Math.max(0, images.length - 2));
    }
  };

  const handleClearAll = () => {
    setImages([]);
    setSelectedIdx(0);
    info('All images removed.');
  };

  // Sync global actions to the selected image or all images
  const applyRotation = (deg: number) => {
    setUseCustomAngle(false);
    setGlobalRotation(deg);
    setImages((prev) =>
      prev.map((item, i) => (i === selectedIdx ? { ...item, rotation: deg } : item))
    );
  };

  const applyCustomAngle = (deg: number) => {
    setUseCustomAngle(true);
    setCustomAngle(deg);
    setImages((prev) =>
      prev.map((item, i) => (i === selectedIdx ? { ...item, rotation: deg } : item))
    );
  };

  const toggleFlipH = () => {
    const nextVal = !globalFlipH;
    setGlobalFlipH(nextVal);
    setImages((prev) =>
      prev.map((item, i) => (i === selectedIdx ? { ...item, flipH: nextVal } : item))
    );
  };

  const toggleFlipV = () => {
    const nextVal = !globalFlipV;
    setGlobalFlipV(nextVal);
    setImages((prev) =>
      prev.map((item, i) => (i === selectedIdx ? { ...item, flipV: nextVal } : item))
    );
  };

  const applyToAll = () => {
    if (images.length === 0) return;
    const targetDeg = useCustomAngle ? customAngle : globalRotation;
    setImages((prev) =>
      prev.map((item) => ({
        ...item,
        rotation: targetDeg,
        flipH: globalFlipH,
        flipV: globalFlipV,
      }))
    );
    success('Settings applied to all uploaded images.');
  };

  // Generate rotated image blob using canvas
  const generateRotatedBlob = (item: ImageFileItem): Promise<Blob | null> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }

        const angleRad = (item.rotation * Math.PI) / 180;
        
        // Calculate new canvas boundaries to fit the rotated bounding box
        const absCos = Math.abs(Math.cos(angleRad));
        const absSin = Math.abs(Math.sin(angleRad));
        const newWidth = Math.round(item.width * absCos + item.height * absSin);
        const newHeight = Math.round(item.width * absSin + item.height * absCos);

        canvas.width = newWidth;
        canvas.height = newHeight;

        ctx.clearRect(0, 0, newWidth, newHeight);
        ctx.save();

        // Move target focus to canvas center
        ctx.translate(newWidth / 2, newHeight / 2);

        // Flips
        ctx.scale(item.flipH ? -1 : 1, item.flipV ? -1 : 1);

        // Rotation angles
        ctx.rotate(angleRad);

        // Draw centered image
        ctx.drawImage(img, -item.width / 2, -item.height / 2, item.width, item.height);

        ctx.restore();

        canvas.toBlob((blob) => {
          resolve(blob);
        }, item.file.type || 'image/png');
      };
      img.src = item.src;
    });
  };

  // Export processed outputs
  const handleExportAll = async () => {
    if (images.length === 0) return;
    setIsProcessing(true);
    let successCount = 0;
    const startMs = Date.now();

    try {
      if (images.length > 1 && typeof (window as any).JSZip !== 'undefined') {
        // ZIP exporter fallback
        const JSZip = (window as any).JSZip;
        const zip = new JSZip();

        for (const item of images) {
          const blob = await generateRotatedBlob(item);
          if (blob) {
            zip.file(`rotated_${item.file.name}`, blob);
            successCount++;
          }
        }

        const zipBlob = await zip.generateAsync({ type: 'blob' });
        const zipName = `rotated_images_${Date.now()}.zip`;
        exportOutputFile({
          blob: zipBlob,
          filename: zipName,
          mimeType: 'application/zip',
        });
        trackDownload(tool.id, zipName, zipBlob.size, Date.now() - startMs);
      } else {
        // Individual sequential downloads
        for (const item of images) {
          const blob = await generateRotatedBlob(item);
          if (blob) {
            const outName = `rotated_${item.file.name}`;
            exportOutputFile({
              blob,
              filename: outName,
              mimeType: item.file.type,
            });
            trackDownload(tool.id, outName, blob.size, Date.now() - startMs);
            successCount++;
          }
        }
      }

      trackSuccess(tool.id, Date.now() - startMs);
      success(`Successfully exported ${successCount} processed images.`);
    } catch (err: any) {
      trackError(tool.id, err.message || 'Rotation export failure');
      toastError(err.message || 'Failed to complete export rotation.');
    } finally {
      setIsProcessing(false);
    }
  };

  const activeImage = images[selectedIdx];

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Settings side panel */}
        <div className="lg:col-span-5 space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700">
              Rotator Configs
            </h3>
            {images.length > 0 && (
              <button
                type="button"
                onClick={handleClearAll}
                className="text-xs font-bold text-rose-600 hover:underline flex items-center gap-1"
              >
                <Trash2 className="h-3.5 w-3.5" /> Clear All
              </button>
            )}
          </div>

          <DropZone
            accept="image/*"
            allowMultiple={true}
            onFilesSelected={handleFilesSelected}
            label="Upload source images"
            sublabel="Upload single or multiple images to rotate in batch"
          />

          {images.length > 0 && (
            <div className="space-y-4 pt-2">
              {/* Presets buttons */}
              <div>
                <label className="tv-label">Rotation Presets</label>
                <div className="grid grid-cols-4 gap-2 mt-1">
                  {[
                    [0, '0°'],
                    [90, '90°'],
                    [180, '180°'],
                    [270, '270°'],
                  ].map(([deg, label]) => (
                    <button
                      key={deg}
                      type="button"
                      onClick={() => applyRotation(Number(deg))}
                      className={`rounded-xl border py-2 text-center text-xs font-bold transition-all ${
                        !useCustomAngle && globalRotation === deg
                          ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Custom Rotation Slider */}
              <div>
                <div className="flex justify-between text-xs font-bold text-slate-600">
                  <span>Custom Angle Slider</span>
                  <span className="font-mono">{useCustomAngle ? customAngle : 0}°</span>
                </div>
                <input
                  type="range"
                  min="-180"
                  max="180"
                  value={useCustomAngle ? customAngle : 0}
                  onChange={(e) => applyCustomAngle(Number(e.target.value))}
                  className="w-full h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer mt-1 accent-indigo-600"
                />
              </div>

              {/* Flips */}
              <div className="grid grid-cols-2 gap-3 pt-2">
                <button
                  type="button"
                  onClick={toggleFlipH}
                  className={`flex items-center justify-center gap-2 rounded-xl border py-2.5 text-xs font-bold transition-all ${
                    globalFlipH
                      ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <FlipHorizontal className="h-4 w-4" /> Flip Horiz
                </button>
                <button
                  type="button"
                  onClick={toggleFlipV}
                  className={`flex items-center justify-center gap-2 rounded-xl border py-2.5 text-xs font-bold transition-all ${
                    globalFlipV
                      ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <FlipVertical className="h-4 w-4" /> Flip Vert
                </button>
              </div>

              {/* Apply parameters to batch */}
              {images.length > 1 && (
                <button
                  type="button"
                  onClick={applyToAll}
                  className="w-full rounded-xl border border-dashed border-indigo-200 bg-indigo-50/20 py-2.5 text-xs font-bold text-indigo-600 hover:bg-indigo-50 transition"
                >
                  Apply Settings to All Uploaded
                </button>
              )}

              {/* Action buttons */}
              <div className="border-t border-slate-100 pt-4">
                <ActionBtn
                  onClick={handleExportAll}
                  disabled={isProcessing}
                  className="w-full py-3 text-sm flex items-center justify-center gap-2 shadow-md shadow-indigo-100"
                >
                  <Download className="h-4 w-4" />
                  {isProcessing
                    ? 'Processing...'
                    : images.length > 1
                    ? `Export Rotated (${images.length} Files)`
                    : 'Export & Save'}
                </ActionBtn>
              </div>
            </div>
          )}
        </div>

        {/* Live preview grid / workspace panel */}
        <div className="lg:col-span-7 space-y-4 flex flex-col min-h-[400px]">
          {images.length > 0 && (
            <div className="bg-slate-100 p-2.5 rounded-2xl flex items-center gap-2 overflow-x-auto max-w-full">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 pl-2 pr-4 shrink-0">
                Batch Images Queue ({images.length})
              </span>
              <div className="flex gap-2">
                {images.map((item, idx) => (
                  <div
                    key={idx}
                    onClick={() => setSelectedIdx(idx)}
                    className={`relative cursor-pointer h-12 w-12 rounded-lg border overflow-hidden shrink-0 transition ${
                      selectedIdx === idx ? 'border-indigo-600 ring-2 ring-indigo-100' : 'border-slate-200 bg-white'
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
                    >
                      <Trash2 className="h-2.5 w-2.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex-1 flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-slate-50/50 p-6">
            {!activeImage ? (
              <div className="text-center text-slate-400 max-w-xs">
                <LayoutGrid className="h-10 w-10 text-slate-300 mx-auto mb-2" />
                <p className="text-xs font-semibold">Upload one or more images on the left to rotate, flip, and download them in batch.</p>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-4 w-full max-w-md">
                <div className="relative border border-slate-200 bg-white p-2.5 rounded-xl shadow-sm overflow-hidden flex items-center justify-center min-h-[280px] w-full">
                  <img
                    src={activeImage.src}
                    alt="Current file preview"
                    style={{
                      transform: `rotate(${activeImage.rotation}deg) ${
                        activeImage.flipH ? 'scaleX(-1)' : ''
                      } ${activeImage.flipV ? 'scaleY(-1)' : ''}`,
                      transition: 'transform 0.15s ease-out',
                    }}
                    className="max-h-[250px] max-w-full object-contain rounded-lg"
                  />
                </div>
                <div className="flex items-center justify-between w-full text-[10px] text-slate-400 font-mono">
                  <span>Name: {activeImage.file.name}</span>
                  <span>
                    Dim: {activeImage.width}×{activeImage.height}px
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
