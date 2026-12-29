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
  Heart,
  ZoomIn,
  ZoomOut,
  RotateCw,
  FlipHorizontal,
  FlipVertical,
  Maximize2
} from 'lucide-react';
import JSZip from 'jszip';
import type { Tool } from '@/lib/catalog';
import { DropZone } from '@/components/tools/shared/DropZone';
import { PreviewPanel } from '@/components/tools/shared/PreviewPanel';
import { StatRow } from '@/components/tools/shared/StatRow';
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

  const [showAdvanced, setShowAdvanced] = useState<boolean>(false);
  const [rawPreviewUrl, setRawPreviewUrl] = useState<string>('');

  // ─── Modal Inspection Lightbox States ────────────────────────────────────
  const [modalIsExpanded, setModalIsExpanded] = useState<boolean>(false);
  const [modalTab, setModalTab] = useState<'output' | 'input'>('output');
  const [modalZoom, setModalZoom] = useState<number>(1.0);
  const [modalRotation, setModalRotation] = useState<number>(0);
  const [modalFlipH, setModalFlipH] = useState<boolean>(false);
  const [modalFlipV, setModalFlipV] = useState<boolean>(false);

  const openLightboxModal = (tab: 'output' | 'input' = 'output') => {
    setModalTab(tab);
    setModalZoom(1.0);
    setModalRotation(0);
    setModalFlipH(false);
    setModalFlipV(false);
    setModalIsExpanded(true);
  };

  const closeLightboxModal = () => {
    setModalIsExpanded(false);
    setModalZoom(1.0);
    setModalRotation(0);
    setModalFlipH(false);
    setModalFlipV(false);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && modalIsExpanded) {
        closeLightboxModal();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [modalIsExpanded]);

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
      const instantUrl = URL.createObjectURL(fileItem);
      setRawPreviewUrl(instantUrl);
      setPreviewSrc(instantUrl);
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
 
      // YouTube safe center lines (YouTube safe width 1235 of 2560 = 48.24%)
      if (activePreset.id === 'yt-banner') {
        // 1. Mobile Safe Area Box (1235x338)
        const safeW = editorW * (1235 / 2560);
        const safeH = editorH * (338 / 1440);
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
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              setFile(null);
              setSrcImage(null);
              setRawPreviewUrl('');
              setPreviewSrc('');
              handleReset();
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-lg text-xs font-bold transition shadow-2xs cursor-pointer"
          >
            <RefreshCcw className="h-3.5 w-3.5" /> Start Over
          </button>
        </div>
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
                  className={`group rounded-xl border p-2.5 flex flex-col items-center gap-1.5 text-center transition-all ${
                    isActive
                      ? 'border-indigo-500 bg-indigo-50/80 shadow-md ring-2 ring-indigo-400/40 text-indigo-900 font-bold scale-[1.02]'
                      : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-xs text-slate-700'
                  }`}
                >
                  <div className="h-6 w-6 flex items-center justify-center transition-transform group-hover:scale-110">
                    {p.id === 'instagram' && (
                      <div className="h-6 w-6 rounded-lg bg-gradient-to-tr from-amber-500 via-rose-500 to-purple-600 flex items-center justify-center text-white shadow-xs p-1">
                        <svg className="w-full h-full fill-current" viewBox="0 0 24 24"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/></svg>
                      </div>
                    )}
                    {p.id === 'facebook' && (
                      <div className="h-6 w-6 rounded-lg bg-blue-600 flex items-center justify-center text-white shadow-xs p-1">
                        <svg className="w-full h-full fill-current" viewBox="0 0 24 24"><path d="M9 8H6v4h3v12h5V12h3.642L18 8h-4V6.333C14 5.374 14.5 5 15.5 5H18V0h-3.808C10.592 0 9 1.583 9 4.615V8z"/></svg>
                      </div>
                    )}
                    {p.id === 'youtube' && (
                      <div className="h-6 w-6 rounded-lg bg-red-600 flex items-center justify-center text-white shadow-xs p-1">
                        <svg className="w-full h-full fill-current" viewBox="0 0 24 24"><path d="M19.615 3.184c-3.604-.246-11.631-.245-15.23 0-3.897.266-4.356 2.62-4.385 8.816.029 6.185.484 8.549 4.385 8.816 3.6.245 11.626.246 15.23 0 3.897-.266 4.356-2.62 4.385-8.816-.029-6.185-.484-8.549-4.385-8.816zm-10.615 12.816v-8l8 3.993-8 4.007z"/></svg>
                      </div>
                    )}
                    {p.id === 'linkedin' && (
                      <div className="h-6 w-6 rounded-lg bg-sky-700 flex items-center justify-center text-white shadow-xs p-1">
                        <svg className="w-full h-full fill-current" viewBox="0 0 24 24"><path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.762-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z"/></svg>
                      </div>
                    )}
                    {p.id === 'twitter' && (
                      <div className="h-6 w-6 rounded-lg bg-slate-900 flex items-center justify-center text-white shadow-xs p-1">
                        <svg className="w-full h-full fill-current" viewBox="0 0 24 24"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
                      </div>
                    )}
                    {p.id === 'pinterest' && (
                      <div className="h-6 w-6 rounded-lg bg-red-700 flex items-center justify-center text-white shadow-xs p-1">
                        <svg className="w-full h-full fill-current" viewBox="0 0 24 24"><path d="M12 0c-6.627 0-12 5.372-12 12 0 5.084 3.163 9.426 7.627 11.174-.105-.949-.2-2.405.042-3.441.218-.937 1.407-5.965 1.407-5.965s-.359-.719-.359-1.782c0-1.668.967-2.914 2.171-2.914 1.023 0 1.518.769 1.518 1.69 0 1.029-.655 2.568-.994 3.995-.283 1.194.599 2.169 1.777 2.169 2.133 0 3.772-2.249 3.772-5.495 0-2.873-2.064-4.882-5.012-4.882-3.414 0-5.418 2.561-5.418 5.207 0 1.031.397 2.138.893 2.738.098.119.112.224.083.345-.09.375-.293 1.199-.334 1.363-.053.225-.172.271-.401.165-1.495-.69-2.433-2.878-2.433-4.646 0-3.776 2.748-7.252 7.92-7.252 4.158 0 7.392 2.967 7.392 6.923 0 4.135-2.607 7.462-6.233 7.462-1.214 0-2.354-.629-2.758-1.379l-.749 2.848c-.269 1.045-1.004 2.352-1.498 3.146 1.123.345 2.306.535 3.55.535 6.627 0 12-5.373 12-12 0-6.628-5.373-12-12-12z"/></svg>
                      </div>
                    )}
                    {p.id === 'tiktok' && (
                      <div className="h-6 w-6 rounded-lg bg-slate-950 flex items-center justify-center text-teal-400 shadow-xs p-1">
                        <svg className="w-full h-full fill-current" viewBox="0 0 24 24"><path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-1-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"/></svg>
                      </div>
                    )}
                    {p.id === 'threads' && (
                      <div className="h-6 w-6 rounded-lg bg-slate-900 flex items-center justify-center text-white shadow-xs p-1">
                        <svg className="w-full h-full fill-current" viewBox="0 0 24 24"><path d="M12 24c6.627 0 12-5.373 12-12S18.627 0 12 0 0 5.373 0 12s5.373 12 12 12zm.12-18.72c3.48 0 5.88 2.04 5.88 5.4 0 .96-.18 1.92-.54 2.76l-1.44-.72c.24-.6.36-1.26.36-1.92 0-2.4-1.68-3.72-4.26-3.72-2.7 0-4.56 1.68-4.56 4.32 0 2.46 1.62 4.14 4.2 4.14 1.38 0 2.46-.54 3.06-1.5l1.32.96c-.9 1.38-2.46 2.16-4.38 2.16-3.66 0-6.06-2.46-6.06-5.76 0-3.48 2.52-6.12 6.42-6.12z"/></svg>
                      </div>
                    )}
                    {p.id === 'whatsapp' && (
                      <div className="h-6 w-6 rounded-lg bg-emerald-600 flex items-center justify-center text-white shadow-xs p-1">
                        <svg className="w-full h-full fill-current" viewBox="0 0 24 24"><path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981z"/></svg>
                      </div>
                    )}
                    {p.id === 'logo' && (
                      <div className="h-6 w-6 rounded-lg bg-gradient-to-tr from-cyan-500 to-indigo-600 flex items-center justify-center text-white font-black text-[10px] shadow-xs">
                        TV
                      </div>
                    )}
                  </div>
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

          {/* Toggle for Advanced Controls Drawer */}
          <div className="flex items-center justify-between border-t border-slate-100 px-4 py-2 bg-slate-50/50">
            <button
              onClick={() => setShowAdvanced(!showAdvanced)}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 hover:text-indigo-800 transition"
            >
              <Sliders className="h-3.5 w-3.5" />
              {showAdvanced ? 'Hide Advanced Fine-Tuning' : '⚡ Show Fine-Tuning (Padding, Background, Format)'}
            </button>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setZoom((prev) => Math.min(5.0, prev + 0.2))}
                className="px-2 py-1 rounded bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50"
                title="Zoom In"
              >
                + Zoom
              </button>
              <button
                onClick={() => setZoom((prev) => Math.max(1.0, prev - 0.2))}
                className="px-2 py-1 rounded bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50"
                title="Zoom Out"
              >
                - Zoom
              </button>
              <button
                onClick={() => setRotation((prev) => (prev + 90) % 360)}
                className="px-2 py-1 rounded bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50"
                title="Rotate 90deg"
              >
                🔄 Rotate
              </button>
            </div>
          </div>
        </div>

        {/* Collapsible Adjusting parameters tabs content */}
        {showAdvanced && (
          <div className="p-4 grid grid-cols-1 md:grid-cols-3 gap-6 bg-white border-b border-slate-100 text-xs animate-in fade-in duration-200">
            {/* Manual crop adjustments */}
            <div className="flex flex-col gap-3">
              <span className="font-semibold text-slate-700 flex items-center gap-1.5">
                <Sliders className="h-3.5 w-3.5 text-indigo-600" /> Image Mode
              </span>
              <div className="grid grid-cols-3 bg-slate-100 p-0.5 rounded-lg mb-1 text-center">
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
                  <span className="text-[11px] font-medium text-slate-500">Zoom Level</span>
                  <span className="text-[11px] font-semibold text-slate-700 tabular-nums">{zoom.toFixed(1)}x</span>
                </div>
                <input aria-label="Zoom Level"
                  type="range" min={1.0} max={5.0} step={0.1} value={zoom}
                  onChange={(e) => setZoom(Number(e.target.value))}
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
                <Grid className="h-3.5 w-3.5 text-indigo-600" /> Background Fill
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
                  <input aria-label="Background color"
                    type="color" value={solidBgColor}
                    onChange={(e) => setSolidBgColor(e.target.value)}
                    className="w-10 h-8 rounded border border-slate-200 cursor-pointer"
                  />
                  <input aria-label="Background color code"
                    type="text" value={solidBgColor}
                    onChange={(e) => setSolidBgColor(e.target.value)}
                    className="tv-input text-xs uppercase"
                  />
                </div>
              )}

              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium text-slate-500">Padding</span>
                  <span className="text-[11px] font-semibold text-slate-700 tabular-nums">{paddingSize}%</span>
                </div>
                <input aria-label="Padding"
                  type="range" min={0} max={40} value={paddingSize}
                  onChange={(e) => setPaddingSize(Number(e.target.value))}
                  className="w-full h-1.5 bg-slate-100 rounded-full accent-indigo-600 cursor-pointer"
                />
              </div>
            </div>

            {/* Export options */}
            <div className="flex flex-col gap-3">
              <span className="font-semibold text-slate-700 flex items-center gap-1.5">
                <FolderHeart className="h-3.5 w-3.5 text-indigo-600" /> Format & Export
              </span>

              <div className="grid grid-cols-2 gap-2">
                <div className="flex flex-col gap-1">
                  <span className="text-[10px] text-slate-400">Format</span>
                  <select aria-label="Format" value={format} onChange={(e) => setFormat(e.target.value as OutputFormat)} className="tv-input text-xs py-1">
                    <option value="png">PNG</option>
                    <option value="jpg">JPEG</option>
                    <option value="webp">WebP</option>
                  </select>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-[10px] text-slate-400">Quality ({quality}%)</span>
                  <input aria-label="Quality"
                    type="range" min={60} max={100} value={quality}
                    onChange={(e) => setQuality(Number(e.target.value))}
                    className="w-full h-1.5 bg-slate-200 accent-indigo-600 mt-2"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <span className="text-[10px] text-slate-400">Watermark Text</span>
                <input aria-label="Watermark Text"
                  type="text"
                  placeholder="Example: @toolvines"
                  value={watermarkText}
                  onChange={(e) => setWatermarkText(e.target.value)}
                  className="tv-input text-xs"
                />
              </div>
            </div>
          </div>
        )}

        {status && (
          <div className="px-4 py-2 bg-slate-50/50 border-b border-slate-100">
            <StatusBadge type={status.type}>{status.message}</StatusBadge>
          </div>
        )}
      </div>

      {/* ─── Studio Main Split Screen (Dual PreviewPanel) ─── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* LEFT: Original Input Image PreviewPanel */}
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden flex flex-col">
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 bg-slate-50/50">
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Original Image</span>
            <span className="text-xs font-bold text-slate-700 tabular-nums">{formatBytes(fileMetadata.size)}</span>
          </div>
          <PreviewPanel
            title="Original"
            src={rawPreviewUrl || previewSrc}
            alt="Original input"
            emptyLabel="Original Image"
            onCrop={(croppedBlob, croppedDataUrl) => {
              const croppedFile = new File([croppedBlob], fileMetadata.name, { type: croppedBlob.type });
              setFile(croppedFile);
              setRawPreviewUrl(croppedDataUrl);
              setPreviewSrc(croppedDataUrl);
              loadSourceImage(croppedDataUrl);
            }}
          />
          <div className="px-4 py-3 space-y-1.5 border-t border-slate-100 bg-white">
            <StatRow label="Dimensions" value={`${origW} × ${origH} px`} />
            <StatRow label="Format" value={fileMetadata.ext || 'PNG'} />
          </div>
        </div>

        {/* RIGHT: Feed Card Mockup Card */}
        <div className="rounded-2xl border border-indigo-200 bg-white shadow-sm overflow-hidden flex flex-col">
          <div className="flex items-center justify-between px-4 py-3 border-b border-indigo-100 bg-indigo-50/40">
            <span className="text-[10px] font-black uppercase tracking-widest text-indigo-600">Feed Card Mockup</span>
            <span className="text-xs font-bold text-indigo-700 tabular-nums">{activePreset.width} × {activePreset.height} px</span>
          </div>

          <div
            className="group relative p-6 bg-slate-50 flex flex-col items-center justify-center cursor-zoom-in min-h-[300px]"
            onClick={() => openLightboxModal('output')}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') openLightboxModal('output'); }}
          >
            {previewSrc ? (
              <PlatformFeedMockup platform={platformId} preset={activePreset.id} src={previewSrc} watermarkText={watermarkText} fileName={fileMetadata.name} />
            ) : (
              <div className="text-center py-10 text-slate-400">Loading mockup preview...</div>
            )}

            <div className="absolute inset-0 bg-slate-950/10 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity duration-200 rounded-b-2xl pointer-events-none">
              <span className="bg-white/95 px-3 py-1.5 rounded-lg text-xs font-bold text-slate-800 shadow-sm flex items-center gap-1.5">
                <Maximize2 className="h-3.5 w-3.5 text-indigo-600" /> Click to Inspect Mockup
              </span>
            </div>
          </div>

          <div className="px-4 py-3 space-y-1.5 border-t border-slate-100 bg-white">
            <StatRow label="Target Dimensions" value={`${activePreset.width} × ${activePreset.height} px`} highlight />
            <StatRow label="Estimated Size" value={`~${estimatedSizeKb} KB`} />
            <StatRow label="Output Format" value={format.toUpperCase()} />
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
            onClick={() => {
              setFile(null);
              setSrcImage(null);
              setRawPreviewUrl('');
              setPreviewSrc('');
              handleReset();
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-lg text-xs font-bold transition shadow-2xs cursor-pointer"
          >
            <RefreshCcw className="h-4 w-4" /> Start Over
          </button>
          <button
            onClick={triggerBatchPlatformExport}
            disabled={running}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 border border-slate-900 bg-white hover:bg-slate-50 text-slate-900 rounded-lg text-xs font-bold transition"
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

      {/* Legal Trademark Disclaimer */}
      <p className="text-[10px] text-slate-400 text-center px-4 leading-relaxed">
        Disclaimer: All social media platform logos, trademarks, and brand names (Instagram, Facebook, YouTube, LinkedIn, X/Twitter, Pinterest, TikTok, Threads, WhatsApp) belong to their respective owners. ToolVines is not affiliated, associated, authorized, endorsed by, or in any way officially connected with these platforms. Logos are used solely for asset classification and preview compatibility.
      </p>

      {/* ─── Lightbox Full-Screen Inspection Modal (Matching ImageToPdf.tsx) ─── */}
      {modalIsExpanded && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 backdrop-blur-md p-4 animate-in fade-in duration-200"
          onClick={closeLightboxModal}
        >
          <div
            className="relative flex flex-col w-full max-w-[90vw] lg:max-w-5xl h-[88vh] bg-white dark:bg-slate-900 rounded-2xl shadow-2xl overflow-hidden border border-slate-200 dark:border-slate-800"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Top Control Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/80">
              <div className="flex items-center gap-3">
                {/* Modal Tab Switcher Pills */}
                <div className="flex bg-slate-200/70 dark:bg-slate-800 p-0.5 rounded-lg text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => setModalTab('output')}
                    className={`px-3 py-1 rounded-md transition ${
                      modalTab === 'output'
                        ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                    }`}
                  >
                    Resized Output ({activePreset.width} × {activePreset.height})
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalTab('input')}
                    className={`px-3 py-1 rounded-md transition ${
                      modalTab === 'input'
                        ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                    }`}
                  >
                    Original Input ({origW} × {origH})
                  </button>
                </div>
              </div>

              {/* Toolbar Controls */}
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700">
                  <button
                    type="button"
                    disabled={modalZoom <= 0.5}
                    onClick={() => setModalZoom((z) => Math.max(0.5, z - 0.1))}
                    className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 disabled:opacity-30 transition"
                    title="Zoom Out"
                  >
                    <ZoomOut className="h-4 w-4" />
                  </button>
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-200 min-w-[45px] text-center select-none">
                    {Math.round(modalZoom * 100)}%
                  </span>
                  <button
                    type="button"
                    disabled={modalZoom >= 3.0}
                    onClick={() => setModalZoom((z) => Math.min(3.0, z + 0.1))}
                    className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 disabled:opacity-30 transition"
                    title="Zoom In"
                  >
                    <ZoomIn className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalZoom(1.0)}
                    className="text-[10px] font-bold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/40 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 px-2.5 py-1 rounded-md transition"
                  >
                    Reset Zoom
                  </button>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setModalRotation((r) => (r + 90) % 360)}
                    className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition flex items-center gap-1 text-xs font-semibold"
                    title="Rotate 90°"
                  >
                    <RotateCw className="h-4 w-4" /> Rotate
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalFlipH((f) => !f)}
                    className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition flex items-center gap-1 text-xs font-semibold"
                    title="Flip Horizontally"
                  >
                    <FlipHorizontal className="h-4 w-4" /> Flip H
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalFlipV((f) => !f)}
                    className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition flex items-center gap-1 text-xs font-semibold"
                    title="Flip Vertically"
                  >
                    <FlipVertical className="h-4 w-4" /> Flip V
                  </button>
                </div>

                <button
                  type="button"
                  onClick={downloadSingleImage}
                  className="p-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white transition font-bold text-xs flex items-center gap-1 px-3"
                  title="Download Image"
                >
                  <Download className="h-4 w-4" /> Download
                </button>

                <button
                  type="button"
                  onClick={closeLightboxModal}
                  className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500 hover:text-slate-800 dark:hover:text-white transition"
                  title="Close preview"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Modal Body Container */}
            <div className="flex-grow overflow-auto bg-slate-100/60 dark:bg-slate-950/60 p-4">
              <div className="relative flex w-full h-full overflow-auto p-4 min-h-[420px]">
                <div className="m-auto flex items-center justify-center p-6 shrink-0">
                  {modalTab === 'output' ? (
                    previewSrc ? (
                      <img
                        src={previewSrc}
                        alt="Resized output preview"
                        style={{
                          width: `${580 * modalZoom}px`,
                          maxWidth: 'none',
                          transform: `rotate(${modalRotation}deg) scaleX(${modalFlipH ? -1 : 1}) scaleY(${modalFlipV ? -1 : 1})`,
                          transition: 'transform 0.2s ease-out, width 0.2s ease-out',
                          transformOrigin: 'center center',
                        }}
                        className="max-h-[68vh] object-contain rounded-lg shadow-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shrink-0"
                      />
                    ) : null
                  ) : (
                    (rawPreviewUrl || previewSrc) && (
                      <img
                        src={rawPreviewUrl || previewSrc}
                        alt="Original input preview"
                        style={{
                          width: `${520 * modalZoom}px`,
                          maxWidth: 'none',
                          transform: `rotate(${modalRotation}deg) scaleX(${modalFlipH ? -1 : 1}) scaleY(${modalFlipV ? -1 : 1})`,
                          transition: 'transform 0.2s ease-out, width 0.2s ease-out',
                          transformOrigin: 'center center',
                        }}
                        className="max-h-[65vh] object-contain rounded-lg shadow-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shrink-0"
                      />
                    )
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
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
    if (preset === 'yt-banner') {
      return (
        <div className="w-full max-w-[360px] bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-md text-xs text-slate-100 animate-in fade-in duration-300">
          <div className="relative w-full h-[120px] bg-slate-950 flex items-center justify-center overflow-hidden">
            <img src={src} alt="YouTube TV/Desktop Banner" className="w-full h-full object-cover" />
            <div className="absolute bottom-2 right-2 bg-slate-950/80 px-2 py-0.5 rounded text-[9px] text-indigo-300 font-mono">TV/Desktop Full Banner (2560×1440)</div>
          </div>
          <div className="p-3 flex items-center gap-3 bg-slate-900 border-t border-slate-800">
            <div className="h-9 w-9 rounded-full bg-red-600 flex items-center justify-center font-bold text-white text-xs shrink-0">📺</div>
            <div className="flex flex-col">
              <span className="font-bold text-[11px]">{profileName}</span>
              <span className="text-[9px] text-slate-400">TV & Desktop Channel Banner</span>
            </div>
          </div>
        </div>
      );
    }

    if (preset === 'yt-banner-mobile') {
      return (
        <div className="w-full max-w-[360px] bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-md text-xs text-slate-100 animate-in fade-in duration-300">
          <div className="relative w-full aspect-[1235/338] bg-slate-950 flex items-center justify-center overflow-hidden">
            <img src={src} alt="YouTube Mobile Safe Banner" className="w-full h-full object-cover" />
            <div className="absolute bottom-1 right-2 bg-slate-950/80 px-1.5 py-0.5 rounded text-[8px] text-emerald-400 font-mono">Mobile Safe Area (1235×338)</div>
          </div>
          <div className="p-3 flex items-center gap-3 bg-slate-900 border-t border-slate-800">
            <div className="h-9 w-9 rounded-full bg-red-600 flex items-center justify-center font-bold text-white text-xs shrink-0">📱</div>
            <div className="flex flex-col">
              <span className="font-bold text-[11px]">{profileName}</span>
              <span className="text-[9px] text-slate-400">Mobile Safe Area (1235 × 338 px)</span>
            </div>
          </div>
        </div>
      );
    }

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

  if (platform === 'twitter') {
    return (
      <div className="w-full max-w-[360px] bg-black text-white border border-slate-800 rounded-xl overflow-hidden shadow-md text-xs animate-in fade-in duration-300">
        <div className="p-3 flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-full bg-slate-800 flex items-center justify-center font-bold text-xs">👤</div>
          <div className="flex flex-col">
            <span className="font-bold text-[11px] leading-none">{profileName}</span>
            <span className="text-[10px] text-slate-400">@{handleName} · 1m</span>
          </div>
        </div>
        <p className="px-3 pb-2 text-[11px]">Optimized and resized to fit perfectly on X / Twitter! 𝕏</p>
        <div className="bg-slate-950 flex items-center justify-center overflow-hidden border-y border-slate-800">
          <img src={src} alt="Twitter post mockup" className="w-full object-cover max-h-[280px]" />
        </div>
        <div className="p-2.5 flex items-center justify-around text-slate-400 text-[10px]">
          <span className="flex items-center gap-1"><MessageSquare className="h-3.5 w-3.5" /> 12</span>
          <span className="flex items-center gap-1"><Share2 className="h-3.5 w-3.5" /> 4</span>
          <span className="flex items-center gap-1"><Heart className="h-3.5 w-3.5" /> 89</span>
        </div>
      </div>
    );
  }

  if (platform === 'tiktok') {
    return (
      <div className="w-full max-w-[260px] h-[380px] bg-slate-950 rounded-2xl overflow-hidden shadow-xl text-white relative border border-slate-800 flex flex-col justify-between p-3 animate-in fade-in duration-300">
        <img src={src} alt="TikTok video mockup" className="absolute inset-0 w-full h-full object-cover" />
        <div className="relative z-10 flex justify-between items-center text-[10px] font-bold text-white/90">
          <span>Following | For You</span>
          <span>🔍</span>
        </div>
        <div className="relative z-10 flex justify-between items-end">
          <div className="space-y-1 max-w-[75%]">
            <span className="font-bold text-[11px] block">@{handleName}</span>
            <p className="text-[9.5px] text-white/90 line-clamp-2">Resized for TikTok vertical video feed & cover format 🎵</p>
          </div>
          <div className="flex flex-col items-center gap-3 text-white text-xs">
            <div className="flex flex-col items-center"><Heart className="h-5 w-5 fill-rose-500 text-rose-500" /><span className="text-[8px]">14.2K</span></div>
            <div className="flex flex-col items-center"><MessageSquare className="h-5 w-5 fill-white/20" /><span className="text-[8px]">382</span></div>
            <div className="flex flex-col items-center"><Bookmark className="h-5 w-5 fill-amber-400 text-amber-400" /><span className="text-[8px]">1.1K</span></div>
          </div>
        </div>
      </div>
    );
  }

  if (platform === 'pinterest') {
    return (
      <div className="w-full max-w-[280px] bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-md text-xs text-slate-800 animate-in fade-in duration-300">
        <div className="relative bg-slate-50">
          <img src={src} alt="Pinterest Pin mockup" className="w-full object-cover rounded-t-2xl max-h-[380px]" />
          <button className="absolute top-3 right-3 bg-red-600 text-white font-bold text-[10px] px-3 py-1.5 rounded-full shadow-md">Save</button>
        </div>
        <div className="p-3">
          <h4 className="font-bold text-[11px] truncate">{docTitle}</h4>
          <span className="text-[9.5px] text-slate-400 block mt-0.5">{profileName} · Pinterest Idea Pin</span>
        </div>
      </div>
    );
  }

  if (platform === 'whatsapp') {
    return (
      <div className="w-full max-w-[320px] bg-[#0b141a] text-slate-100 border border-slate-800 rounded-xl overflow-hidden shadow-md text-xs animate-in fade-in duration-300">
        <div className="bg-[#202c33] p-2.5 flex items-center gap-2 border-b border-slate-800">
          <div className="h-7 w-7 rounded-full bg-emerald-600 flex items-center justify-center font-bold text-white text-xs">💬</div>
          <span className="font-bold text-[11px]">{profileName}</span>
        </div>
        <div className="p-3">
          <div className="bg-[#005c4b] p-2 rounded-lg max-w-[85%] ml-auto space-y-1.5 shadow-xs">
            <img src={src} alt="WhatsApp image mockup" className="w-full rounded object-cover max-h-[220px]" />
            <div className="flex items-center justify-between text-[8px] text-emerald-200/80">
              <span>High Quality Image</span>
              <span>20:44 ✓✓</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (platform === 'logo') {
    return (
      <div className="w-full max-w-[320px] bg-slate-900 text-white border border-slate-800 rounded-2xl overflow-hidden shadow-xl text-xs p-4 flex flex-col items-center gap-3 animate-in fade-in duration-300">
        <div className="flex items-center gap-2 border-b border-slate-800 pb-2.5 w-full">
          <div className="h-6 w-6 rounded-lg bg-gradient-to-tr from-cyan-500 to-indigo-600 flex items-center justify-center font-black text-white text-[11px] shadow-sm">
            TV
          </div>
          <span className="font-extrabold text-[12px] tracking-tight bg-gradient-to-r from-cyan-400 to-indigo-400 bg-clip-text text-transparent">ToolVines</span>
          <span className="text-[9px] text-slate-400 ml-auto font-mono bg-slate-800 px-2 py-0.5 rounded">{preset}</span>
        </div>
        
        <div className={`p-4 bg-slate-950/80 rounded-xl border border-slate-800/80 flex flex-col items-center justify-center w-full ${preset === 'logo-round' ? 'rounded-full' : ''}`}>
          <img
            src={src}
            alt="Logo Icon mockup"
            className={`object-contain max-h-[160px] ${preset === 'logo-round' ? 'rounded-full border-2 border-cyan-500/40 p-1' : 'rounded-lg'}`}
          />
        </div>

        <div className="w-full flex items-center justify-between text-[10px] text-slate-400 bg-slate-950/40 px-3 py-1.5 rounded-lg">
          <span>Brand Icon Format</span>
          <span className="font-bold text-cyan-400">Ready for App / Web</span>
        </div>
      </div>
    );
  }

  // Default fallback visual representation
  return (
    <div className="w-full max-w-[320px] bg-white border border-slate-200 rounded-xl p-3 shadow-sm flex flex-col items-center animate-in fade-in duration-300">
      <div className="flex items-center justify-between w-full mb-2">
        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{platform.toUpperCase()} Preview</span>
        <span className="text-[9px] font-mono text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded">{preset}</span>
      </div>
      <img src={src} alt="Generic crop preview" className="w-full rounded-lg object-contain bg-slate-50 border border-slate-100 max-h-[280px]" />
    </div>
  );
}
