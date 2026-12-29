'use client';

import { useMemo, useState, useEffect, useRef } from 'react';
import { useToolState } from '@/hooks/useToolState';
import type { Tool } from '@/lib/catalog';
import { ActionBtn } from '@/components/tools/shared/ActionBtn';
import { DropZone } from '@/components/tools/shared/DropZone';
import { PreviewPanel } from '@/components/tools/shared/PreviewPanel';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';
import { Image as ImageIcon, Columns, Move, Layers, Activity, AlertCircle, RefreshCw } from 'lucide-react';
import type { ToolResultSummary } from '@/lib/tool-types';

type CompareMode = 'side-by-side' | 'split-slider' | 'overlay' | 'difference';

type Props = {
  tool: Tool;
  onResultChange?: (result: ToolResultSummary | null) => void;
};

export default function ImageDiffViewer({ tool, onResultChange }: Props) {
  const [imageA, setImageA] = useState<string | null>(null);
  const [imageB, setImageB] = useState<string | null>(null);
  const [fileAName, setFileAName] = useState<string>('');
  const [fileBName, setFileBName] = useState<string>('');
  const [compareMode, setCompareMode] = useState<CompareMode>('side-by-side');
  
  // Slider position (0 to 100 %) for curtain/split-slider mode
  const [sliderPos, setSliderPos] = useState<number>(50);
  const sliderContainerRef = useRef<HTMLDivElement>(null);
  const isDraggingRef = useRef<boolean>(false);

  // Opacity (0 to 1) for overlay mode
  const [opacity, setOpacity] = useState<number>(0.5);

  // Pixel delta details
  const [matchPercentage, setMatchPercentage] = useState<number | null>(null);
  const [differentPixels, setDifferentPixels] = useState<number | null>(null);
  const [totalPixels, setTotalPixels] = useState<number | null>(null);
  const diffCanvasRef = useRef<HTMLCanvasElement>(null);

  // Clean up Object URLs on unmount
  useEffect(() => {
    return () => {
      if (imageA) URL.revokeObjectURL(imageA);
      if (imageB) URL.revokeObjectURL(imageB);
    };
  }, []);

  // Compute pixel delta using canvas when both images are loaded
  useEffect(() => {
    if (!imageA || !imageB || compareMode !== 'difference') return;

    const imgA = new window.Image();
    const imgB = new window.Image();
    let loadedCount = 0;

    const runDiff = () => {
      loadedCount++;
      if (loadedCount < 2) return;

      const canvas = diffCanvasRef.current;
      if (!canvas) return;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Use bounding box of both images or Image A size
      const w = imgA.width;
      const h = imgA.height;
      canvas.width = w;
      canvas.height = h;

      // Draw first image
      ctx.drawImage(imgA, 0, 0, w, h);
      const imgDataA = ctx.getImageData(0, 0, w, h);

      // Draw difference using compositing
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(imgA, 0, 0, w, h);
      ctx.globalCompositeOperation = 'difference';
      ctx.drawImage(imgB, 0, 0, w, h);
      
      const diffData = ctx.getImageData(0, 0, w, h);
      
      // Reset composite operation for future renders
      ctx.globalCompositeOperation = 'source-over';

      // Count pixels that differ by a threshold (e.g. diff value > 10)
      const dataA = imgDataA.data;
      const dataDiff = diffData.data;
      let diffCount = 0;
      const total = w * h;

      for (let i = 0; i < dataDiff.length; i += 4) {
        const rDiff = dataDiff[i];
        const gDiff = dataDiff[i+1];
        const bDiff = dataDiff[i+2];
        const aDiff = dataDiff[i+3];

        if (rDiff > 10 || gDiff > 10 || bDiff > 10 || aDiff > 10) {
          diffCount++;
          // Paint differing pixels in red in the diff canvas visualizer for highlighting
          dataDiff[i] = 239;     // R
          dataDiff[i+1] = 68;    // G
          dataDiff[i+2] = 68;    // B
          dataDiff[i+3] = 255;   // A
        } else {
          // Fade matching pixels to low opacity gray
          dataDiff[i] = 15;
          dataDiff[i+1] = 23;
          dataDiff[i+2] = 42;
          dataDiff[i+3] = 40;
        }
      }

      ctx.putImageData(diffData, 0, 0);

      const score = Math.max(0, 100 * (1 - diffCount / total));
      setMatchPercentage(score);
      setDifferentPixels(diffCount);
      setTotalPixels(total);

      onResultChange?.({
        title: 'Image Pixel Comparison Summary',
        modeLabel: 'Pixel Difference',
        statusLabel: `Match: ${score.toFixed(2)}%`,
        status: 'success',
      });
    };

    imgA.onload = runDiff;
    imgB.onload = runDiff;
    imgA.src = imageA;
    imgB.src = imageB;
  }, [imageA, imageB, compareMode]);

  // Handle curtain slider mouse/touch drag triggers
  const handleSliderMove = (clientX: number) => {
    if (!sliderContainerRef.current) return;
    const rect = sliderContainerRef.current.getBoundingClientRect();
    const x = clientX - rect.left;
    const pct = Math.max(0, Math.min(100, (x / rect.width) * 100));
    setSliderPos(pct);
  };

  const handleMouseDown = () => {
    isDraggingRef.current = true;
  };

  useEffect(() => {
    const handleGlobalMouseUp = () => {
      isDraggingRef.current = false;
    };
    const handleGlobalMouseMove = (e: MouseEvent) => {
      if (isDraggingRef.current) {
        handleSliderMove(e.clientX);
      }
    };

    window.addEventListener('mouseup', handleGlobalMouseUp);
    window.addEventListener('mousemove', handleGlobalMouseMove);
    return () => {
      window.removeEventListener('mouseup', handleGlobalMouseUp);
      window.removeEventListener('mousemove', handleGlobalMouseMove);
    };
  }, []);

  const handleFileDropA = (files: File[]) => {
    if (!files.length) return;
    if (imageA) URL.revokeObjectURL(imageA);
    setImageA(URL.createObjectURL(files[0]));
    setFileAName(files[0].name);
  };

  const handleFileDropB = (files: File[]) => {
    if (!files.length) return;
    if (imageB) URL.revokeObjectURL(imageB);
    setImageB(URL.createObjectURL(files[0]));
    setFileBName(files[0].name);
  };

  const clearImages = () => {
    if (imageA) URL.revokeObjectURL(imageA);
    if (imageB) URL.revokeObjectURL(imageB);
    setImageA(null);
    setImageB(null);
    setFileAName('');
    setFileBName('');
    setMatchPercentage(null);
    setDifferentPixels(null);
    setTotalPixels(null);
    onResultChange?.(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row gap-4 justify-between items-start md:items-center">
        <div>
          <h2 className="text-xl font-bold flex items-center gap-2">
            <ImageIcon className="h-5 w-5 text-indigo-505" /> Image Diff Comparison Studio
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Compare two images using side-by-side panels, sliding split screen overlays, or pixel level diff algorithms.
          </p>
        </div>
        
        {(imageA || imageB) && (
          <button
            onClick={clearImages}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 border border-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 dark:border-slate-800 rounded-lg text-xs font-bold text-slate-600 dark:text-slate-350 transition"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Clear / Reset
          </button>
        )}
      </div>

      {!imageA || !imageB ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-450 dark:text-slate-400 uppercase tracking-wider block">Image A (Original Base)</label>
            {imageA ? (
              <div className="border border-slate-200 dark:border-slate-800 rounded-2xl p-4 bg-slate-50/50 dark:bg-slate-950/20 text-center relative">
                <img src={imageA} alt="Base" className="max-h-48 mx-auto object-contain rounded-lg" />
                <span className="block text-xs font-semibold mt-2 truncate text-slate-500">{fileAName}</span>
              </div>
            ) : (
              <DropZone
                accept="image/png,image/jpeg,image/webp,image/avif,image/bmp"
                onFiles={handleFileDropA}
                multiple={false}
                label="Drop Base Image here"
              />
            )}
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-450 dark:text-slate-400 uppercase tracking-wider block">Image B (Modified/Compressed)</label>
            {imageB ? (
              <div className="border border-slate-200 dark:border-slate-800 rounded-2xl p-4 bg-slate-50/50 dark:bg-slate-950/20 text-center relative">
                <img src={imageB} alt="Modified" className="max-h-48 mx-auto object-contain rounded-lg" />
                <span className="block text-xs font-semibold mt-2 truncate text-slate-500">{fileBName}</span>
              </div>
            ) : (
              <DropZone
                accept="image/png,image/jpeg,image/webp,image/avif,image/bmp"
                onFiles={handleFileDropB}
                multiple={false}
                label="Drop Compare Image here"
              />
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Comparison Mode Toggles */}
          <div className="flex flex-wrap gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
            {[
              { id: 'side-by-side', label: 'Side-by-Side', icon: Columns },
              { id: 'split-slider', label: 'Split Slider', icon: Move },
              { id: 'overlay', label: 'Opacity Overlay', icon: Layers },
              { id: 'difference', label: 'Pixel Difference', icon: Activity },
            ].map((mode) => {
              const Icon = mode.icon;
              const isActive = compareMode === mode.id;
              return (
                <button
                  key={mode.id}
                  onClick={() => setCompareMode(mode.id as CompareMode)}
                  className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition ${
                    isActive
                      ? 'bg-indigo-650 text-white shadow-lg shadow-indigo-600/20'
                      : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-850 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-350'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {mode.label}
                </button>
              );
            })}
          </div>

          {/* Render Diff Layout Box */}
          <div className="border border-slate-200 dark:border-slate-800 rounded-3xl overflow-hidden bg-slate-950/20 relative flex items-center justify-center p-4 min-h-[400px]">
            {compareMode === 'side-by-side' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full h-full">
                <div className="text-center space-y-2">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">{fileAName}</span>
                  <div className="border border-slate-800 rounded-2xl p-2 bg-slate-950/40 flex items-center justify-center min-h-[300px]">
                    <img src={imageA} alt="Image A" className="max-h-[350px] object-contain rounded" />
                  </div>
                </div>
                <div className="text-center space-y-2">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">{fileBName}</span>
                  <div className="border border-slate-800 rounded-2xl p-2 bg-slate-950/40 flex items-center justify-center min-h-[300px]">
                    <img src={imageB} alt="Image B" className="max-h-[350px] object-contain rounded" />
                  </div>
                </div>
              </div>
            )}

            {compareMode === 'split-slider' && (
              <div 
                ref={sliderContainerRef}
                className="relative select-none overflow-hidden max-w-full rounded-2xl border border-slate-800 flex items-center justify-center cursor-ew-resize"
                style={{ height: '380px', width: '600px' }}
                onTouchMove={(e) => handleSliderMove(e.touches[0].clientX)}
              >
                {/* Image A (Base) in background */}
                <img 
                  src={imageA} 
                  alt="A" 
                  className="absolute inset-0 w-full h-full object-cover pointer-events-none" 
                />

                {/* Image B in overlay, cropped horizontally by sliderPos */}
                <div 
                  className="absolute inset-0 overflow-hidden pointer-events-none"
                  style={{ width: `${sliderPos}%` }}
                >
                  <img 
                    src={imageB} 
                    alt="B" 
                    className="absolute inset-0 w-full h-full object-cover"
                    style={{ width: '600px', maxWidth: 'none' }} // lock dimensions to container
                  />
                </div>

                {/* Drag handler line */}
                <div 
                  className="absolute top-0 bottom-0 w-[3px] bg-indigo-500 cursor-ew-resize z-20 flex items-center justify-center shadow-lg"
                  style={{ left: `${sliderPos}%` }}
                  onMouseDown={handleMouseDown}
                >
                  <div className="h-7 w-7 rounded-full bg-indigo-600 border border-indigo-400 flex items-center justify-center text-white shadow-xl">
                    <Move className="h-3 w-3" />
                  </div>
                </div>
              </div>
            )}

            {compareMode === 'overlay' && (
              <div className="relative border border-slate-800 rounded-2xl overflow-hidden" style={{ height: '350px', width: '600px' }}>
                <img src={imageA} alt="A" className="absolute inset-0 w-full h-full object-cover" />
                <img 
                  src={imageB} 
                  alt="B" 
                  className="absolute inset-0 w-full h-full object-cover transition-opacity duration-100" 
                  style={{ opacity }}
                />
              </div>
            )}

            {compareMode === 'difference' && (
              <div className="w-full flex flex-col items-center justify-center space-y-4">
                {matchPercentage !== null && (
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4 w-full max-w-lg mb-2">
                    <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4 text-center">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Match Score</span>
                      <span className="text-xl font-bold text-indigo-400 mt-1 block">{matchPercentage.toFixed(2)}%</span>
                    </div>
                    <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4 text-center">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Differing Pixels</span>
                      <span className="text-xl font-bold text-red-400 mt-1 block">{differentPixels?.toLocaleString('en-US')}</span>
                    </div>
                    <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4 text-center col-span-2 md:col-span-1">
                      <span className="text-[10px] font-bold text-slate-450 uppercase tracking-wider block">Resolution</span>
                      <span className="text-xl font-bold text-slate-300 mt-1 block">{totalPixels?.toLocaleString('en-US')} total</span>
                    </div>
                  </div>
                )}
                
                <div className="border border-red-900/40 rounded-2xl p-2 bg-slate-950/40 max-w-[600px] flex items-center justify-center">
                  <canvas ref={diffCanvasRef} className="max-h-[300px] object-contain rounded" />
                </div>
                <div className="text-[10px] text-slate-500 font-semibold flex items-center gap-1">
                  <AlertCircle className="h-3 w-3 text-red-500" />
                  Red areas highlight pixel coordinates that differ from the base image.
                </div>
              </div>
            )}
          </div>

          {/* Sliders for Control Modes */}
          {compareMode === 'overlay' && (
            <div className="p-4 bg-slate-50/50 dark:bg-slate-950/20 border border-slate-200 dark:border-slate-850 rounded-2xl flex flex-col gap-2">
              <div className="flex justify-between items-center text-xs font-semibold">
                <span className="text-slate-500">Overlay Opacity (Image B)</span>
                <span className="text-indigo-650 dark:text-indigo-400 font-bold">{Math.round(opacity * 100)}%</span>
              </div>
              <input aria-label="Overlay Opacity (Image B)" 
                type="range" 
                min="0" 
                max="1" 
                step="0.01" 
                value={opacity} 
                onChange={(e) => setOpacity(Number(e.target.value))} 
                className="w-full h-1.5 bg-slate-200 dark:bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-600"
              />
            </div>
          )}

          {compareMode === 'split-slider' && (
            <div className="p-4 bg-slate-50/50 dark:bg-slate-950/20 border border-slate-200 dark:border-slate-850 rounded-2xl flex flex-col gap-2">
              <div className="flex justify-between items-center text-xs font-semibold">
                <span className="text-slate-500">Drag or Adjust Curtain Slider</span>
                <span className="text-indigo-650 dark:text-indigo-400 font-bold">{Math.round(sliderPos)}%</span>
              </div>
              <input aria-label="Drag or Adjust Curtain Slider" 
                type="range" 
                min="0" 
                max="100" 
                step="1" 
                value={sliderPos} 
                onChange={(e) => setSliderPos(Number(e.target.value))} 
                className="w-full h-1.5 bg-slate-200 dark:bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-600"
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
