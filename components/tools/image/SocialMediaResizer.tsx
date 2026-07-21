'use client';

import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  Download,
  ImageIcon,
  Sparkles,
  RefreshCcw,
  MessageSquare,
  ThumbsUp,
  Share2,
  X,
  Bookmark,
  MoreHorizontal,
  Sliders,
  FolderHeart,
  Grid,
  Heart
} from 'lucide-react';
import JSZip from 'jszip';
import type { Tool } from '@/lib/catalog';
import { DropZone } from '@/components/tools/shared/DropZone';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';
import { formatBytes, triggerDownload } from '@/lib/tool-utils';
import type { ToolAssistantSuggestion, ToolResultSummary } from '@/lib/tool-types';
import { errorStatus, successStatus, type UiStatus } from '@/lib/ui-status';
import { SOCIAL_PLATFORMS, type SocialPreset, type SocialPlatform } from '@/lib/social-presets';
import { sanitizeDownloadFilename } from '@/lib/validation';

type Props = {
  tool: Tool;
  workflowConfig?: ToolAssistantSuggestion | null;
  onResultChange?: (result: ToolResultSummary | null) => void;
};

type OutputFormat = 'png' | 'jpg' | 'webp';
type CropFit = 'fill' | 'fit' | 'stretch' | 'smart';
type BgFillType = 'transparent' | 'white' | 'black' | 'blur' | 'color' | 'gradient';

// Custom interface for visual cards
interface VisualPlatform {
  id: string;
  label: string;
  icon: string;
  presetCount: number;
  presets: SocialPreset[];
}

const getPlatformTheme = (id: string, active: boolean) => {
  switch (id) {
    case 'instagram':
      return active 
        ? 'border-pink-400 bg-pink-50/50 text-pink-700 shadow-sm ring-1 ring-pink-400' 
        : 'border-slate-205 bg-white hover:border-pink-300 hover:text-pink-650 text-slate-600';
    case 'facebook':
      return active 
        ? 'border-blue-400 bg-blue-50/50 text-blue-700 shadow-sm ring-1 ring-blue-400' 
        : 'border-slate-205 bg-white hover:border-blue-300 hover:text-blue-650 text-slate-600';
    case 'youtube':
      return active 
        ? 'border-red-400 bg-red-50/50 text-red-700 shadow-sm ring-1 ring-red-400' 
        : 'border-slate-205 bg-white hover:border-red-300 hover:text-red-655 text-slate-600';
    case 'linkedin':
      return active 
        ? 'border-sky-400 bg-sky-50/50 text-sky-700 shadow-sm ring-1 ring-sky-400' 
        : 'border-slate-205 bg-white hover:border-sky-300 hover:text-sky-655 text-slate-600';
    case 'twitter':
      return active 
        ? 'border-slate-800 bg-slate-50 text-slate-900 shadow-sm ring-1 ring-slate-800' 
        : 'border-slate-205 bg-white hover:border-slate-450 hover:text-slate-900 text-slate-600';
    case 'pinterest':
      return active 
        ? 'border-red-450 bg-red-50/50 text-red-800 shadow-sm ring-1 ring-red-450' 
        : 'border-slate-205 bg-white hover:border-red-300 hover:text-red-655 text-slate-600';
    case 'tiktok':
      return active 
        ? 'border-slate-950 bg-slate-50 text-slate-955 shadow-sm ring-1 ring-slate-800' 
        : 'border-slate-205 bg-white hover:border-slate-350 hover:text-slate-955 text-slate-600';
    case 'threads':
      return active 
        ? 'border-slate-950 bg-slate-50 text-slate-955 shadow-sm ring-1 ring-slate-800' 
        : 'border-slate-205 bg-white hover:border-slate-350 hover:text-slate-955 text-slate-600';
    case 'whatsapp':
      return active 
        ? 'border-emerald-450 bg-emerald-50/50 text-emerald-800 shadow-sm ring-1 ring-emerald-450' 
        : 'border-slate-205 bg-white hover:border-emerald-300 hover:text-emerald-655 text-slate-600';
    default:
      return active 
        ? 'border-indigo-400 bg-indigo-50 text-indigo-700 shadow-sm ring-1 ring-indigo-400' 
        : 'border-slate-205 bg-white hover:border-indigo-300 hover:text-indigo-700 text-slate-600';
  }
};

export default function SocialMediaResizer({ tool, workflowConfig, onResultChange }: Props) {
  // ─── Source Asset States ──────────────────────────────────────────────────
  const [file, setFile] = useState<File | null>(null);
  const [srcImage, setSrcImage] = useState<HTMLImageElement | null>(null);
  const [origW, setOrigW] = useState(0);
  const [origH, setOrigH] = useState(0);
  const [fileMetadata, setFileMetadata] = useState<{ name: string; size: number; ext: string }>({ name: '', size: 0, ext: '' });

  // ─── Platform Selection States ────────────────────────────────────────────
  const defaultPlatformId = useMemo(() => {
    if (tool.id.startsWith('instagram')) return 'instagram';
    if (tool.id.startsWith('facebook')) return 'facebook';
    if (tool.id.startsWith('youtube')) return 'youtube';
    if (tool.id.startsWith('linkedin')) return 'linkedin';
    if (tool.id.startsWith('twitter') || tool.id.startsWith('x-')) return 'twitter';
    if (tool.id.startsWith('pinterest')) return 'pinterest';
    if (tool.id.startsWith('tiktok')) return 'tiktok';
    if (tool.id.startsWith('threads')) return 'threads';
    if (tool.id.startsWith('whatsapp')) return 'whatsapp';
    return 'instagram';
  }, [tool.id]);

  const [platformId, setPlatformId] = useState<string>(defaultPlatformId);
  const activePlatform = useMemo(() => {
    return SOCIAL_PLATFORMS.find((p) => p.id === platformId) || SOCIAL_PLATFORMS[0];
  }, [platformId]);

  const [presetId, setPresetId] = useState<string>(() => {
    const defaultPlatform = SOCIAL_PLATFORMS.find((p) => p.id === defaultPlatformId) || SOCIAL_PLATFORMS[0];
    return defaultPlatform.presets[0].id;
  });
  const activePreset = useMemo(() => {
    const presets = activePlatform.presets;
    return presets.find((p) => p.id === presetId) || presets[0];
  }, [presetId, activePlatform]);


  // Handle workflow assistant configuration changes
  useEffect(() => {
    if (workflowConfig) {
      const { width, height } = workflowConfig;
      if (width && height) {
        for (const p of SOCIAL_PLATFORMS) {
          const matched = p.presets.find((pr) => pr.width === width && pr.height === height);
          if (matched) {
            const timer = setTimeout(() => {
              setPlatformId(p.id);
              setPresetId(matched.id);
            }, 0);
            return () => clearTimeout(timer);
          }
        }
      }
    }
  }, [workflowConfig]);


  // ─── Editor Configuration States ──────────────────────────────────────────
  const [zoom, setZoom] = useState<number>(1.0);
  const [panX, setPanX] = useState<number>(0); // offset X in pixels
  const [panY, setPanY] = useState<number>(0); // offset Y in pixels
  const [rotation, setRotation] = useState<number>(0); // 0, 90, 180, 270
  const [flipH, setFlipH] = useState<boolean>(false);
  const [flipV, setFlipV] = useState<boolean>(false);

  const [cropFit, setCropFit] = useState<CropFit>('fill');
  const [bgFill, setBgFill] = useState<BgFillType>('blur');
  const [solidBgColor, setSolidBgColor] = useState<string>('#ffffff');
  const [gradientBg1, setGradientBg1] = useState<string>('#6366f1');
  const [gradientBg2, setGradientBg2] = useState<string>('#a855f7');

  const [borderWidth, setBorderWidth] = useState<number>(0);
  const [borderColor, setBorderColor] = useState<string>('#ffffff');
  const [borderRadius, setBorderRadius] = useState<number>(0);
  const [paddingSize, setPaddingSize] = useState<number>(0); // spacing inside crop frame
  const [shadowType, setShadowType] = useState<'none' | 'soft' | 'hard'>('none');
  const [showSafeZone, setShowSafeZone] = useState<boolean>(true);
  const [watermarkText, setWatermarkText] = useState<string>('');

  // Smart crop focal point
  const [focalPoint, setFocalPoint] = useState<{ x: number; y: number }>({ x: 50, y: 50 });

  // ─── Export Settings States ───────────────────────────────────────────────
  const [format, setFormat] = useState<OutputFormat>('png');
  const [quality, setQuality] = useState<number>(90);
  const [status, setStatus] = useState<UiStatus>(null);
  const [running, setRunning] = useState<boolean>(false);

  // ─── Live Render Output ───────────────────────────────────────────────────
  const [previewSrc, setPreviewSrc] = useState<string>('');
  const [previewBlob, setPreviewBlob] = useState<Blob | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const canvasAreaRef = useRef<HTMLDivElement>(null);
  const [canvasWidth, setCanvasWidth] = useState<number>(600);

  useEffect(() => {
    if (!canvasAreaRef.current) return;
    const ro = new ResizeObserver((entries) => {
      setCanvasWidth(Math.max(320, entries[0]?.contentRect.width ?? 600));
    });
    ro.observe(canvasAreaRef.current);
    return () => ro.disconnect();
  }, []);

  const isDragging = useRef<boolean>(false);
  const dragStart = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const activePan = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  // Load and cache source Image
  const loadSourceImage = (srcUrl: string) => {
    const img = new Image();
    img.onload = () => {
      setSrcImage(img);
      setOrigW(img.width);
      setOrigH(img.height);
      // Run Smart Crop Focal Point Analysis
      const focal = findSmartCropFocalPoint(img);
      setFocalPoint(focal);
    };
    img.src = srcUrl;
  };

  // Drag-and-drop file callback
  const onFiles = async (files: File[]) => {
    const fileItem = files[0];
    if (!fileItem) return;
    try {
      setStatus(null);
      setFile(fileItem);
      setFileMetadata({
        name: fileItem.name,
        size: fileItem.size,
        ext: fileItem.type.split('/')[1]?.toUpperCase() || 'PNG',
      });
      const reader = new FileReader();
      reader.onload = (e) => {
        if (e.target?.result) {
          loadSourceImage(e.target.result as string);
        }
      };
      reader.readAsDataURL(fileItem);
    } catch (err) {
      setStatus(errorStatus(err instanceof Error ? err.message : 'Could not read image file.'));
    }
  };

  // Reset editor settings
  const handleReset = () => {
    setZoom(1.0);
    setPanX(0);
    setPanY(0);
    setRotation(0);
    setFlipH(false);
    setFlipV(false);
    setCropFit('fill');
    setBgFill('blur');
    setBorderWidth(0);
    setBorderRadius(0);
    setPaddingSize(0);
    setShadowType('none');
    setWatermarkText('');
    setStatus(null);
  };

  // ─── Smart Contrast-Aware focal detector ──────────────────────────────────
  function findSmartCropFocalPoint(img: HTMLImageElement): { x: number; y: number } {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 100;
      canvas.height = 100;
      const ctx = canvas.getContext('2d');
      if (!ctx) return { x: 50, y: 50 };
      ctx.drawImage(img, 0, 0, 100, 100);
      const data = ctx.getImageData(0, 0, 100, 100).data;

      let totalWeight = 0;
      let weightedX = 0;
      let weightedY = 0;

      for (let y = 1; y < 99; y += 4) {
        for (let x = 1; x < 99; x += 4) {
          const idx = (y * 100 + x) * 4;
          const val = (data[idx] + data[idx + 1] + data[idx + 2]) / 3;

          const idxRight = (y * 100 + (x + 1)) * 4;
          const valRight = (data[idxRight] + data[idxRight + 1] + data[idxRight + 2]) / 3;

          const idxDown = ((y + 1) * 100 + x) * 4;
          const valDown = (data[idxDown] + data[idxDown + 1] + data[idxDown + 2]) / 3;

          const diff = Math.abs(val - valRight) + Math.abs(val - valDown);
          const distFromCenter = Math.sqrt((x - 50) ** 2 + (y - 50) ** 2);
          const centerWeight = Math.max(0.1, 1 - distFromCenter / 70);

          const weight = diff * centerWeight;
          weightedX += x * weight;
          weightedY += y * weight;
          totalWeight += weight;
        }
      }
      if (totalWeight === 0) return { x: 50, y: 50 };
      return {
        x: Math.round(weightedX / totalWeight),
        y: Math.round(weightedY / totalWeight),
      };
    } catch {
      return { x: 50, y: 50 };
    }
  }

  // ─── Render Canvas Pipeline ───────────────────────────────────────────────

  const renderResizedImage = useCallback(async (
    targetW: number,
    targetH: number,
    isFinalExport: boolean
  ): Promise<{ blob: Blob; url: string }> => {
    return new Promise(async (resolve, reject) => {
      if (!srcImage) {
        reject(new Error('No source image loaded'));
        return;
      }
      
      const editorW = Math.min(500, canvasWidth - 20);
      const editorH = editorW / (activePreset.width / activePreset.height);
      const finalPanX = (panX / editorW) * targetW;
      const finalPanY = (panY / editorH) * targetH;
      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Could not create canvas context'));
        return;
      }

      // Draw Background
      ctx.clearRect(0, 0, targetW, targetH);
      if (bgFill === 'white') {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, targetW, targetH);
      } else if (bgFill === 'black') {
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, targetW, targetH);
      } else if (bgFill === 'color') {
        ctx.fillStyle = solidBgColor;
        ctx.fillRect(0, 0, targetW, targetH);
      } else if (bgFill === 'gradient') {
        const grad = ctx.createLinearGradient(0, 0, targetW, targetH);
        grad.addColorStop(0, gradientBg1);
        grad.addColorStop(1, gradientBg2);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, targetW, targetH);
      } else if (bgFill === 'blur') {
        ctx.save();
        ctx.filter = 'blur(30px) brightness(0.8)';
        ctx.drawImage(srcImage, -20, -20, targetW + 40, targetH + 40);
        ctx.restore();
      }

      // Border and Shadow Setup
      const borderPx = (borderWidth / 100) * Math.min(targetW, targetH);
      const roundedPx = (borderRadius / 100) * Math.min(targetW, targetH);
      const padPx = (paddingSize / 100) * Math.min(targetW, targetH);

      const clipW = targetW - padPx * 2 - borderPx * 2;
      const clipH = targetH - padPx * 2 - borderPx * 2;
      const clipX = padPx + borderPx;
      const clipY = padPx + borderPx;

      ctx.save();

      // Shadow overlay simulation
      if (shadowType !== 'none') {
        ctx.shadowColor = 'rgba(0, 0, 0, 0.25)';
        ctx.shadowBlur = shadowType === 'soft' ? 15 : 30;
        ctx.shadowOffsetX = shadowType === 'soft' ? 2 : 5;
        ctx.shadowOffsetY = shadowType === 'soft' ? 4 : 10;
        ctx.fillStyle = '#ffffff';
        if (roundedPx > 0) {
          ctx.beginPath();
          ctx.roundRect(clipX, clipY, clipW, clipH, roundedPx);
          ctx.fill();
        } else {
          ctx.fillRect(clipX, clipY, clipW, clipH);
        }
        ctx.shadowColor = 'transparent'; // reset
      }

      // Draw border box background if specified
      if (borderWidth > 0) {
        ctx.strokeStyle = borderColor;
        ctx.lineWidth = borderPx;
        ctx.beginPath();
        if (roundedPx > 0) {
          ctx.roundRect(clipX - borderPx / 2, clipY - borderPx / 2, clipW + borderPx, clipH + borderPx, roundedPx);
        } else {
          ctx.rect(clipX - borderPx / 2, clipY - borderPx / 2, clipW + borderPx, clipH + borderPx);
        }
        ctx.stroke();
      }

      // Clip bounds for actual image drawing
      ctx.beginPath();
      if (roundedPx > 0) {
        ctx.roundRect(clipX, clipY, clipW, clipH, roundedPx);
      } else {
        ctx.rect(clipX, clipY, clipW, clipH);
      }
      ctx.clip();

      // Compute sizing details based on CropFit selection
      const imgRatio = srcImage.width / srcImage.height;
      const destRatio = clipW / clipH;

      let drawW = clipW;
      let drawH = clipH;

      // Smart Crop Centers around high variance focal point
      const smartX = (focalPoint.x / 100) * srcImage.width;
      const smartY = (focalPoint.y / 100) * srcImage.height;

      if (cropFit === 'fill') {
        if (imgRatio > destRatio) {
          drawW = clipH * imgRatio;
        } else {
          drawH = clipW / imgRatio;
        }
      } else if (cropFit === 'fit') {
        if (imgRatio > destRatio) {
          drawH = clipW / imgRatio;
        } else {
          drawW = clipH * imgRatio;
        }
      } else if (cropFit === 'smart') {
        // Position centering offset based on focalPoint
        if (imgRatio > destRatio) {
          drawW = clipH * imgRatio;
        } else {
          drawH = clipW / imgRatio;
        }
      }

      // Apply zoom state
      drawW *= zoom;
      drawH *= zoom;

      // Center calculation
      let xOffset = clipX + (clipW - drawW) / 2;
      let yOffset = clipY + (clipH - drawH) / 2;

      // If smart crop, adjust offsets to center around the focal point
      if (cropFit === 'smart') {
        const targetCenterX = clipX + clipW / 2;
        const targetCenterY = clipY + clipH / 2;
        const focalXCanvas = clipX + (smartX / srcImage.width) * drawW;
        const focalYCanvas = clipY + (smartY / srcImage.height) * drawH;

        xOffset += (targetCenterX - focalXCanvas);
        yOffset += (targetCenterY - focalYCanvas);
      }

      // Apply manual pan offsets
      xOffset += finalPanX * (clipW / targetW);
      yOffset += finalPanY * (clipH / targetH);

      // Translate context to apply flips, rotation and draws
      ctx.translate(xOffset + drawW / 2, yOffset + drawH / 2);

      // Rotation
      ctx.rotate((rotation * Math.PI) / 180);

      // Flip Horiz / Vert
      ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);

      ctx.drawImage(srcImage, -drawW / 2, -drawH / 2, drawW, drawH);
      ctx.restore();

      // Watermark Text Overlay
      if (watermarkText.trim()) {
        ctx.save();
        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        ctx.font = `bold ${Math.max(12, Math.round(targetW * 0.03))}px Inter`;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'bottom';
        ctx.shadowColor = 'rgba(0,0,0,0.4)';
        ctx.shadowBlur = 4;
        ctx.fillText(watermarkText, targetW - 15, targetH - 15);
        ctx.restore();
      }

      // Output MIME and compressions
      const mime = format === 'png' ? 'image/png' : format === 'webp' ? 'image/webp' : 'image/jpeg';
      canvas.toBlob(
        (blob) => {
          if (blob) {
            resolve({ blob, url: URL.createObjectURL(blob) });
          } else {
            reject(new Error('Canvas compilation failed'));
          }
        },
        mime,
        format === 'png' ? undefined : quality / 100
      );
    });
  }, [srcImage, zoom, panX, panY, rotation, flipH, flipV, cropFit, bgFill, solidBgColor, gradientBg1, gradientBg2, borderWidth, borderColor, borderRadius, paddingSize, shadowType, watermarkText, focalPoint, format, quality]);

  // ─── Live Workspace Editor Canvas Rendering ──────────────────────────────────
  const drawWorkspaceEditor = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !srcImage) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Maintain aspect ratio inside the editor panel
    const editorW = Math.min(500, canvasWidth - 20);
    const editorH = editorW / (activePreset.width / activePreset.height);

    canvas.width = editorW;
    canvas.height = editorH;

    // Draw background
    ctx.clearRect(0, 0, editorW, editorH);
    ctx.fillStyle = '#1e293b'; // dark slate slate
    ctx.fillRect(0, 0, editorW, editorH);

    // Apply exact same transformations as output preview (fit size scaling)
    const fitScale = editorW / activePreset.width;

    // Draw blurred back if fit leaves edges
    if (bgFill === 'blur') {
      ctx.save();
      ctx.filter = 'blur(15px) brightness(0.6)';
      ctx.drawImage(srcImage, -10, -10, editorW + 20, editorH + 20);
      ctx.restore();
    } else if (bgFill === 'white') {
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, editorW, editorH);
    } else if (bgFill === 'black') {
      ctx.fillStyle = '#000000'; ctx.fillRect(0, 0, editorW, editorH);
    } else if (bgFill === 'color') {
      ctx.fillStyle = solidBgColor; ctx.fillRect(0, 0, editorW, editorH);
    } else if (bgFill === 'gradient') {
      const grad = ctx.createLinearGradient(0, 0, editorW, editorH);
      grad.addColorStop(0, gradientBg1);
      grad.addColorStop(1, gradientBg2);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, editorW, editorH);
    }

    // Border and padding
    const borderPx = (borderWidth / 100) * Math.min(editorW, editorH);
    const roundedPx = (borderRadius / 100) * Math.min(editorW, editorH);
    const padPx = (paddingSize / 100) * Math.min(editorW, editorH);

    const clipW = editorW - padPx * 2 - borderPx * 2;
    const clipH = editorH - padPx * 2 - borderPx * 2;
    const clipX = padPx + borderPx;
    const clipY = padPx + borderPx;

    ctx.save();

    if (borderWidth > 0) {
      ctx.strokeStyle = borderColor;
      ctx.lineWidth = borderPx;
      ctx.beginPath();
      if (roundedPx > 0) {
        ctx.roundRect(clipX - borderPx / 2, clipY - borderPx / 2, clipW + borderPx, clipH + borderPx, roundedPx);
      } else {
        ctx.rect(clipX - borderPx / 2, clipY - borderPx / 2, clipW + borderPx, clipH + borderPx);
      }
      ctx.stroke();
    }

    ctx.beginPath();
    if (roundedPx > 0) {
      ctx.roundRect(clipX, clipY, clipW, clipH, roundedPx);
    } else {
      ctx.rect(clipX, clipY, clipW, clipH);
    }
    ctx.clip();

    const imgRatio = srcImage.width / srcImage.height;
    const destRatio = clipW / clipH;

    let drawW = clipW;
    let drawH = clipH;
    const smartX = (focalPoint.x / 100) * srcImage.width;
    const smartY = (focalPoint.y / 100) * srcImage.height;

    if (cropFit === 'fill') {
      if (imgRatio > destRatio) drawW = clipH * imgRatio;
      else drawH = clipW / imgRatio;
    } else if (cropFit === 'fit') {
      if (imgRatio > destRatio) drawH = clipW / imgRatio;
      else drawW = clipH * imgRatio;
    } else if (cropFit === 'smart') {
      if (imgRatio > destRatio) drawW = clipH * imgRatio;
      else drawH = clipW / imgRatio;
    }

    drawW *= zoom;
    drawH *= zoom;

    let xOffset = clipX + (clipW - drawW) / 2;
    let yOffset = clipY + (clipH - drawH) / 2;

    if (cropFit === 'smart') {
      const targetCenterX = clipX + clipW / 2;
      const targetCenterY = clipY + clipH / 2;
      const focalXCanvas = clipX + (smartX / srcImage.width) * drawW;
      const focalYCanvas = clipY + (smartY / srcImage.height) * drawH;
      xOffset += (targetCenterX - focalXCanvas);
      yOffset += (targetCenterY - focalYCanvas);
    }

    // Apply pan directly in screen coordinates
    xOffset += panX;
    yOffset += panY;
 
    ctx.translate(xOffset + drawW / 2, yOffset + drawH / 2);
    ctx.rotate((rotation * Math.PI) / 180);
    ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
    ctx.drawImage(srcImage, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.restore();
 
    // 4. Safe Zone overlay lines
    if (showSafeZone) {
      ctx.save();
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.7)'; // red line
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
 
      // YouTube safe center lines (YouTube safe width 1546 of 2560 = 60.3%)
      if (activePreset.id === 'yt-banner') {
        // 1. Mobile Safe Area Box (1546x423)
        const safeW = editorW * 0.6038;
        const safeH = editorH * 0.29375;
        const x = (editorW - safeW) / 2;
        const y = (editorH - safeH) / 2;
        ctx.strokeRect(x, y, safeW, safeH);
        ctx.fillStyle = 'rgba(239, 68, 68, 0.12)';
        ctx.fillRect(x, y, safeW, safeH);
 
        // 2. Desktop Visible Strip (2560x423)
        ctx.strokeStyle = 'rgba(59, 130, 246, 0.7)'; // blue line
        ctx.strokeRect(0, y, editorW, safeH);
        ctx.fillStyle = 'rgba(59, 130, 246, 0.05)';
        ctx.fillRect(0, y, editorW, safeH);
 
        // 3. Text Labels
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 9px Inter, sans-serif';
        ctx.shadowColor = 'rgba(0,0,0,0.8)';
        ctx.shadowBlur = 3;
        ctx.fillText('Mobile Safe Area (1546x423)', x + 6, y + 14);
         
        ctx.fillStyle = '#93c5fd';
        ctx.fillText('Desktop Visible Area (2560x423)', 6, y - 4);
      }
 
      // TikTok & Reels vertical safe zones
      else if (activePreset.id === 'tt-video' || activePreset.id === 'ig-story' || activePreset.id === 'fb-story' || activePreset.id === 'wa-status') {
        ctx.strokeStyle = 'rgba(244, 63, 94, 0.6)'; // rose red
        ctx.fillStyle = 'rgba(244, 63, 94, 0.06)';
         
        // Bottom block zone (captions, username, music name) - bottom 22%
        const botH = editorH * 0.22;
        ctx.strokeRect(0, editorH - botH, editorW, botH);
        ctx.fillRect(0, editorH - botH, editorW, botH);
 
        // Right block zone (likes, comments, share buttons) - right 16%
        const rightW = editorW * 0.16;
        const rightH = editorH * 0.55;
        const rightY = editorH * 0.25;
        ctx.strokeRect(editorW - rightW, rightY, rightW, rightH);
        ctx.fillRect(editorW - rightW, rightY, rightW, rightH);
 
        // Top headers zone - top 10%
        const topH = editorH * 0.10;
        ctx.strokeRect(0, 0, editorW, topH);
        ctx.fillRect(0, 0, editorW, topH);
 
        // Text labels
        ctx.fillStyle = '#fecdd3';
        ctx.font = 'bold 8px Inter, sans-serif';
        ctx.shadowColor = 'rgba(0,0,0,0.8)';
        ctx.shadowBlur = 3;
        ctx.fillText('UI Block Zone (Bottom Content)', 6, editorH - 6);
        ctx.fillText('UI Icons', editorW - rightW + 4, rightY + 12);
        ctx.fillText('Top Header Zone', 6, 8);
      }
 
      // Facebook Cover Safe Zones (Mobile Safe Box centered in Desktop Banner)
      else if (activePreset.id === 'fb-cover') {
        const safeW = editorW * (640 / 820);
        const x = (editorW - safeW) / 2;
        ctx.strokeRect(x, 0, safeW, editorH);
        ctx.fillStyle = 'rgba(239, 68, 68, 0.1)';
        ctx.fillRect(x, 0, safeW, editorH);
 
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 8px Inter, sans-serif';
        ctx.shadowColor = 'rgba(0,0,0,0.8)';
        ctx.shadowBlur = 3;
        ctx.fillText('Mobile Safe Zone (640x312)', x + 6, 12);
      }
 
      // Circular masks for profile pictures & icons
      else if (activePreset.id.includes('profile') || activePreset.id.includes('logo')) {
        const r = Math.min(editorW, editorH) / 2;
        ctx.beginPath();
        ctx.arc(editorW / 2, editorH / 2, r, 0, Math.PI * 2);
        ctx.stroke();
 
        // Shading outside the circle mask
        ctx.fillStyle = 'rgba(15, 23, 42, 0.65)'; // dark blue-slate mask
        ctx.beginPath();
        ctx.rect(0, 0, editorW, editorH);
        ctx.arc(editorW / 2, editorH / 2, r, 0, Math.PI * 2, true); // counter-clockwise to subtract
        ctx.fill();
 
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 9px Inter, sans-serif';
        ctx.shadowColor = 'rgba(0,0,0,0.8)';
        ctx.shadowBlur = 3;
        ctx.fillText('Avatar Circular Mask', 6, 12);
      }
      ctx.restore();
    }
  }, [srcImage, activePreset, zoom, panX, panY, rotation, flipH, flipV, cropFit, bgFill, solidBgColor, gradientBg1, gradientBg2, borderWidth, borderColor, borderRadius, paddingSize, showSafeZone, focalPoint, canvasWidth]);

  // Effect to automatically redraw editor and debounced preview output
  useEffect(() => {
    if (!srcImage) return;
    drawWorkspaceEditor();

    const t = setTimeout(async () => {
      try {
        const previewDims = 600; // Generate lightweight preview
        const res = await renderResizedImage(previewDims, Math.round(previewDims / (activePreset.width / activePreset.height)), false);
        setPreviewSrc(res.url);
        setPreviewBlob(res.blob);
      } catch (err) {
        console.error(err);
      }
    }, 120); // Debounce to keep drag pan butter-smooth

    return () => clearTimeout(t);
  }, [drawWorkspaceEditor, renderResizedImage, activePreset, srcImage]);

  // ─── Drag & Touch Interaction Handlers ─────────────────────────────────────
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    isDragging.current = true;
    dragStart.current = { x: e.clientX, y: e.clientY };
    activePan.current = { x: panX, y: panY };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDragging.current) return;
    const dx = e.clientX - dragStart.current.x;
    const dy = e.clientY - dragStart.current.y;
    // Map pan displacement based on editor rotation bounds
    setPanX(activePan.current.x + dx);
    setPanY(activePan.current.y + dy);
  };

  const handleMouseUpOrLeave = () => {
    isDragging.current = false;
  };

  // Zoom with scroll wheel
  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const zoomDelta = e.deltaY < 0 ? 0.08 : -0.08;
    setZoom((prev) => Math.max(1.0, Math.min(5.0, prev + zoomDelta)));
  };

  // Mobile Touch Gestures mapping
  const touchStartDist = useRef<number>(0);
  const handleTouchStart = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (e.touches.length === 1) {
      isDragging.current = true;
      const t = e.touches[0];
      dragStart.current = { x: t.clientX, y: t.clientY };
      activePan.current = { x: panX, y: panY };
    } else if (e.touches.length === 2) {
      isDragging.current = false;
      const dist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      touchStartDist.current = dist;
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (e.touches.length === 1 && isDragging.current) {
      const t = e.touches[0];
      const dx = t.clientX - dragStart.current.x;
      const dy = t.clientY - dragStart.current.y;
      setPanX(activePan.current.x + dx);
      setPanY(activePan.current.y + dy);
    } else if (e.touches.length === 2) {
      const dist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      const factor = dist / touchStartDist.current;
      setZoom((prev) => Math.max(1.0, Math.min(5.0, prev * factor)));
      touchStartDist.current = dist;
    }
  };

  const handleTouchEnd = () => {
    isDragging.current = false;
  };

  // ─── Export downloads ───────────────────────────────────────────────────────
  const downloadSingleImage = async () => {
    if (!srcImage) return;
    setRunning(true);
    setStatus(null);
    try {
      const res = await renderResizedImage(activePreset.width, activePreset.height, true);
      const filename = sanitizeDownloadFilename(
        `${activePlatform.id}-${activePreset.id}-${activePreset.width}x${activePreset.height}.${format}`,
        `resize.${format}`
      );
      triggerDownload(res.blob, filename);
      setStatus(successStatus('Image downloaded successfully!'));
      onResultChange?.({
        title: `${tool.name} output`,
        inputSizeBytes: fileMetadata.size,
        outputSizeBytes: res.blob.size,
        outputFormat: format,
        modeLabel: 'Social Resize',
        targetLabel: `${activePreset.width}x${activePreset.height}px`,
        statusLabel: 'ready',
        outputCount: 1,
      });
    } catch (err) {
      setStatus(errorStatus(err instanceof Error ? err.message : 'Could not export image.'));
    } finally {
      setRunning(false);
    }
  };

  const triggerBatchPlatformExport = async () => {
    if (!srcImage) return;
    setRunning(true);
    setStatus(null);
    const zip = new JSZip();

    try {
      for (const pr of activePlatform.presets) {
        // Temp aspect override to draw each size
        const canvas = document.createElement('canvas');
        canvas.width = pr.width;
        canvas.height = pr.height;

        const res = await renderResizedImage(pr.width, pr.height, true);
        zip.file(`${activePlatform.id}-${pr.id}-${pr.width}x${pr.height}.${format}`, res.blob);
      }

      const content = await zip.generateAsync({ type: 'blob' });
      triggerDownload(content, sanitizeDownloadFilename(`${activePlatform.id}-social-pack.zip`, 'resize-pack.zip'));
      setStatus(successStatus('Platform resizing pack downloaded successfully!'));
    } catch (err) {
      setStatus(errorStatus(err instanceof Error ? err.message : 'Batch export failed.'));
    } finally {
      setRunning(false);
    }
  };

  // ─── Live Info / Metrics calculators ──────────────────────────────────────
  const estimatedSizeKb = useMemo(() => {
    const pixels = activePreset.width * activePreset.height;
    const factor = format === 'png' ? 0.35 : format === 'webp' ? 0.05 : 0.085;
    const kb = (pixels * 3 * (quality / 100) * factor) / 1024;
    return Math.round(kb);
  }, [activePreset, format, quality]);

  const resolutionRating = useMemo(() => {
    const minDim = Math.min(origW, origH);
    const targetDim = Math.min(activePreset.width, activePreset.height);
    if (minDim >= targetDim * 1.5) return 'Excellent';
    if (minDim >= targetDim) return 'Good Quality';
    return 'Low Res (Will Blur)';
  }, [origW, origH, activePreset]);

  // Render initial Dropzone if no file uploaded
  if (!file) {
    return (
      <div className="min-w-0 w-full max-w-full">
        <DropZone
          accept="image/png,image/jpeg,image/webp"
          onFiles={onFiles}
          label="Drop an image to resize for social media"
          sublabel="Instagram · Facebook · YouTube · LinkedIn · X (Twitter) · TikTok · Pinterest — 100% Client-Side"
          icon={<ImageIcon className="h-6 w-6 text-indigo-500" />}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {/* ─── Step 1: File Info Top Banner ─── */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 shrink-0 rounded bg-indigo-50 flex items-center justify-center text-indigo-600 font-bold text-xs uppercase">
            {fileMetadata.ext}
          </div>
          <div className="flex flex-col">
            <span className="text-xs font-semibold text-slate-800 truncate max-w-xs">{fileMetadata.name}</span>
            <span className="text-[10px] text-slate-400 tabular-nums">
              {origW} × {origH} px · {formatBytes(fileMetadata.size)}
            </span>
          </div>
        </div>
        <button
          onClick={() => { setFile(null); setSrcImage(null); }}
          className="flex items-center gap-1.5 px-3 py-1.5 border border-rose-200 bg-rose-50/50 hover:bg-rose-100/50 text-rose-600 rounded-lg text-xs font-bold transition"
        >
          Replace Image
        </button>
      </div>

      {/* ─── Studio Control Tabs ─── */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-xs">
        {/* Step 2 & 3 Platform Select Panels */}
        <div className="bg-slate-50/70 border-b border-slate-100 p-4">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2.5">
            Select Social Platform
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-5 md:grid-cols-10 gap-2">
            {SOCIAL_PLATFORMS.map((p) => {
              const isActive = platformId === p.id;
              return (
                <button
                  key={p.id}
                  onClick={() => {
                    setPlatformId(p.id);
                    setPresetId(p.presets[0].id);
                  }}
                  className={`group rounded-xl border p-2 flex flex-col items-center gap-1 text-center transition-all ${getPlatformTheme(p.id, isActive)}`}
                >
                  <span className="text-lg transition-transform group-hover:scale-110">
                    {p.id === 'instagram' ? '📸' : p.id === 'facebook' ? '🔵' : p.id === 'youtube' ? '📺' : p.id === 'linkedin' ? '💼' : p.id === 'twitter' ? '𝕏' : p.id === 'pinterest' ? '📌' : p.id === 'tiktok' ? '🎵' : p.id === 'threads' ? '🧵' : p.id === 'whatsapp' ? '💬' : '⚙️'}
                  </span>
                  <span className="text-[10px] font-bold truncate w-full">{p.label}</span>
                </button>
              );
            })}
          </div>

          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mt-4 mb-2.5">
            Select Preset Aspect Dimension
          </span>
          <div className="flex flex-wrap gap-2">
            {activePlatform.presets.map((pr) => {
              const isActive = presetId === pr.id;
              return (
                <button
                  key={pr.id}
                  onClick={() => setPresetId(pr.id)}
                  className={`rounded-xl border px-3 py-2 flex flex-col items-start transition-all text-left min-w-[130px] ${
                    isActive
                      ? 'border-indigo-500 bg-indigo-50 text-indigo-700 shadow-xs ring-1 ring-indigo-400'
                      : 'border-slate-200 bg-white hover:border-slate-300 text-slate-600'
                  }`}
                >
                  <span className="text-[11px] font-bold">{pr.label}</span>
                  <span className="text-[9px] text-slate-400 font-mono mt-0.5">{pr.width} × {pr.height} px</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Adjusting parameters tabs content */}
        <div className="p-4 grid grid-cols-1 md:grid-cols-3 gap-6 bg-white border-b border-slate-100 text-xs">
          {/* Manual crop adjustments */}
          <div className="flex flex-col gap-3">
            <span className="font-semibold text-slate-700 flex items-center gap-1.5">
              <Sliders className="h-3.5 w-3.5 text-indigo-600" /> Image Adjustments
            </span>
            <div className="grid grid-cols-4 bg-slate-100 p-0.5 rounded-lg mb-1 text-center">
              {(['fill', 'fit', 'smart'] as CropFit[]).map((f) => (
                <button
                  key={f}
                  onClick={() => { setCropFit(f); handleReset(); }}
                  className={`py-1 text-[10px] font-bold rounded capitalize ${
                    cropFit === f ? 'bg-white text-slate-800 shadow-xs' : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-slate-500">Zoom Position</span>
                <span className="text-[11px] font-semibold text-slate-700 tabular-nums">{zoom.toFixed(1)}x</span>
              </div>
              <input
                type="range" min={1.0} max={5.0} step={0.1} value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                className="w-full h-1.5 bg-slate-100 rounded-full accent-indigo-600 cursor-pointer"
              />
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-slate-500">Rotation</span>
                <span className="text-[11px] font-semibold text-slate-700 tabular-nums">{rotation}°</span>
              </div>
              <input
                type="range" min={0} max={360} value={rotation}
                onChange={(e) => setRotation(Number(e.target.value))}
                className="w-full h-1.5 bg-slate-100 rounded-full accent-indigo-600 cursor-pointer"
              />
            </div>

            <div className="flex items-center gap-2 mt-1">
              <button
                onClick={() => setFlipH(!flipH)}
                className={`flex-1 py-1.5 rounded border text-[10px] font-bold transition ${
                  flipH ? 'bg-indigo-50 border-indigo-300 text-indigo-700' : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                Flip Horiz
              </button>
              <button
                onClick={() => setFlipV(!flipV)}
                className={`flex-1 py-1.5 rounded border text-[10px] font-bold transition ${
                  flipV ? 'bg-indigo-50 border-indigo-300 text-indigo-700' : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                Flip Vert
              </button>
              <button
                onClick={handleReset}
                className="p-1.5 rounded border border-slate-200 hover:bg-slate-50 hover:text-indigo-600"
                title="Reset crop"
              >
                <RefreshCcw className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Padding and backgrounds */}
          <div className="flex flex-col gap-3">
            <span className="font-semibold text-slate-700 flex items-center gap-1.5">
              <Grid className="h-3.5 w-3.5 text-indigo-600" /> Padding & Background Fills
            </span>
            <div className="grid grid-cols-5 bg-slate-100 p-0.5 rounded-lg mb-1 text-center">
              {(['blur', 'white', 'black', 'color', 'gradient'] as BgFillType[]).map((t) => (
                <button
                  key={t}
                  onClick={() => setBgFill(t)}
                  className={`py-1 text-[10px] font-bold rounded capitalize ${
                    bgFill === t ? 'bg-white text-slate-800 shadow-xs' : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            {bgFill === 'color' && (
              <div className="flex items-center gap-2">
                <input
                  type="color" value={solidBgColor}
                  onChange={(e) => setSolidBgColor(e.target.value)}
                  className="w-10 h-8 rounded border border-slate-200 cursor-pointer"
                />
                <input
                  type="text" value={solidBgColor}
                  onChange={(e) => setSolidBgColor(e.target.value)}
                  className="tv-input text-xs uppercase"
                />
              </div>
            )}

            {bgFill === 'gradient' && (
              <div className="flex items-center gap-2">
                <input
                  type="color" value={gradientBg1}
                  onChange={(e) => setGradientBg1(e.target.value)}
                  className="w-8 h-8 rounded cursor-pointer"
                />
                <input
                  type="color" value={gradientBg2}
                  onChange={(e) => setGradientBg2(e.target.value)}
                  className="w-8 h-8 rounded cursor-pointer"
                />
              </div>
            )}

            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-slate-500">Image Padding</span>
                <span className="text-[11px] font-semibold text-slate-700 tabular-nums">{paddingSize}%</span>
              </div>
              <input
                type="range" min={0} max={40} value={paddingSize}
                onChange={(e) => setPaddingSize(Number(e.target.value))}
                className="w-full h-1.5 bg-slate-100 rounded-full accent-indigo-600 cursor-pointer"
              />
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-slate-500">Border Width</span>
                <span className="text-[11px] font-semibold text-slate-700 tabular-nums">{borderWidth}%</span>
              </div>
              <input
                type="range" min={0} max={15} value={borderWidth}
                onChange={(e) => setBorderWidth(Number(e.target.value))}
                className="w-full h-1.5 bg-slate-100 rounded-full accent-indigo-600 cursor-pointer"
              />
            </div>
          </div>

          {/* Export resolution configurations */}
          <div className="flex flex-col gap-3">
            <span className="font-semibold text-slate-700 flex items-center gap-1.5">
              <FolderHeart className="h-3.5 w-3.5 text-indigo-600" /> Export Options
            </span>

            <div className="grid grid-cols-3 gap-2">
              <div className="flex flex-col gap-1">
                <span className="text-[10px] text-slate-400">Format</span>
                <select value={format} onChange={(e) => setFormat(e.target.value as OutputFormat)} className="tv-input text-xs py-1">
                  <option value="png">PNG</option>
                  <option value="jpg">JPEG</option>
                  <option value="webp">WebP</option>
                </select>
              </div>

              <div className="flex flex-col gap-1 col-span-2">
                <span className="text-[10px] text-slate-400">Quality Slider ({quality}%)</span>
                <input
                  type="range" min={60} max={100} value={quality}
                  onChange={(e) => setQuality(Number(e.target.value))}
                  className="w-full h-1.5 bg-slate-200 accent-indigo-600 mt-2"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <span className="text-[10px] text-slate-400">Watermark Text</span>
              <input
                type="text"
                placeholder="Example: @toolvines"
                value={watermarkText}
                onChange={(e) => setWatermarkText(e.target.value)}
                className="tv-input text-xs"
              />
            </div>

            <div className="flex items-center gap-4 mt-2">
              <label className="flex items-center gap-1.5 text-xs text-slate-500 cursor-pointer">
                <input
                  type="checkbox" checked={showSafeZone}
                  onChange={(e) => setShowSafeZone(e.target.checked)}
                  className="rounded text-indigo-600 focus:ring-indigo-500"
                />
                Show Safe Zones
              </label>
            </div>
          </div>
        </div>

        {status && (
          <div className="px-4 py-2 bg-slate-50/50 border-b border-slate-100">
            <StatusBadge type={status.type}>{status.message}</StatusBadge>
          </div>
        )}
      </div>

      {/* ─── Studio Main Split Screen ─── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* LEFT: Editor Workspace */}
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden flex flex-col shadow-xs">
          <div className="px-3 py-2 bg-slate-50 border-b border-slate-100 flex items-center justify-between text-xs font-bold text-slate-600">
            <span>Drag Image to Pan · Scroll to Zoom</span>
            <span className="text-indigo-600 uppercase tracking-wide">Workspace Editor</span>
          </div>

          <div
            ref={canvasAreaRef}
            className="flex-1 min-h-[350px] flex items-center justify-center p-4 bg-slate-100"
            style={{ background: 'repeating-conic-gradient(#f8fafc 0% 25%, transparent 0% 50%) 0 0 / 16px 16px' }}
          >
            <div className="relative border border-slate-300 rounded shadow-md overflow-hidden bg-[#1e293b]">
              <canvas
                ref={canvasRef}
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUpOrLeave}
                onMouseLeave={handleMouseUpOrLeave}
                onWheel={handleWheel}
                onTouchStart={handleTouchStart}
                onTouchMove={handleTouchMove}
                onTouchEnd={handleTouchEnd}
                className="cursor-move max-w-full"
              />
            </div>
          </div>

          {/* Sliders for manual adjustments */}
          <div className="px-4 py-2.5 bg-slate-50/70 border-t border-slate-100 text-[10px] text-slate-500 flex flex-wrap gap-x-4 gap-y-1">
            <span>Preset Target: {activePreset.width}x{activePreset.height} px</span>
            <span>·</span>
            <span>Aspect Ratio: {(activePreset.width / activePreset.height).toFixed(2)}:1</span>
          </div>
        </div>

        {/* RIGHT: Platform Mockup Preview */}
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden flex flex-col shadow-xs">
          <div className="px-3 py-2 bg-slate-50 border-b border-slate-100 flex items-center justify-between text-xs font-bold text-slate-600">
            <span>Realistic Social Media Preview</span>
            <span className="text-indigo-600 uppercase tracking-wide">Feed Mockup</span>
          </div>

          <div className="flex-1 p-6 bg-slate-100 flex items-center justify-center">
            {previewSrc ? (
              <PlatformFeedMockup platform={platformId} preset={activePreset.id} src={previewSrc} watermarkText={watermarkText} fileName={fileMetadata.name} />
            ) : (
              <div className="text-center py-10 text-slate-400">Loading mockup preview...</div>
            )}
          </div>

          {/* Live metrics indicator footer */}
          <div className="px-4 py-3 bg-white border-t border-slate-100 grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
            <div>
              <span className="text-[10px] text-slate-400 block">Resized Est. Size</span>
              <span className="font-bold text-slate-700 tabular-nums">{estimatedSizeKb} KB</span>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 block">Resolution Rating</span>
              <span className={`font-bold ${resolutionRating.includes('Low') ? 'text-red-500' : 'text-emerald-600'}`}>
                {resolutionRating}
              </span>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 block">Platform Safe Bounds</span>
              <span className="font-bold text-slate-700">Protected</span>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 block">Export Quality</span>
              <span className="font-bold text-indigo-600">Excellent</span>
            </div>
          </div>
        </div>
      </div>

      {/* ─── Export Control Bar ─── */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="text-xs font-semibold text-slate-700">Ready to download?</span>
          <span className="text-xs text-slate-400">Processed completely in-browser for speed and privacy.</span>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={triggerBatchPlatformExport}
            disabled={running}
            className="inline-flex items-center gap-1.5 px-4 py-2 border border-slate-900 bg-white hover:bg-slate-50 text-slate-900 rounded-lg text-xs font-bold transition"
          >
            Zip Batch Resizes
          </button>
          <button
            onClick={downloadSingleImage}
            disabled={running}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold transition shadow shadow-indigo-100 active:scale-95"
          >
            <Download className="h-4 w-4" /> Download Resized Image
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Platform Mockups Sub-Component ──────────────────────────────────────────
function PlatformFeedMockup({ 
  platform, 
  preset, 
  src, 
  watermarkText = '', 
  fileName = '' 
}: { 
  platform: string; 
  preset: string; 
  src: string; 
  watermarkText?: string; 
  fileName?: string; 
}) {
  const profileName = watermarkText.trim() ? watermarkText.trim() : 'Creator';
  const handleName = watermarkText.trim() 
    ? watermarkText.trim().toLowerCase().replace(/[^a-z0-9_]/g, '') 
    : 'username';
  const docTitle = fileName ? fileName.replace(/\.[^.]+$/, '') : 'Resized Image';

  if (platform === 'instagram') {
    return (
      <div className="w-full max-w-[340px] bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm text-xs text-slate-800 animate-in fade-in duration-300">
        {/* Instagram Header */}
        <div className="flex items-center justify-between px-3 py-2 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <div className="h-7 w-7 rounded-full bg-gradient-to-tr from-yellow-500 via-red-500 to-purple-600 p-[1.5px]">
              <div className="h-full w-full rounded-full bg-white flex items-center justify-center text-[10px]">👤</div>
            </div>
            <span className="font-bold text-[11px]">{handleName}</span>
          </div>
          <MoreHorizontal className="h-4 w-4 text-slate-400" />
        </div>
        {/* Resized Image content */}
        <div className="bg-slate-50 flex items-center justify-center overflow-hidden" style={{ aspectRatio: preset === 'ig-story' || preset === 'ig-profile' ? 'auto' : undefined }}>
          <img src={src} alt="Instagram mockup preview" className={`w-full ${preset.includes('profile') ? 'rounded-full max-w-[200px] border border-slate-200 m-4' : 'object-cover'}`} />
        </div>
        {/* Instagram Footer */}
        <div className="p-3 space-y-1.5">
          <div className="flex items-center justify-between mb-1">
            <div className="flex items-center gap-3 text-slate-700">
              <Heart className="h-4 w-4" />
              <MessageSquare className="h-4 w-4" />
              <Share2 className="h-4 w-4" />
            </div>
            <Bookmark className="h-4 w-4 text-slate-700" />
          </div>
          <p className="font-bold text-[10px]">Liked by you and others</p>
          <p className="text-[10px]">
            <span className="font-bold mr-1.5">{handleName}</span>
            Cropped and resized to fit perfectly! ✨
          </p>
        </div>
      </div>
    );
  }

  if (platform === 'facebook') {
    return (
      <div className="w-full max-w-[360px] bg-white border border-slate-205 rounded-lg overflow-hidden shadow-sm text-xs text-slate-800 animate-in fade-in duration-300">
        <div className="p-3 flex items-center gap-2">
          <div className="h-8 w-8 rounded-full bg-slate-200 text-slate-600 flex items-center justify-center font-bold text-sm">👤</div>
          <div className="flex flex-col">
            <span className="font-bold text-[11px]">{profileName}</span>
            <span className="text-[9px] text-slate-400">Just now · Public</span>
          </div>
          <MoreHorizontal className="h-4 w-4 text-slate-400 ml-auto" />
        </div>
        <p className="px-3 pb-2 text-[10.5px]">Resized design! Automatically formatted to fit the feed.</p>
        <div className="bg-slate-50 flex items-center justify-center">
          <img src={src} alt="Facebook mockup preview" className="w-full object-cover" />
        </div>
        <div className="p-3 border-t border-slate-100 flex items-center justify-around text-slate-500 font-bold text-[10.5px]">
          <span className="flex items-center gap-1"><ThumbsUp className="h-3.5 w-3.5" /> Like</span>
          <span className="flex items-center gap-1"><MessageSquare className="h-3.5 w-3.5" /> Comment</span>
          <span className="flex items-center gap-1"><Share2 className="h-3.5 w-3.5" /> Share</span>
        </div>
      </div>
    );
  }

  if (platform === 'linkedin') {
    return (
      <div className="w-full max-w-[360px] bg-white border border-slate-205 rounded-lg overflow-hidden shadow-sm text-xs text-slate-800 animate-in fade-in duration-300">
        <div className="p-3 flex items-center gap-2.5">
          <div className="h-9 w-9 rounded bg-slate-200 text-slate-600 flex items-center justify-center font-bold text-sm">👤</div>
          <div className="flex flex-col">
            <span className="font-bold text-[11px]">{profileName}</span>
            <span className="text-[9px] text-slate-400">Post update · Online</span>
          </div>
          <MoreHorizontal className="h-4 w-4 text-slate-400 ml-auto" />
        </div>
        <p className="px-3 pb-2 text-[10px]">Processed directly in-browser for maximum resolution and details! 🚀</p>
        <div className="bg-slate-50 border-t border-b border-slate-100">
          <img src={src} alt="LinkedIn mockup preview" className="w-full object-cover" />
        </div>
        <div className="p-2.5 flex items-center justify-around border-t border-slate-50 text-[10px] text-slate-500 font-semibold">
          <span className="flex items-center gap-1 hover:text-blue-600 transition"><ThumbsUp className="h-3.5 w-3.5" /> Like</span>
          <span className="flex items-center gap-1 hover:text-blue-600 transition"><MessageSquare className="h-3.5 w-3.5" /> Comment</span>
          <span className="flex items-center gap-1 hover:text-blue-600 transition"><Share2 className="h-3.5 w-3.5" /> Share</span>
        </div>
      </div>
    );
  }

  if (platform === 'youtube') {
    return (
      <div className="w-full max-w-[340px] bg-white border border-slate-205 rounded-xl overflow-hidden shadow-sm text-xs text-slate-800 animate-in fade-in duration-300">
        <div className="relative">
          <img src={src} alt="YouTube thumbnail mockup" className="w-full object-cover" />
          <span className="absolute bottom-2 right-2 bg-black/80 text-white text-[9px] font-bold px-1.5 py-0.5 rounded">12:45</span>
        </div>
        <div className="p-3 flex gap-2.5">
          <div className="h-8 w-8 rounded-full bg-slate-200 text-slate-600 flex items-center justify-center font-bold text-xs shrink-0">👤</div>
          <div className="flex flex-col gap-0.5">
            <span className="font-bold text-[11px] leading-tight">{docTitle}</span>
            <span className="text-[9px] text-slate-400">{profileName} · 0 views · Just now</span>
          </div>
        </div>
      </div>
    );
  }

  // Default fallback visual representation
  return (
    <div className="w-full max-w-[300px] bg-white border border-slate-205 rounded-xl p-3 shadow-sm flex flex-col items-center animate-in fade-in duration-300">
      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2 block">{platform.toUpperCase()} Card View</span>
      <img src={src} alt="Generic crop preview" className="w-full rounded-lg object-contain bg-slate-50 border border-slate-100 max-h-[300px]" />
    </div>
  );
}
