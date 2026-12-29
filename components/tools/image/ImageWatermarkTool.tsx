'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import { Download, Type, Image as ImageIcon, Sliders, Trash2, LayoutGrid } from 'lucide-react';
import { DropZone } from '@/components/tools/shared/DropZone';
import { ActionBtn } from '@/components/tools/shared/ActionBtn';
import { StickyActionBar } from '@/components/tools/shared/StickyActionBar';
import { useToast } from '@/lib/hooks/useToast';
import { exportOutputFile } from '@/lib/tool-utils';
import { trackUpload, trackDownload, trackSuccess, trackError } from '@/lib/analytics/tool-events';
import type { ToolRendererProps } from '@/components/tools/registry-types';

const POSITION_PRESETS = [
  { label: 'Top Left', value: 'topLeft' },
  { label: 'Top Center', value: 'topCenter' },
  { label: 'Top Right', value: 'topRight' },
  { label: 'Middle Left', value: 'middleLeft' },
  { label: 'Center', value: 'center' },
  { label: 'Middle Right', value: 'middleRight' },
  { label: 'Bottom Left', value: 'bottomLeft' },
  { label: 'Bottom Center', value: 'bottomCenter' },
  { label: 'Bottom Right', value: 'bottomRight' },
  { label: 'Tiled Grid', value: 'tiled' },
];

const FONT_FAMILIES = [
  { label: 'Arial', value: 'Arial, sans-serif' },
  { label: 'Courier New', value: 'Courier New, monospace' },
  { label: 'Georgia', value: 'Georgia, serif' },
  { label: 'Times New Roman', value: 'Times New Roman, serif' },
  { label: 'Trebuchet MS', value: 'Trebuchet MS, sans-serif' },
  { label: 'Verdana', value: 'Verdana, sans-serif' },
];

export default function ImageWatermarkTool({ tool, workflowConfig }: ToolRendererProps) {
  const { success, error: toastError, info } = useToast();

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageSrc, setImageSrc] = useState<string>('');
  const [naturalWidth, setNaturalWidth] = useState<number>(0);
  const [naturalHeight, setNaturalHeight] = useState<number>(0);

  // Watermark parameters state
  const [watermarkType, setWatermarkType] = useState<'text' | 'image'>('text');
  const [watermarkText, setWatermarkText] = useState<string>('ToolVines Watermark');
  const [fontFamily, setFontFamily] = useState<string>('Arial, sans-serif');
  const [fontSize, setFontSize] = useState<number>(40);
  const [color, setColor] = useState<string>('#000000');
  const [opacity, setOpacity] = useState<number>(0.5);
  const [rotation, setRotation] = useState<number>(0);
  const [position, setPosition] = useState<string>('bottomRight');
  const [outputFormat, setOutputFormat] = useState<string>('original');
  const [outputQuality, setOutputQuality] = useState<number>(0.92);


  // Offset adjustment
  const [offsetX, setOffsetX] = useState<number>(20);
  const [offsetY, setOffsetY] = useState<number>(20);

  // Logo file upload state
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoSrc, setLogoSrc] = useState<string>('');
  const [logoScale, setLogoScale] = useState<number>(20); // percentage of width
  const [logoWidth, setLogoWidth] = useState<number>(100);
  const [logoHeight, setLogoHeight] = useState<number>(100);

  // Preview state
  const [previewSrc, setPreviewSrc] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const [renderedWidth, setRenderedWidth] = useState<number>(0);
  const [renderedHeight, setRenderedHeight] = useState<number>(0);
  const isDraggingRef = useRef<boolean>(false);
  const startMouseRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const startOffsetRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const previewImgRef = useRef<HTMLImageElement | null>(null);

  const updateRenderedSize = useCallback(() => {
    if (previewImgRef.current) {
      setRenderedWidth(previewImgRef.current.clientWidth);
      setRenderedHeight(previewImgRef.current.clientHeight);
    }
  }, []);

  useEffect(() => {
    window.addEventListener('resize', updateRenderedSize);
    return () => window.removeEventListener('resize', updateRenderedSize);
  }, [updateRenderedSize]);

  // Synchronize suggestions / presets from AI assistant
  useEffect(() => {
    if (!workflowConfig) return;
    const {
      watermarkText: wT,
      watermarkColor: wC,
      watermarkSize: wS,
      watermarkOpacity: wO,
      watermarkPosition: wP,
      rotation: rot,
    } = workflowConfig;

    const timer = setTimeout(() => {
      if (wT) setWatermarkText(wT);
      if (wC) setColor(wC);
      if (wS) setFontSize(wS);
      if (wO !== undefined) setOpacity(wO / 100);
      if (wP) {
        if (wP === 'topLeft') setPosition('topLeft');
        else if (wP === 'topRight') setPosition('topRight');
        else if (wP === 'bottomLeft') setPosition('bottomLeft');
        else if (wP === 'bottomRight') setPosition('bottomRight');
        else if (wP === 'center') setPosition('center');
      }
      if (rot !== undefined) setRotation(rot);
    }, 0);
    return () => clearTimeout(timer);
  }, [workflowConfig]);

  // Sync rendered size when transformations, size, or image source updates
  useEffect(() => {
    if (imageSrc) {
      const timer = setTimeout(updateRenderedSize, 100);
      return () => clearTimeout(timer);
    }
  }, [imageSrc, position, updateRenderedSize]);

  const handleFilesSelected = (files: File[]) => {
    if (files.length === 0) return;
    const file = files[0];
    setImageFile(file);
    trackUpload(tool.id, file.name, file.size);

    const reader = new FileReader();
    reader.onload = (e) => {
      setImageSrc(e.target?.result as string);
      setPreviewSrc('');
    };
    reader.readAsDataURL(file);
  };

  const handleLogoUpload = (files: File[]) => {
    if (files.length === 0) return;
    const file = files[0];
    setLogoFile(file);

    const reader = new FileReader();
    reader.onload = (e) => {
      const src = e.target?.result as string;
      setLogoSrc(src);

      const img = new Image();
      img.onload = () => {
        setLogoWidth(img.naturalWidth);
        setLogoHeight(img.naturalHeight);
        success('Logo image uploaded successfully.');
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  };

  const handleClearLogo = () => {
    setLogoFile(null);
    setLogoSrc('');
    setLogoWidth(100);
    setLogoHeight(100);
    info('Logo cleared.');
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

  // Coordinates calculation for positions
  const getCoordinates = (
    pos: string,
    imgW: number,
    imgH: number,
    itemW: number,
    itemH: number,
    offX: number,
    offY: number
  ) => {
    let x = offX;
    let y = offY;

    switch (pos) {
      case 'topLeft':
        x = offX;
        y = offY + itemH;
        break;
      case 'topCenter':
        x = (imgW - itemW) / 2;
        y = offY + itemH;
        break;
      case 'topRight':
        x = imgW - itemW - offX;
        y = offY + itemH;
        break;
      case 'middleLeft':
        x = offX;
        y = (imgH - itemH) / 2 + itemH;
        break;
      case 'center':
        x = (imgW - itemW) / 2;
        y = (imgH - itemH) / 2 + itemH;
        break;
      case 'middleRight':
        x = imgW - itemW - offX;
        y = (imgH - itemH) / 2 + itemH;
        break;
      case 'bottomLeft':
        x = offX;
        y = imgH - offY;
        break;
      case 'bottomCenter':
        x = (imgW - itemW) / 2;
        y = imgH - offY;
        break;
      case 'bottomRight':
      default:
        x = imgW - itemW - offX;
        y = imgH - offY;
        break;
    }

    return { x, y };
  };

  // Measure text or image bounds in natural pixels
  const { itemW, itemH } = (() => {
    if (watermarkType === 'text') {
      if (typeof window !== 'undefined') {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.font = `${fontSize}px ${fontFamily}`;
          return {
            itemW: ctx.measureText(watermarkText).width,
            itemH: fontSize,
          };
        }
      }
      return { itemW: watermarkText.length * fontSize * 0.6, itemH: fontSize };
    } else {
      const targetW = Math.round(naturalWidth * (logoScale / 100));
      const targetH = Math.round(targetW * (logoHeight / logoWidth));
      return { itemW: targetW, itemH: targetH };
    }
  })();

  const coords = getCoordinates(position, naturalWidth, naturalHeight, itemW, itemH, offsetX, offsetY);
  const leftRaw = coords.x;
  const topRaw = coords.y - itemH;

  const leftScreen = naturalWidth ? (leftRaw / naturalWidth) * renderedWidth : 0;
  const topScreen = naturalHeight ? (topRaw / naturalHeight) * renderedHeight : 0;
  const widthScreen = naturalWidth ? (itemW / naturalWidth) * renderedWidth : 0;
  const heightScreen = naturalHeight ? (itemH / naturalHeight) * renderedHeight : 0;

  const handleDragStart = (e: React.MouseEvent | React.TouchEvent) => {
    if (position === 'tiled') return;

    if (e.cancelable && !('touches' in e)) {
      e.preventDefault();
    }
    const isTouch = 'touches' in e;
    const clientX = isTouch ? e.touches[0].clientX : e.clientX;
    const clientY = isTouch ? e.touches[0].clientY : e.clientY;

    isDraggingRef.current = true;
    startMouseRef.current = { x: clientX, y: clientY };
    startOffsetRef.current = { x: leftRaw, y: topRaw };

    const onMove = (moveEvent: MouseEvent | TouchEvent) => {
      if (!isDraggingRef.current) return;

      if (moveEvent.cancelable) {
        moveEvent.preventDefault();
      }

      const moveIsTouch = 'touches' in moveEvent;
      const moveX = moveIsTouch ? moveEvent.touches[0].clientX : moveEvent.clientX;
      const moveY = moveIsTouch ? moveEvent.touches[0].clientY : moveEvent.clientY;

      const dx = moveX - startMouseRef.current.x;
      const dy = moveY - startMouseRef.current.y;

      const dxNatural = renderedWidth ? (dx / renderedWidth) * naturalWidth : 0;
      const dyNatural = renderedHeight ? (dy / renderedHeight) * naturalHeight : 0;

      let newOffsetX = startOffsetRef.current.x + dxNatural;
      let newOffsetY = startOffsetRef.current.y + dyNatural;

      // Bound within image boundaries
      newOffsetX = Math.max(0, Math.min(naturalWidth - itemW, newOffsetX));
      newOffsetY = Math.max(0, Math.min(naturalHeight - itemH, newOffsetY));

      // Switch to topLeft to align offsets
      setPosition('topLeft');
      setOffsetX(Math.round(newOffsetX));
      setOffsetY(Math.round(newOffsetY));
    };

    const onEnd = () => {
      isDraggingRef.current = false;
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

  // Render on temporary canvas and output blob
  const generateWatermarkedBlob = useCallback((): Promise<Blob | null> => {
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

        // Draw original base image
        ctx.drawImage(img, 0, 0);

        ctx.save();
        ctx.globalAlpha = opacity;

        if (watermarkType === 'text') {
          ctx.font = `${fontSize}px ${fontFamily}`;
          ctx.fillStyle = color;
          ctx.textBaseline = 'bottom';
          
          const metrics = ctx.measureText(watermarkText);
          const textW = metrics.width;
          const textH = fontSize;

          if (position === 'tiled') {
            const stepX = textW + Math.max(20, Math.abs(offsetX));
            const stepY = textH + Math.max(20, Math.abs(offsetY));
            
            for (let xPos = -textW; xPos < w + textW; xPos += stepX) {
              for (let yPos = -textH; yPos < h + textH; yPos += stepY) {
                ctx.save();
                ctx.translate(xPos + textW / 2, yPos + textH / 2);
                if (rotation !== 0) {
                  ctx.rotate((rotation * Math.PI) / 180);
                }
                ctx.fillText(watermarkText, -textW / 2, textH / 2);
                ctx.restore();
              }
            }
          } else {
            const { x, y } = getCoordinates(position, w, h, textW, textH, offsetX, offsetY);

            // Apply rotation
            if (rotation !== 0) {
              ctx.translate(x + textW / 2, y - textH / 2);
              ctx.rotate((rotation * Math.PI) / 180);
              ctx.fillText(watermarkText, -textW / 2, textH / 2);
            } else {
              ctx.fillText(watermarkText, x, y);
            }
          }
        } else if (watermarkType === 'image' && logoSrc) {
          const logoImg = new Image();
          await new Promise<void>((logoResolve) => {
            logoImg.onload = () => logoResolve();
            logoImg.src = logoSrc;
          });

          // Logo scale computation
          const targetLogoW = Math.round(w * (logoScale / 100));
          const targetLogoH = Math.round(targetLogoW * (logoImg.naturalHeight / logoImg.naturalWidth));

          if (position === 'tiled') {
            const stepX = targetLogoW + Math.max(20, Math.abs(offsetX));
            const stepY = targetLogoH + Math.max(20, Math.abs(offsetY));
            
            for (let xPos = -targetLogoW; xPos < w + targetLogoW; xPos += stepX) {
              for (let yPos = -targetLogoH; yPos < h + targetLogoH; yPos += stepY) {
                ctx.save();
                ctx.translate(xPos + targetLogoW / 2, yPos + targetLogoH / 2);
                if (rotation !== 0) {
                  ctx.rotate((rotation * Math.PI) / 180);
                }
                ctx.drawImage(logoImg, -targetLogoW / 2, -targetLogoH / 2, targetLogoW, targetLogoH);
                ctx.restore();
              }
            }
          } else {
            const { x, y } = getCoordinates(position, w, h, targetLogoW, targetLogoH, offsetX, offsetY);

            // Render logo image
            if (rotation !== 0) {
              ctx.translate(x + targetLogoW / 2, y + targetLogoH / 2);
              ctx.rotate((rotation * Math.PI) / 180);
              ctx.drawImage(logoImg, -targetLogoW / 2, -targetLogoH / 2, targetLogoW, targetLogoH);
            } else {
              ctx.drawImage(logoImg, x, y - targetLogoH, targetLogoW, targetLogoH); // align bottom
            }
          }
        }

        ctx.restore();

        const mime = outputFormat === 'original' ? (imageFile?.type || 'image/png') : outputFormat;
        canvas.toBlob((blob) => {
          resolve(blob);
        }, mime, outputQuality);
      };
      img.src = imageSrc;
    });
  }, [imageSrc, watermarkType, watermarkText, fontFamily, fontSize, color, opacity, rotation, position, offsetX, offsetY, logoSrc, logoScale, imageFile, outputFormat, outputQuality]);

  // Update live preview
  useEffect(() => {
    let active = true;
    if (!imageSrc) return;

    const timer = setTimeout(async () => {
      const blob = await generateWatermarkedBlob();
      if (!active || !blob) return;
      const url = URL.createObjectURL(blob);
      setPreviewSrc((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return url;
      });
    }, 300);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [generateWatermarkedBlob, imageSrc]);

  // Export/Download handler
  const handleExportWatermark = async () => {
    if (!imageFile || !imageSrc) return;
    setIsProcessing(true);
    const startMs = Date.now();

    try {
      const blob = await generateWatermarkedBlob();
      if (!blob) throw new Error('Watermark generation failed.');

      const ext = outputFormat === 'original'
        ? (imageFile.name.split('.').pop() || 'png')
        : outputFormat.split('/')[1];
      const baseName = imageFile.name.substring(0, imageFile.name.lastIndexOf('.')) || imageFile.name;
      const outputName = `watermarked_${baseName}.${ext}`;

      exportOutputFile({
        blob,
        filename: outputName,
        mimeType: blob.type,
      });

      trackDownload(tool.id, outputName, blob.size, Date.now() - startMs);
      trackSuccess(tool.id, Date.now() - startMs);
      success('Image watermarked successfully.');
    } catch (err: any) {
      trackError(tool.id, err.message || 'Watermark failure');
      toastError(err.message || 'Could not apply watermark.');
    } finally {
      setIsProcessing(false);
    }
  };


  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Settings Panel */}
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
              {/* Selector Tabs: Text vs Image */}
              <div className="flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => setWatermarkType('text')}
                  className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                    watermarkType === 'text'
                      ? 'bg-white text-indigo-700 shadow-sm dark:bg-slate-900 dark:text-indigo-300'
                      : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  <Type className="h-3.5 w-3.5" /> Text Marker
                </button>
                <button
                  type="button"
                  onClick={() => setWatermarkType('image')}
                  className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                    watermarkType === 'image'
                      ? 'bg-white text-indigo-700 shadow-sm dark:bg-slate-900 dark:text-indigo-300'
                      : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  <ImageIcon className="h-3.5 w-3.5" /> Custom Logo
                </button>
              </div>

              {/* Text specific config fields */}
              {watermarkType === 'text' && (
                <div className="space-y-3">
                  <div>
                    <label className="tv-label" htmlFor="watermark-text-input">Text</label>
                    <input
                      id="watermark-text-input"
                      type="text"
                      value={watermarkText}
                      onChange={(e) => setWatermarkText(e.target.value)}
                      className="tv-input mt-1"
                      placeholder="ToolVines"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="tv-label" htmlFor="font-family-select">Font</label>
                      <select
                        id="font-family-select"
                        value={fontFamily}
                        onChange={(e) => setFontFamily(e.target.value)}
                        className="tv-input mt-1"
                      >
                        {FONT_FAMILIES.map((font) => (
                          <option key={font.value} value={font.value}>
                            {font.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <div className="flex justify-between items-center">
                        <label className="tv-label !mb-0" htmlFor="font-size-input">Font Size ({fontSize}px)</label>
                      </div>
                      <input
                        id="font-size-input"
                        type="range"
                        min="12"
                        max="200"
                        value={fontSize}
                        onChange={(e) => setFontSize(Number(e.target.value))}
                        className="w-full h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer mt-1 accent-indigo-600 dark:bg-slate-800"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="tv-label" htmlFor="watermark-color-picker">Colour</label>
                    <div className="flex gap-2 mt-1">
                      <input
                        id="watermark-color-picker"
                        type="color"
                        value={color}
                        onChange={(e) => setColor(e.target.value)}
                        className="h-10 w-12 border rounded-xl cursor-pointer"
                      />
                      <input
                        aria-label="Hex color picker"
                        type="text"
                        value={color}
                        onChange={(e) => setColor(e.target.value)}
                        className="tv-input flex-1"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Logo specific config fields */}
              {watermarkType === 'image' && (
                <div className="space-y-3">
                  <label className="tv-label">Logo</label>
                  {!logoSrc ? (
                    <DropZone
                      accept="image/*"
                      onFilesSelected={handleLogoUpload}
                      label="Your logo"
                      sublabel="PNG with a clear background works best"
                    />
                  ) : (
                    <div className="flex items-center justify-between border border-slate-200 p-2 rounded-xl bg-slate-50 text-xs dark:border-slate-800 dark:bg-slate-950/40">
                      <div className="flex items-center gap-2">
                        <img src={logoSrc} className="h-8 w-8 object-contain rounded" alt="" />
                        <span className="truncate max-w-[150px] font-medium text-slate-700 dark:text-slate-300">
                          {logoFile?.name}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={handleClearLogo}
                        className="text-[10px] font-bold text-rose-600 hover:underline dark:text-rose-400"
                      >
                        Change Logo
                      </button>
                    </div>
                  )}
                  {logoSrc && (
                    <div>
                      <div className="flex justify-between text-xs font-bold text-slate-600 dark:text-slate-400">
                        <span>Logo size</span>
                        <span className="font-mono">{logoScale}%</span>
                      </div>
                      <input aria-label="Logo size"
                        type="range"
                        min="5"
                        max="80"
                        value={logoScale}
                        onChange={(e) => setLogoScale(Number(e.target.value))}
                        className="w-full h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer mt-1 accent-indigo-600 dark:bg-slate-800"
                      />
                    </div>
                  )}
                </div>
              )}

              {/* Opacity and positioning configurations */}
              <div className="border-t border-slate-100 pt-4 space-y-4 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <Sliders className="h-4 w-4 text-slate-400" />
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Size and place
                  </span>
                </div>

                {/* Opacity level slider */}
                <div>
                  <div className="flex justify-between text-xs font-bold text-slate-600 dark:text-slate-400">
                    <span>See-through</span>
                    <span className="font-mono">{Math.round(opacity * 100)}%</span>
                  </div>
                  <input aria-label="See-through"
                    type="range"
                    min="10"
                    max="100"
                    value={opacity * 100}
                    onChange={(e) => setOpacity(Number(e.target.value) / 100)}
                    className="w-full h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer mt-1 accent-indigo-600 dark:bg-slate-800"
                  />
                </div>

                {/* Custom watermark rotation */}
                <div>
                  <div className="flex justify-between text-xs font-bold text-slate-600 dark:text-slate-400">
                    <label htmlFor="wm-rotation-slider">Tilt</label>
                    <span className="font-mono">{rotation}°</span>
                  </div>
                  <input
                    id="wm-rotation-slider"
                    type="range"
                    min="-180"
                    max="180"
                    value={rotation}
                    onChange={(e) => setRotation(Number(e.target.value))}
                    className="w-full h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer mt-1 accent-indigo-600 dark:bg-slate-800"
                  />
                </div>

                {/* Offsets inputs */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="tv-label" htmlFor="offset-x-input">Offset X ({offsetX}px)</label>
                    <input
                      id="offset-x-input"
                      type="range"
                      min="-500"
                      max="500"
                      value={offsetX}
                      onChange={(e) => setOffsetX(Number(e.target.value))}
                      className="w-full h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer mt-1 accent-indigo-600 dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="tv-label" htmlFor="offset-y-input">Offset Y ({offsetY}px)</label>
                    <input
                      id="offset-y-input"
                      type="range"
                      min="-500"
                      max="500"
                      value={offsetY}
                      onChange={(e) => setOffsetY(Number(e.target.value))}
                      className="w-full h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer mt-1 accent-indigo-600 dark:bg-slate-800"
                    />
                  </div>
                </div>

                 {/* Positions grid presets */}
                <div>
                  <label className="tv-label">Where on the photo</label>
                  <div className="grid grid-cols-3 gap-2 mt-1">
                    {POSITION_PRESETS.map((p) => (
                      <button
                        key={p.value}
                        type="button"
                        onClick={() => setPosition(p.value)}
                        className={`rounded-xl border py-1.5 text-center text-[10px] font-bold tracking-wide uppercase transition-all ${
                          p.value === 'tiled' ? 'col-span-3' : ''
                        } ${
                          position === p.value
                            ? 'border-indigo-600 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300'
                            : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-slate-800'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Export Format Preferences */}
                <div className="border-t border-slate-100 pt-3 space-y-3 dark:border-slate-800">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 block">
                    Save as
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label htmlFor="wm-output-format-select" className="text-[11px] font-bold text-slate-600 block dark:text-slate-400">
                        Format
                      </label>
                      <select
                        id="wm-output-format-select"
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
                          <label htmlFor="wm-quality-slider">Quality</label>
                          <span className="font-mono">{Math.round(outputQuality * 100)}%</span>
                        </div>
                        <input
                          id="wm-quality-slider"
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
              </div>

              {/* Action buttons */}
              <div className="border-t border-slate-100 pt-4 dark:border-slate-800">
                <StickyActionBar>
                  <ActionBtn
                    onClick={handleExportWatermark}
                    disabled={isProcessing}
                    className="w-full py-3 text-sm flex items-center justify-center gap-2 shadow-md shadow-indigo-100"
                  >
                    <Download className="h-4 w-4" />
                    {isProcessing ? 'Generating...' : 'Apply & Export'}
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
              <span className="px-2">Preview</span>
            </div>
          )}

          <div className="flex-1 flex items-start justify-center rounded-2xl border border-slate-200 bg-slate-50/50 p-6 min-h-[350px] dark:border-slate-800 dark:bg-slate-950/40">
            {!imageSrc ? (
              <div className="text-center text-slate-400 max-w-xs pt-10">
                <LayoutGrid className="h-10 w-10 text-slate-300 mx-auto mb-2" />
                <p className="text-xs font-semibold">Upload an image on the left to review the watermark layout placement.</p>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-4 w-full">
                <div className="relative border border-slate-200 bg-white p-2.5 rounded-xl shadow-sm overflow-hidden flex items-center justify-center min-h-[280px] w-full dark:border-slate-800 dark:bg-slate-900">
                  {position === 'tiled' ? (
                    previewSrc ? (
                      <img
                        onLoad={handleImageLoad}
                        src={previewSrc}
                        alt="Watermarked preview"
                        className="max-h-[350px] max-w-full object-contain rounded-lg shadow-sm"
                      />
                    ) : (
                      <div className="h-44 w-full flex items-center justify-center text-xs text-slate-400">
                        Compiling preview...
                      </div>
                    )
                  ) : (
                    <div 
                      className="relative overflow-hidden flex items-center justify-center select-none"
                      style={{
                        width: renderedWidth ? `${renderedWidth}px` : 'auto',
                        height: renderedHeight ? `${renderedHeight}px` : 'auto',
                      }}
                    >
                      {/* Clean base image */}
                      <img
                        ref={previewImgRef}
                        onLoad={handleImageLoad}
                        src={imageSrc}
                        alt="Watermark preview target"
                        className="max-h-[350px] max-w-full object-contain rounded-lg shadow-sm"
                      />

                      {/* Draggable watermark overlay */}
                      {renderedWidth > 0 && renderedHeight > 0 && (
                        <div
                          onMouseDown={handleDragStart}
                          onTouchStart={handleDragStart}
                          style={{
                            position: 'absolute',
                            left: `${leftScreen}px`,
                            top: `${topScreen}px`,
                            width: `${widthScreen}px`,
                            height: `${heightScreen}px`,
                            pointerEvents: 'auto',
                            cursor: 'move',
                            zIndex: 20,
                            transform: `rotate(${rotation}deg)`,
                            transformOrigin: 'center center',
                            opacity: opacity,
                            userSelect: 'none',
                          }}
                          className="flex items-center justify-center transition-colors duration-150"
                        >
                          {watermarkType === 'text' ? (
                            <span
                              style={{
                                fontFamily: fontFamily,
                                fontSize: `${(fontSize / naturalHeight) * renderedHeight}px`,
                                color: color,
                                whiteSpace: 'nowrap',
                                userSelect: 'none',
                              }}
                              className="font-bold leading-none select-none pointer-events-none"
                            >
                              {watermarkText}
                            </span>
                          ) : (
                            logoSrc && (
                              <img
                                src={logoSrc}
                                alt="Logo overlay"
                                className="w-full h-full object-contain select-none pointer-events-none"
                              />
                            )
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
                {naturalWidth > 0 && (
                  <p className="text-[10px] text-slate-400 font-mono">
                    Dimensions: {naturalWidth} × {naturalHeight}px
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
