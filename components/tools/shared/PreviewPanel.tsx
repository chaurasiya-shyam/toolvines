import NextImage from 'next/image';
import { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { X, ZoomIn, ZoomOut, Crop, Check, RotateCw, FlipHorizontal, FlipVertical, Download } from 'lucide-react';

export function PreviewPanel({
  title,
  src,
  alt,
  emptyLabel,
  onCrop,
  cropAspectRatio = 'free',
}: {
  title: string;
  src?: string;
  alt: string;
  emptyLabel: string;
  onCrop?: (croppedBlob: Blob, croppedDataUrl: string) => void;
  cropAspectRatio?: number | 'free';
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isCropping, setIsCropping] = useState(false);
  const [cropBox, setCropBox] = useState({ x: 10, y: 10, w: 80, h: 80 });
  const [localAspectRatio, setLocalAspectRatio] = useState<number | 'free'>('free');
  const aspectRatio = cropAspectRatio !== 'free' ? cropAspectRatio : localAspectRatio;
  const [renderedWidth, setRenderedWidth] = useState(0);
  const [renderedHeight, setRenderedHeight] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [flipH, setFlipH] = useState(false);
  const [flipV, setFlipV] = useState(false);
  const [mounted, setMounted] = useState(false);

  function closeModal() {
    setIsOpen(false);
    setIsCropping(false);
    setZoom(1);
    setRotation(0);
    setFlipH(false);
    setFlipV(false);
  }

  const cropContainerRef = useRef<HTMLDivElement | null>(null);
  const sourceImageRef = useRef<HTMLImageElement | null>(null);

  const updateRenderedSize = useCallback(() => {
    if (sourceImageRef.current) {
      setRenderedWidth(sourceImageRef.current.clientWidth);
      setRenderedHeight(sourceImageRef.current.clientHeight);
    }
  }, []);

  const handleImageLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    setRenderedWidth(img.clientWidth);
    setRenderedHeight(img.clientHeight);
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      setMounted(true);
    }, 0);
    return () => clearTimeout(timer);
  }, []);


  useEffect(() => {
    if (isCropping) {
      window.addEventListener('resize', updateRenderedSize);
      const timer = setTimeout(updateRenderedSize, 100);
      return () => {
        window.removeEventListener('resize', updateRenderedSize);
        clearTimeout(timer);
      };
    }
  }, [isCropping, updateRenderedSize]);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        closeModal();
      }
    }
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  useEffect(() => {
    if (isCropping && typeof aspectRatio === 'number') {
      const timer = setTimeout(() => {
        const rect = cropContainerRef.current?.getBoundingClientRect();
        if (rect) {
          const containerRatio = rect.width / rect.height;
          let targetW = 80;
          let targetH = (targetW * containerRatio) / aspectRatio;
          if (targetH > 80) {
            targetH = 80;
            targetW = (targetH * aspectRatio) / containerRatio;
          }
          setCropBox({
            x: (100 - targetW) / 2,
            y: (100 - targetH) / 2,
            w: targetW,
            h: targetH,
          });
        }
      }, 150);
      return () => clearTimeout(timer);
    }
  }, [isCropping, aspectRatio]);

  const startDrag = (e: React.MouseEvent | React.TouchEvent, handle: string) => {
    if (e.cancelable && !('touches' in e)) {
      e.preventDefault();
    }
    const isTouch = 'touches' in e;
    const clientX = isTouch ? e.touches[0].clientX : e.clientX;
    const clientY = isTouch ? e.touches[0].clientY : e.clientY;

    const initialBox = { ...cropBox };
    const rect = cropContainerRef.current?.getBoundingClientRect();
    if (!rect) return;

    const containerRatio = rect.width / rect.height;

    const onMove = (moveEvent: MouseEvent | TouchEvent) => {
      if (moveEvent.cancelable) {
        moveEvent.preventDefault();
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

        if (typeof aspectRatio === 'number') {
          const targetH = (newBox.w * containerRatio) / aspectRatio;
          if (newBox.y + targetH <= 100) {
            newBox.h = targetH;
            if (handle.includes('t') || handle === 'nw' || handle === 'ne') {
              newBox.y = initialBox.y + initialBox.h - newBox.h;
            }
          } else {
            newBox.h = 100 - newBox.y;
            newBox.w = (newBox.h * aspectRatio) / containerRatio;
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

  const handleApplyCrop = () => {
    if (!src || !sourceImageRef.current) return;
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const naturalW = img.naturalWidth;
      const naturalH = img.naturalHeight;

      const xPx = (cropBox.x / 100) * naturalW;
      const yPx = (cropBox.y / 100) * naturalH;
      const wPx = (cropBox.w / 100) * naturalW;
      const hPx = (cropBox.h / 100) * naturalH;

      canvas.width = wPx;
      canvas.height = hPx;
      ctx.drawImage(img, xPx, yPx, wPx, hPx, 0, 0, wPx, hPx);

      canvas.toBlob((blob) => {
        if (blob) {
          const url = URL.createObjectURL(blob);
          onCrop?.(blob, url);
        }
        setIsCropping(false);
        closeModal();
        setIsOpen(false);
      }, 'image/png');
    };
    img.src = src;
  };

  return (
    <>
      <div className="w-full min-w-0 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-950/40">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{title}</p>
        <div className="relative h-44 w-full overflow-hidden rounded-lg bg-[conic-gradient(#e2e8f0_25%,#f8fafc_25%,#f8fafc_50%,#e2e8f0_50%,#e2e8f0_75%,#f8fafc_75%)] bg-size-[16px_16px] sm:h-52">
          {src ? (
            <div 
              className="group relative w-full h-full cursor-zoom-in" 
              onClick={() => setIsOpen(true)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') setIsOpen(true); }}
            >
              <NextImage src={src} alt={alt} fill unoptimized className="object-contain transition-transform duration-200 group-hover:scale-[1.02]" />
              <div className="absolute inset-0 bg-slate-950/20 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity duration-200">
                <span className="bg-white/95 px-3 py-1.5 rounded-lg text-xs font-bold text-slate-800 shadow-sm flex items-center gap-1.5 dark:bg-slate-900 dark:text-slate-200">
                  <ZoomIn className="h-3.5 w-3.5" /> Click to Preview
                </span>
              </div>
            </div>
          ) : (
            <div className="flex h-full items-center justify-center bg-white text-sm text-slate-500 dark:bg-slate-900 dark:text-slate-400">{emptyLabel}</div>
          )}
        </div>
      </div>

      {isOpen && src && mounted && createPortal(
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs animate-fade-in"
          role="dialog"
          aria-modal="true"
          onClick={() => closeModal()}
        >
          <div
            className="relative flex flex-col bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[85vh] overflow-hidden border border-slate-200 animate-scale-up dark:bg-slate-900 dark:border-slate-800"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 p-4 bg-slate-50 dark:border-slate-800 dark:bg-slate-950/40">
              <div className="flex items-center gap-2 pr-4 min-w-0 flex-1">
                <h3 className="text-sm font-semibold text-slate-800 truncate max-w-[200px] sm:max-w-xs dark:text-slate-200">{alt}</h3>
                {onCrop && (
                  <div className="flex items-center gap-1.5 shrink-0 ml-3">
                    {isCropping ? (
                      <>
                        {cropAspectRatio === 'free' ? (
                          <select aria-label="Aspect ratio"
                            value={aspectRatio === 'free' ? 'free' : String(aspectRatio)}
                            onChange={(e) => {
                              const val = e.target.value;
                              if (val === 'free') {
                                setLocalAspectRatio('free');
                              } else {
                                const num = Number(val);
                                setLocalAspectRatio(num);
                                const rect = cropContainerRef.current?.getBoundingClientRect();
                                if (rect) {
                                  const containerRatio = rect.width / rect.height;
                                  let targetW = 60;
                                  let targetH = (targetW * containerRatio) / num;
                                  if (targetH > 80) {
                                    targetH = 80;
                                    targetW = (targetH * num) / containerRatio;
                                  }
                                  setCropBox({
                                    x: (100 - targetW) / 2,
                                    y: (100 - targetH) / 2,
                                    w: targetW,
                                    h: targetH,
                                  });
                                }
                              }
                            }}
                            className="text-[10px] sm:text-xs font-bold text-slate-600 bg-white border border-slate-200 rounded-lg px-2 py-1 outline-hidden dark:text-slate-400 dark:bg-slate-900 dark:border-slate-800"
                          >
                            <option value="free">Free Ratio</option>
                            <option value="1">1:1 Square</option>
                            <option value="1.7777777777777777">16:9 Wide</option>
                            <option value="0.5625">9:16 Portrait</option>
                            <option value="1.3333333333333333">4:3 Standard</option>
                          </select>
                        ) : (
                          <span className="text-[10px] sm:text-xs font-bold text-indigo-600 bg-indigo-50 border border-indigo-200 rounded-lg px-2.5 py-1 select-none dark:text-indigo-400 dark:bg-indigo-950/40 dark:border-indigo-800">
                            Locked Ratio
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={handleApplyCrop}
                          className="inline-flex items-center gap-1 bg-indigo-600 hover:bg-indigo-700 text-white px-2.5 py-1 rounded-lg text-xs font-bold shadow-sm transition"
                        >
                          <Check className="h-3.5 w-3.5" /> Apply
                        </button>
                        <button
                          type="button"
                          onClick={() => { setIsCropping(false); setCropBox({ x: 10, y: 10, w: 80, h: 80 }); }}
                          className="inline-flex items-center gap-1 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 px-2.5 py-1 rounded-lg text-xs font-bold transition dark:bg-slate-900 dark:hover:bg-slate-800 dark:border-slate-800 dark:text-slate-300"
                        >
                          <X className="h-3.5 w-3.5" /> Cancel
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setIsCropping(true)}
                        className="inline-flex items-center gap-1 bg-white hover:bg-slate-100 border border-slate-200 text-indigo-600 hover:text-indigo-700 px-2.5 py-1 rounded-lg text-xs font-bold transition shadow-xs dark:bg-slate-900 dark:hover:bg-slate-800 dark:border-slate-800 dark:text-indigo-400 dark:hover:text-indigo-300"
                      >
                        <Crop className="h-3.5 w-3.5" /> Crop Image
                      </button>
                    )}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => closeModal()}
                className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-500 hover:text-slate-700 transition focus:outline-hidden focus:ring-2 focus:ring-indigo-500 dark:text-slate-400 dark:hover:text-slate-200"
                aria-label="Close preview"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-grow overflow-auto p-6 bg-slate-100/50 flex items-center justify-center dark:bg-slate-800">
              {isCropping ? (
                <div
                  ref={cropContainerRef}
                  style={{
                    width: renderedWidth ? `${renderedWidth}px` : 'auto',
                    height: renderedHeight ? `${renderedHeight}px` : 'auto',
                  }}
                  className="relative select-none overflow-hidden max-h-[60vh] max-w-full flex items-center justify-center"
                >
                  <img
                    ref={sourceImageRef}
                    src={src}
                    alt={alt}
                    onLoad={handleImageLoad}
                    className="max-h-[60vh] max-w-full object-contain rounded-lg shadow-sm border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
                  />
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
                    {/* Grid Lines */}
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

                    {/* Corner Handles */}
                    <div onMouseDown={(e) => { e.stopPropagation(); startDrag(e, 'nw'); }} onTouchStart={(e) => { e.stopPropagation(); startDrag(e, 'nw'); }} className="absolute -left-2 -top-2 h-4 w-4 rounded-full border-2 border-white bg-indigo-600 cursor-nwse-resize shadow touch-none z-20" />
                    <div onMouseDown={(e) => { e.stopPropagation(); startDrag(e, 'ne'); }} onTouchStart={(e) => { e.stopPropagation(); startDrag(e, 'ne'); }} className="absolute -right-2 -top-2 h-4 w-4 rounded-full border-2 border-white bg-indigo-600 cursor-nesw-resize shadow touch-none z-20" />
                    <div onMouseDown={(e) => { e.stopPropagation(); startDrag(e, 'sw'); }} onTouchStart={(e) => { e.stopPropagation(); startDrag(e, 'sw'); }} className="absolute -left-2 -bottom-2 h-4 w-4 rounded-full border-2 border-white bg-indigo-600 cursor-nesw-resize shadow touch-none z-20" />
                    <div onMouseDown={(e) => { e.stopPropagation(); startDrag(e, 'se'); }} onTouchStart={(e) => { e.stopPropagation(); startDrag(e, 'se'); }} className="absolute -right-2 -bottom-2 h-4 w-4 rounded-full border-2 border-white bg-indigo-600 cursor-nwse-resize shadow touch-none z-20" />
                  </div>
                </div>
              ) : (
                <div className="relative overflow-auto max-h-[60vh] max-w-full flex items-center justify-center p-4 bg-slate-100 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 w-full h-full min-h-[350px]">
                  <img
                    src={src}
                    alt={alt}
                    style={{
                      transform: `scale(${zoom}) rotate(${rotation}deg) scaleX(${flipH ? -1 : 1}) scaleY(${flipV ? -1 : 1})`,
                      transition: 'transform 0.25s cubic-bezier(0.2, 0, 0, 1)',
                    }}
                    className="max-h-[50vh] max-w-full object-contain rounded-lg shadow-sm bg-white dark:bg-slate-900"
                  />
                </div>
              )}
            </div>

            {/* Toolbar for image adjustments (only when not cropping) */}
            {!isCropping && (
              <div className="flex flex-wrap items-center justify-between border-t border-slate-100 dark:border-slate-700 p-3 bg-slate-50 dark:bg-slate-800 gap-2 shrink-0">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.max(0.5, z - 0.25))}
                    className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition"
                    title="Zoom Out"
                  >
                    <ZoomOut className="h-4 w-4" />
                  </button>
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-200 min-w-[45px] text-center select-none">
                    {Math.round(zoom * 100)}%
                  </span>
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.min(4, z + 0.25))}
                    className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition"
                    title="Zoom In"
                  >
                    <ZoomIn className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setZoom(1)}
                    className="text-[10px] font-bold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/40 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 px-2 py-1 rounded-md transition"
                  >
                    Reset Zoom
                  </button>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setRotation((r) => (r + 90) % 360)}
                    className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition flex items-center gap-1 text-xs font-semibold"
                    title="Rotate 90° Clockwise"
                  >
                    <RotateCw className="h-4 w-4" /> Rotate
                  </button>
                  <button
                    type="button"
                    onClick={() => setFlipH((f) => !f)}
                    className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition flex items-center gap-1 text-xs font-semibold"
                    title="Flip Horizontally"
                  >
                    <FlipHorizontal className="h-4 w-4" /> Flip H
                  </button>
                  <button
                    type="button"
                    onClick={() => setFlipV((f) => !f)}
                    className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition flex items-center gap-1 text-xs font-semibold"
                    title="Flip Vertically"
                  >
                    <FlipVertical className="h-4 w-4" /> Flip V
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <a
                    href={src}
                    download={alt || 'preview-image.png'}
                    className="inline-flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1.5 rounded-lg text-xs font-bold shadow-sm transition"
                  >
                    <Download className="h-3.5 w-3.5" /> Download
                  </a>
                </div>
              </div>
            )}
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
