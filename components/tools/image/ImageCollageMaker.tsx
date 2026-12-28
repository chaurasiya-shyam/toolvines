'use client';

import {
  Download,
  Grid3X3,
  ImageIcon,
  LayoutGrid,
  Plus,
  Trash2,
  Type,
  X,
  Undo2,
  Redo2,
  Sparkles,
  RotateCw,
  Split,
  Combine,
  Sliders,
  FolderHeart,
  AlertCircle
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import JSZip from 'jszip';
import type { Tool } from '@/lib/catalog';
import { ActionBtn } from '@/components/tools/shared/ActionBtn';
import { DropZone } from '@/components/tools/shared/DropZone';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';
import { formatBytes, triggerDownload } from '@/lib/tool-utils';
import type { ToolAssistantSuggestion, ToolResultSummary } from '@/lib/tool-types';
import { errorStatus, successStatus, type UiStatus } from '@/lib/ui-status';
import { sanitizeDownloadFilename } from '@/lib/validation';

// ─── Types ───────────────────────────────────────────────────────────────────

type OutputFormat = 'png' | 'jpg' | 'webp';
type CollageMode = 'grid' | 'masonry' | 'freeform';
type FrameType = 'minimal' | 'polaroid' | 'filmstrip' | 'modern' | 'scrapbook';
type ShadowType = 'none' | 'soft' | 'hard' | 'floating';
type BackgroundType = 'color' | 'gradient' | 'blur' | 'pattern' | 'ai';

type PhotoItem = {
  id: string;
  file: File;
  src: string;
  width: number;
  height: number;
  isFeatured?: boolean;
  createdDate: number;
  // Cell panning/zooming (Structured mode) or position (Freeform mode)
  zoom: number;
  panX: number; // -100 to 100
  panY: number; // -100 to 100
  rotation: number; // 0, 90, 180, 270
  // Freeform mode specific
  x: number; // % of canvas width
  y: number; // % of canvas height
  w: number; // % of canvas width
  h: number; // % of canvas height
  angle: number; // Freeform rotation angle
  zIndex: number;
  // Caption support
  caption?: string;
  dateLabel?: string;
  locationLabel?: string;
};

type CellSpan = {
  colSpan: number;
  rowSpan: number;
};

type TextOverlayItem = {
  id: string;
  text: string;
  x: number; // % from left
  y: number; // % from top
  size: number;
  font: string;
  color: string;
  bgColor: string;
  bgOpacity: number;
  alignment: 'left' | 'center' | 'right';
  rotation: number;
};

type StickerItem = {
  id: string;
  type: 'emoji' | 'shape' | 'badge';
  content: string; // emoji char, shape name, or badge label
  x: number;
  y: number;
  size: number;
  rotation: number;
  color?: string;
};

type PresetLayout = {
  label: string;
  rows: number;
  cols: number;
  cellSpans?: Record<number, CellSpan>;
};

type HistoryState = {
  photos: PhotoItem[];
  mode: CollageMode;
  rows: number;
  cols: number;
  cellSpans: Record<number, CellSpan>;
  colWidths: number[];
  rowHeights: number[];
  gap: number;
  outerPadding: number;
  cornerRadius: number;
  bgColor: string;
  bgType: BackgroundType;
  gradientColor1: string;
  gradientColor2: string;
  gradientType: 'linear' | 'radial';
  gradientAngle: number;
  bgPattern: 'dots' | 'grid' | 'stripes' | 'waves';
  bgAiPrompt: string;
  frameType: FrameType;
  borderWidth: number;
  borderColor: string;
  shadowType: ShadowType;
  aspectRatio: string;
  overlays: TextOverlayItem[];
  stickers: StickerItem[];
  brandColors: string[];
  brandFont: string;
  watermarkLogo: string | null;
  watermarkOpacity: number;
  watermarkScale: number;
  watermarkPos: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';
};

type Props = {
  tool: Tool;
  workflowConfig?: ToolAssistantSuggestion | null;
  onResultChange?: (result: ToolResultSummary | null) => void;
};

// ─── Constants ────────────────────────────────────────────────────────────────

const ACCEPTED_INPUT = 'image/jpeg,image/png,image/webp';
const EXPORT_BASE_RESOLUTION = 1200; // Standard resolution width/height base

const ASPECT_RATIOS = [
  { value: 'free', label: 'Free' },
  { value: '1:1', label: 'Instagram Square (1:1)', ratio: 1.0 },
  { value: '4:5', label: 'Instagram Portrait (4:5)', ratio: 0.8 },
  { value: '9:16', label: 'Instagram Story / Reel (9:16)', ratio: 0.5625 },
  { value: '16:9', label: 'YouTube / Landscape (16:9)', ratio: 1.7777 },
  { value: '2:3', label: 'Pinterest Pin (2:3)', ratio: 0.6667 },
  { value: '4:3', label: 'Facebook Post (4:3)', ratio: 1.3333 },
  { value: '4:1', label: 'LinkedIn Banner (4:1)', ratio: 4.0 },
  { value: '1.91:1', label: 'LinkedIn Post (1.91:1)', ratio: 1.91 },
  { value: 'A4', label: 'Print A4 Portrait (1:1.41)', ratio: 0.707 },
  { value: 'A4-L', label: 'Print A4 Landscape (1.41:1)', ratio: 1.414 },
];

const PRESETS: PresetLayout[] = [
  { label: 'Split Screen (1×2)', rows: 1, cols: 2 },
  { label: 'Triple Column (1×3)', rows: 1, cols: 3 },
  { label: 'Classic Grid (2×2)', rows: 2, cols: 2 },
  { label: 'Staggered (2×3)', rows: 2, cols: 3 },
  { label: 'Studio Grid (3×3)', rows: 3, cols: 3 },
  { label: 'Milestone Strip (1×4)', rows: 1, cols: 4 },
  {
    label: 'Featured Cover (3 slots)',
    rows: 2,
    cols: 2,
    cellSpans: { 0: { colSpan: 2, rowSpan: 1 } }
  },
  {
    label: 'Split Featured (3 slots)',
    rows: 2,
    cols: 2,
    cellSpans: { 0: { colSpan: 1, rowSpan: 2 } }
  }
];

const FILTERS = [
  { value: 'none', label: 'Original', css: 'none', canvas: 'none' },
  { value: 'grayscale', label: 'B&W', css: 'grayscale(100%)', canvas: 'grayscale(1)' },
  { value: 'sepia', label: 'Sepia', css: 'sepia(80%)', canvas: 'sepia(0.8)' },
  { value: 'warm', label: 'Warm', css: 'sepia(30%) saturate(125%) hue-rotate(-5deg)', canvas: 'sepia(0.3) saturate(1.25) hue-rotate(-5deg)' },
  { value: 'cool', label: 'Cool', css: 'saturate(115%) hue-rotate(10deg) brightness(105%)', canvas: 'saturate(1.15) hue-rotate(10deg) brightness(1.05)' },
  { value: 'vintage', label: 'Vintage', css: 'contrast(115%) sepia(20%) brightness(95%) saturate(75%)', canvas: 'contrast(1.15) sepia(0.2) brightness(0.95) saturate(0.75)' },
  { value: 'enhance', label: 'Auto-Enhance', css: 'contrast(110%) saturate(115%) brightness(102%)', canvas: 'contrast(1.1) saturate(1.15) brightness(1.02)' },
];

const FONTS = [
  { value: 'Inter', label: 'Inter' },
  { value: 'Montserrat', label: 'Montserrat' },
  { value: 'Playfair Display', label: 'Playfair Display' },
  { value: 'Pacifico', label: 'Pacifico' },
  { value: 'Lora', label: 'Lora' },
  { value: 'Caveat', label: 'Caveat' },
  { value: 'Anton', label: 'Anton' },
];

const STICKERS_POOL = [
  { category: 'Emojis', items: ['🌟', '❤️', '🎉', '🚀', '🔥', '👀', '✨', '📸', '✈️', '📍', '🏖️', '💪', '👶', '🏠', '🍕', '🍰'] },
  { category: 'Arrows & Shapes', items: ['➡️', '⬆️', '🔄', '⭐', '🔴', '⬛', '📍', '💬'] },
  { category: 'Badges', items: ['SALE', 'HOT', 'NEW', 'MUST SEE', 'BEFORE', 'AFTER', 'JOURNEY', '100%'] },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function generateUniqueId(): string {
  return `${Date.now()}-${Math.random()}`;
}


function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('Could not read image file.'));
    reader.readAsDataURL(file);
  });
}

function getImageDimensions(src: string): Promise<{ w: number; h: number }> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ w: img.width, h: img.height });
    img.onerror = () => resolve({ w: 800, h: 600 });
    img.src = src;
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode image.'));
    img.src = src;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, format: OutputFormat, quality: 'standard' | 'high' | 'ultra'): Promise<Blob> {
  let qValue = 0.85;
  if (quality === 'high') qValue = 0.93;
  if (quality === 'ultra') qValue = 1.0;

  const mime = format === 'png' ? 'image/png' : format === 'webp' ? 'image/webp' : 'image/jpeg';
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) { reject(new Error('Could not generate collage image.')); return; }
        resolve(blob);
      },
      mime,
      format === 'png' ? undefined : qValue
    );
  });
}

type Placement = { r: number; c: number; colSpan: number; rowSpan: number };

function computeGridPlacements(
  rows: number,
  cols: number,
  cellSpans: Record<number, CellSpan>,
  totalSlots: number
): Placement[] {
  const grid: boolean[][] = Array.from({ length: 100 }, () => Array(100).fill(false));
  const placements: Placement[] = [];
  let cursorR = 0;
  let cursorC = 0;

  for (let i = 0; i < totalSlots; i++) {
    const span = cellSpans[i] ?? { colSpan: 1, rowSpan: 1 };
    let colSpan = Math.min(cols, span.colSpan);
    let rowSpan = Math.min(rows, span.rowSpan);

    while (true) {
      if (cursorR >= rows) {
        placements.push({ r: rows - 1, c: cols - 1, colSpan: 1, rowSpan: 1 });
        break;
      }
      if (!grid[cursorR][cursorC]) {
        const startR = cursorR;
        const startC = cursorC;
        if (startC + colSpan > cols) colSpan = cols - startC;
        if (startR + rowSpan > rows) rowSpan = rows - startR;
        for (let dr = 0; dr < rowSpan; dr++)
          for (let dc = 0; dc < colSpan; dc++)
            grid[startR + dr][startC + dc] = true;
        placements.push({ r: startR, c: startC, colSpan, rowSpan });
        cursorC += colSpan;
        if (cursorC >= cols) { cursorC = 0; cursorR++; }
        break;
      } else {
        cursorC++;
        if (cursorC >= cols) { cursorC = 0; cursorR++; }
      }
    }
  }
  return placements;
}

function getFontCss(font: string): string {
  if (font === 'Playfair Display') return '"Playfair Display", serif';
  if (font === 'Pacifico') return '"Pacifico", cursive';
  if (font === 'Montserrat') return '"Montserrat", sans-serif';
  if (font === 'Lora') return '"Lora", serif';
  if (font === 'Caveat') return '"Caveat", cursive';
  if (font === 'Anton') return '"Anton", sans-serif';
  return '"Inter", sans-serif';
}

function hexToRgb(hex: string): string {
  const cleanHex = hex.replace('#', '');
  const r = parseInt(cleanHex.substring(0, 2), 16) || 0;
  const g = parseInt(cleanHex.substring(2, 4), 16) || 0;
  const b = parseInt(cleanHex.substring(4, 6), 16) || 0;
  return `${r}, ${g}, ${b}`;
}

// Check if point inside rotated rectangle
function isPointInRotatedRect(
  px: number, py: number,
  rx: number, ry: number,
  rw: number, rh: number,
  angleDeg: number
) {
  const angleRad = (angleDeg * Math.PI) / 180;
  const dx = px - rx;
  const dy = py - ry;
  const rxLocal = dx * Math.cos(-angleRad) - dy * Math.sin(-angleRad);
  const ryLocal = dx * Math.sin(-angleRad) + dy * Math.cos(-angleRad);
  return rxLocal >= -rw / 2 && rxLocal <= rw / 2 && ryLocal >= -rh / 2 && ryLocal <= rh / 2;
}

export default function ImageCollageMaker({ tool, workflowConfig, onResultChange }: Props) {
  void workflowConfig;
  // ─── Core States ────────────────────────────────────────────────────────────
  const [photos, setPhotos] = useState<PhotoItem[]>([]);
  const [collageMode, setCollageMode] = useState<CollageMode>('grid');

  // Grid / Masonry Settings
  const [rows, setRows] = useState(2);
  const [cols, setCols] = useState(2);
  const [gap, setGap] = useState(10);
  const [outerPadding, setOuterPadding] = useState(10);
  const [cornerRadius, setCornerRadius] = useState(8);
  const [colWidths, setColWidths] = useState<number[]>(() => Array(2).fill(1));
  const [rowHeights, setRowHeights] = useState<number[]>(() => Array(2).fill(1));
  const [cellSpans, setCellSpans] = useState<Record<number, CellSpan>>({});

  // Background Settings
  const [bgType, setBgType] = useState<BackgroundType>('color');
  const [bgColor, setBgColor] = useState('#ffffff');
  const [gradientColor1, setGradientColor1] = useState('#6366f1');
  const [gradientColor2, setGradientColor2] = useState('#a855f7');
  const [gradientType, setGradientType] = useState<'linear' | 'radial'>('linear');
  const [gradientAngle, setGradientAngle] = useState(135);
  const [bgPattern, setBgPattern] = useState<'dots' | 'grid' | 'stripes' | 'waves'>('dots');
  const [bgAiPrompt, setBgAiPrompt] = useState('Sunset glow');

  // Frame, Border, Shadows
  const [frameType, setFrameType] = useState<FrameType>('minimal');
  const [borderWidth, setBorderWidth] = useState(0);
  const [borderColor, setBorderColor] = useState('#e2e8f0');
  const [shadowType, setShadowType] = useState<ShadowType>('none');
  const [aspectRatio, setAspectRatio] = useState('1:1');
  const [photoFilter, setPhotoFilter] = useState('none');

  // Text & Stickers Overlays
  const [overlays, setOverlays] = useState<TextOverlayItem[]>([]);
  const [stickers, setStickers] = useState<StickerItem[]>([]);
  const [selectedOverlayId, setSelectedOverlayId] = useState<string | null>(null);
  const [selectedStickerId, setSelectedStickerId] = useState<string | null>(null);
  const [selectedCellIdx, setSelectedCellIdx] = useState<number | null>(null);

  // Brand Kit
  const [brandColors, setBrandColors] = useState<string[]>(['#6366f1', '#a855f7', '#ec4899']);
  const [brandFont, setBrandFont] = useState('Inter');
  const [watermarkLogo, setWatermarkLogo] = useState<string | null>(null);
  const [watermarkOpacity, setWatermarkOpacity] = useState(0.4);
  const [watermarkScale, setWatermarkScale] = useState(15); // % of canvas width
  const [watermarkPos, setWatermarkPos] = useState<'bottom-right' | 'bottom-left' | 'top-right' | 'top-left'>('bottom-right');

  // Storytelling connectors & maps (Journey & Timeline)
  const [journeyPath, setJourneyPath] = useState<boolean>(false);
  const [timelineMode, setTimelineMode] = useState<boolean>(false);

  // Undo / Redo History
  const [history, setHistory] = useState<HistoryState[]>([]);
  const [historyIdx, setHistoryIdx] = useState(-1);

  // UI States
  const [settingsTab, setSettingsTab] = useState<'layout' | 'style' | 'text' | 'brand' | 'export'>('layout');
  const [activeTab, setActiveTab] = useState<'editor' | 'preview'>('editor');
  const [outputFormat, setOutputFormat] = useState<OutputFormat>('png');
  const [quality, setQuality] = useState<'standard' | 'high' | 'ultra'>('high');
  const [running, setRunning] = useState(false);
  const [status, setStatus] = useState<UiStatus>(null);
  const [canvasWidth, setCanvasWidth] = useState(600);
  const [duplicateWarning, setDuplicateWarning] = useState<string | null>(null);
  const [coverSuggestionId, setCoverSuggestionId] = useState<string | null>(null);

  // Exports Output
  const [outputBlob, setOutputBlob] = useState<Blob | null>(null);
  const [outputSrc, setOutputSrc] = useState('');
  const [outputSize, setOutputSize] = useState<{ w: number; h: number } | null>(null);

  const canvasAreaRef = useRef<HTMLDivElement>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement>(null);

  // ─── Setup Fonts ────────────────────────────────────────────────────────────
  useEffect(() => {
    const link = document.createElement('link');
    link.href = 'https://fonts.googleapis.com/css2?family=Montserrat:wght@400;700&family=Pacifico&family=Playfair+Display:ital,wght@0,700;1,400&family=Inter:wght@400;700&family=Lora:ital,wght@0,400;0,700;1,400&family=Caveat:wght@700&family=Anton&display=swap';
    link.rel = 'stylesheet';
    document.head.appendChild(link);
    return () => {
      if (document.head.contains(link)) document.head.removeChild(link);
    };
  }, []);

  // ─── Undo / Redo Manager ────────────────────────────────────────────────────
  const saveHistory = useCallback((state: HistoryState) => {
    setHistory((prev) => {
      const sliced = prev.slice(0, historyIdx + 1);
      const nextHistory = [...sliced, state];
      setHistoryIdx(nextHistory.length - 1);
      return nextHistory;
    });
  }, [historyIdx]);

  const captureCurrentState = useCallback((): HistoryState => {
    return {
      photos: JSON.parse(JSON.stringify(photos)),
      mode: collageMode,
      rows,
      cols,
      cellSpans,
      colWidths,
      rowHeights,
      gap,
      outerPadding,
      cornerRadius,
      bgColor,
      bgType,
      gradientColor1,
      gradientColor2,
      gradientType,
      gradientAngle,
      bgPattern,
      bgAiPrompt,
      frameType,
      borderWidth,
      borderColor,
      shadowType,
      aspectRatio,
      overlays: JSON.parse(JSON.stringify(overlays)),
      stickers: JSON.parse(JSON.stringify(stickers)),
      brandColors,
      brandFont,
      watermarkLogo,
      watermarkOpacity,
      watermarkScale,
      watermarkPos,
    };
  }, [
    photos, collageMode, rows, cols, cellSpans, colWidths, rowHeights, gap, outerPadding,
    cornerRadius, bgColor, bgType, gradientColor1, gradientColor2, gradientType,
    gradientAngle, bgPattern, bgAiPrompt, frameType, borderWidth, borderColor,
    shadowType, aspectRatio, overlays, stickers, brandColors, brandFont, watermarkLogo,
    watermarkOpacity, watermarkScale, watermarkPos
  ]);

  const triggerStateChange = useCallback(() => {
    saveHistory(captureCurrentState());
    // Clear old generated output
    if (outputBlob) {
      setOutputBlob(null);
      setOutputSize(null);
      if (outputSrc) {
        URL.revokeObjectURL(outputSrc);
        setOutputSrc('');
      }
      setActiveTab('editor');
      onResultChange?.(null);
    }
  }, [captureCurrentState, saveHistory, outputBlob, outputSrc, onResultChange]);

  const handleUndo = () => {
    if (historyIdx > 0) {
      const prevIdx = historyIdx - 1;
      const state = history[prevIdx];
      setHistoryIdx(prevIdx);
      applyHistoryState(state);
    }
  };

  const handleRedo = () => {
    if (historyIdx < history.length - 1) {
      const nextIdx = historyIdx + 1;
      const state = history[nextIdx];
      setHistoryIdx(nextIdx);
      applyHistoryState(state);
    }
  };

  function applyHistoryState(state: HistoryState) {
    setPhotos(state.photos);
    setCollageMode(state.mode);
    setRows(state.rows);
    setCols(state.cols);
    setCellSpans(state.cellSpans);
    setColWidths(state.colWidths);
    setRowHeights(state.rowHeights);
    setGap(state.gap);
    setOuterPadding(state.outerPadding);
    setCornerRadius(state.cornerRadius);
    setBgColor(state.bgColor);
    setBgType(state.bgType);
    setGradientColor1(state.gradientColor1);
    setGradientColor2(state.gradientColor2);
    setGradientType(state.gradientType);
    setGradientAngle(state.gradientAngle);
    setBgPattern(state.bgPattern);
    setBgAiPrompt(state.bgAiPrompt);
    setFrameType(state.frameType);
    setBorderWidth(state.borderWidth);
    setBorderColor(state.borderColor);
    setShadowType(state.shadowType);
    setAspectRatio(state.aspectRatio);
    setOverlays(state.overlays);
    setStickers(state.stickers);
    setBrandColors(state.brandColors);
    setBrandFont(state.brandFont);
    setWatermarkLogo(state.watermarkLogo);
    setWatermarkOpacity(state.watermarkOpacity);
    setWatermarkScale(state.watermarkScale);
    setWatermarkPos(state.watermarkPos);
  }

  // Initial history save
  useEffect(() => {
    if (photos.length > 0 && history.length === 0) {
      const timer = setTimeout(() => {
        setHistory([captureCurrentState()]);
        setHistoryIdx(0);
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [photos, history.length, captureCurrentState]);


  // ─── Hotkeys ────────────────────────────────────────────────────────────────
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        handleUndo();
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      }
      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedOverlayId) {
          setOverlays((o) => o.filter((x) => x.id !== selectedOverlayId));
          setSelectedOverlayId(null);
          triggerStateChange();
        }
        if (selectedStickerId) {
          setStickers((s) => s.filter((x) => x.id !== selectedStickerId));
          setSelectedStickerId(null);
          triggerStateChange();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [historyIdx, history, selectedOverlayId, selectedStickerId, triggerStateChange]);

  // ─── Size Observer ──────────────────────────────────────────────────────────
  useEffect(() => {
    if (!canvasAreaRef.current) return;
    const ro = new ResizeObserver((entries) => {
      setCanvasWidth(Math.max(320, entries[0]?.contentRect.width ?? 600));
    });
    ro.observe(canvasAreaRef.current);
    return () => ro.disconnect();
  }, []);

  // ─── Calculations ───────────────────────────────────────────────────────────
  const totalSlots = rows * cols;
  const placements = useMemo(() => {
    return computeGridPlacements(rows, cols, cellSpans, totalSlots);
  }, [rows, cols, cellSpans, totalSlots]);

  const aspectRatioVal = useMemo(() => {
    const matched = ASPECT_RATIOS.find((r) => r.value === aspectRatio);
    return matched && matched.ratio ? matched.ratio : 1.0;
  }, [aspectRatio]);

  const gridDimensions = useMemo(() => {
    if (aspectRatio === 'free') return null;
    const pad = 48 + 2 * outerPadding;
    const maxW = Math.min(600, canvasWidth - pad);
    const maxH = 500;
    let w = maxW;
    let h = w / aspectRatioVal;
    if (h > maxH) {
      h = maxH;
      w = h * aspectRatioVal;
    }
    return { w, h };
  }, [aspectRatio, aspectRatioVal, canvasWidth, outerPadding]);

  const cellPx = useMemo(() => {
    const pad = 48 + 2 * outerPadding;
    const available = Math.max(200, canvasWidth - pad);
    return Math.max(60, Math.floor((available - gap * (cols - 1)) / cols));
  }, [canvasWidth, cols, gap, outerPadding]);

  const previewScaleFactor = useMemo(() => {
    const previewWidth = gridDimensions
      ? gridDimensions.w
      : cols * cellPx + (cols - 1) * gap + 2 * outerPadding;
    return previewWidth / EXPORT_BASE_RESOLUTION;
  }, [gridDimensions, cols, cellPx, gap, outerPadding]);

  const totalInputBytes = useMemo(() => {
    return photos.reduce((s, p) => s + (p?.file?.size ?? 0), 0);
  }, [photos]);

  // ─── File Loading & Duplicate Checker ───────────────────────────────────────
  async function onFiles(files: File[]) {
    try {
      const newFiles = Array.from(files).filter((f) => f.type.startsWith('image/'));
      if (!newFiles.length) return;

      // Duplicate Detection Heuristics
      let warningMsg: string | null = null;
      for (const nf of newFiles) {
        const isDup = photos.some((p) => p.file.name === nf.name || p.file.size === nf.size);
        if (isDup) {
          warningMsg = `Similar files detected! "${nf.name}" might be a duplicate.`;
          break;
        }
      }
      setDuplicateWarning(warningMsg);

      const prepared = await Promise.all(
        newFiles.map(async (file, index) => {
          const src = await fileToDataUrl(file);
          const dims = await getImageDimensions(src);
          return {
            id: `${Date.now()}-${index}-${file.name}`,
            file,
            src,
            width: dims.w,
            height: dims.h,
            isFeatured: false,
            createdDate: file.lastModified || Date.now(),
            zoom: 1.0,
            panX: 0,
            panY: 0,
            rotation: 0,
            // default freeform values
            x: 20 + (index * 5) % 50,
            y: 20 + (index * 5) % 50,
            w: 30,
            h: 30 * (dims.h / dims.w),
            angle: 0,
            zIndex: photos.length + index + 1,
          };
        })
      );

      const combined = [...photos, ...prepared];
      setPhotos(combined);

      // AI recommendation for Cover Image (largest resolution and aspect ratios)
      let bestCover = combined[0];
      for (const img of combined) {
        if (img.width * img.height > bestCover.width * bestCover.height) {
          bestCover = img;
        }
      }
      setCoverSuggestionId(bestCover?.id ?? null);

      triggerStateChange();
    } catch (err) {
      setStatus(errorStatus(err instanceof Error ? err.message : 'Could not load images.'));
    }
  }

  // ─── AI Smart Layout Engine ─────────────────────────────────────────────────
  const applySmartLayout = () => {
    if (photos.length === 0) return;
    const items = [...photos];

    // Determine layout style by counting aspect orientations
    let portraits = 0;
    let landscapes = 0;
    items.forEach((p) => {
      if (p.height > p.width) portraits++;
      else landscapes++;
    });

    // Set layout dimension based on total photos
    const count = items.length;
    let calculatedRows = 2;
    let calculatedCols = 2;

    if (count <= 2) {
      calculatedRows = 1;
      calculatedCols = count;
    } else if (count <= 4) {
      calculatedRows = 2;
      calculatedCols = 2;
    } else if (count <= 6) {
      calculatedRows = 2;
      calculatedCols = 3;
    } else {
      calculatedRows = 3;
      calculatedCols = Math.ceil(count / 3);
    }

    setRows(calculatedRows);
    setCols(calculatedCols);
    setColWidths(Array(calculatedCols).fill(1));
    setRowHeights(Array(calculatedRows).fill(1));

    // Sort items so featured/large resolutions get primary cells
    const sorted = [...items].sort((a, b) => (b.width * b.height) - (a.width * a.height));

    // Highlight the best image as featured
    const processed = sorted.map((p, idx) => {
      return {
        ...p,
        isFeatured: idx === 0,
        zoom: 1.0,
        panX: 0,
        panY: 0,
      };
    });

    setPhotos(processed);
    setCellSpans({});
    setStatus(successStatus('AI Layout Applied! Large images featured, orientations balanced.'));
    triggerStateChange();
  };

  const alternativeLayouts = useMemo(() => {
    if (photos.length === 0) return [];
    return [
      { label: 'Featured Column', rows: 2, cols: 2, cellSpans: { 0: { colSpan: 1, rowSpan: 2 } } },
      { label: 'Featured Top Row', rows: 2, cols: 2, cellSpans: { 0: { colSpan: 2, rowSpan: 1 } } },
      { label: 'Staggered Grid', rows: 2, cols: 3, cellSpans: { 0: { colSpan: 2, rowSpan: 1 } } },
      { label: 'Pinterest Columns', mode: 'masonry', cols: 3 },
      { label: 'Freeform Studio', mode: 'freeform' },
      { label: 'Vertical Split', rows: 1, cols: 2 },
      { label: 'Double Row Stack', rows: 2, cols: 1 },
      { label: 'Triple Panel Row', rows: 1, cols: 3 },
      { label: 'Quad Banner', rows: 1, cols: 4 },
      { label: 'Timeline Row', rows: 1, cols: photos.length, timeline: true },
    ];
  }, [photos.length]);

  const selectAlternativeLayout = (lay: any) => {
    if (lay.mode) {
      setCollageMode(lay.mode);
    } else {
      setCollageMode('grid');
      setRows(lay.rows);
      setCols(lay.cols);
      setCellSpans(lay.cellSpans || {});
      setColWidths(Array(lay.cols).fill(1));
      setRowHeights(Array(lay.rows).fill(1));
    }
    if (lay.timeline) {
      setTimelineMode(true);
    } else {
      setTimelineMode(false);
    }
    triggerStateChange();
  };

  // ─── Cell Modifications ─────────────────────────────────────────────────────
  const splitCell = (idx: number, dir: 'h' | 'v') => {
    setCellSpans((prev) => {
      const current = prev[idx] ?? { colSpan: 1, rowSpan: 1 };
      const next = { ...prev };
      if (dir === 'h') {
        next[idx] = { colSpan: current.colSpan, rowSpan: Math.max(1, current.rowSpan - 1) };
      } else {
        next[idx] = { colSpan: Math.max(1, current.colSpan - 1), rowSpan: current.rowSpan };
      }
      return next;
    });
    triggerStateChange();
  };

  const mergeCell = (idx: number) => {
    setCellSpans((prev) => {
      const current = prev[idx] ?? { colSpan: 1, rowSpan: 1 };
      return {
        ...prev,
        [idx]: { colSpan: current.colSpan + 1, rowSpan: current.rowSpan },
      };
    });
    triggerStateChange();
  };

  // ─── Background Generators ──────────────────────────────────────────────────
  const generateAiBackground = () => {
    const prompt = bgAiPrompt.toLowerCase();
    let col1 = '#ec4899';
    let col2 = '#f59e0b';
    if (prompt.includes('sunset') || prompt.includes('warm')) {
      col1 = '#ff7e5f';
      col2 = '#feb47b';
    } else if (prompt.includes('ocean') || prompt.includes('water') || prompt.includes('blue')) {
      col1 = '#00c6ff';
      col2 = '#0072ff';
    } else if (prompt.includes('forest') || prompt.includes('nature') || prompt.includes('green')) {
      col1 = '#11998e';
      col2 = '#38ef7d';
    } else if (prompt.includes('neon') || prompt.includes('cyber')) {
      col1 = '#f72585';
      col2 = '#7209b7';
    } else if (prompt.includes('pastel') || prompt.includes('cute')) {
      col1 = '#ffb7b2';
      col2 = '#ffdac1';
    }
    setBgType('gradient');
    setGradientColor1(col1);
    setGradientColor2(col2);
    setGradientType('radial');
    setStatus(successStatus(`AI Background for "${bgAiPrompt}" generated!`));
    triggerStateChange();
  };

  // ─── Drawing Engine ─────────────────────────────────────────────────────────

  const drawCollageToCanvas = useCallback(async (
    canvas: HTMLCanvasElement,
    scale: number,
    isExport: boolean
  ) => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;

    // 1. Draw Background
    ctx.clearRect(0, 0, W, H);
    if (bgType === 'color') {
      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, W, H);
    } else if (bgType === 'gradient') {
      let grad: CanvasGradient;
      if (gradientType === 'linear') {
        const rad = (gradientAngle * Math.PI) / 180;
        const x1 = W / 2 - (Math.cos(rad) * W) / 2;
        const y1 = H / 2 - (Math.sin(rad) * H) / 2;
        const x2 = W / 2 + (Math.cos(rad) * W) / 2;
        const y2 = H / 2 + (Math.sin(rad) * H) / 2;
        grad = ctx.createLinearGradient(x1, y1, x2, y2);
      } else {
        grad = ctx.createRadialGradient(W / 2, H / 2, 10 * scale, W / 2, H / 2, W / 2);
      }
      grad.addColorStop(0, gradientColor1);
      grad.addColorStop(1, gradientColor2);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
    } else if (bgType === 'blur' && photos.length > 0) {
      try {
        const mainImg = await loadImage(photos[0].src);
        ctx.save();
        ctx.filter = 'blur(40px) brightness(0.85)';
        ctx.drawImage(mainImg, -50, -50, W + 100, H + 100);
        ctx.restore();
      } catch {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, W, H);
      }
    }

    if (bgType === 'pattern') {
      ctx.save();
      ctx.strokeStyle = 'rgba(0,0,0,0.06)';
      ctx.fillStyle = 'rgba(0,0,0,0.04)';
      if (bgPattern === 'dots') {
        for (let x = 20; x < W; x += 30 * scale) {
          for (let y = 20; y < H; y += 30 * scale) {
            ctx.beginPath();
            ctx.arc(x, y, 2.5 * scale, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      } else if (bgPattern === 'grid') {
        ctx.lineWidth = 1 * scale;
        for (let x = 0; x < W; x += 40 * scale) {
          ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
        }
        for (let y = 0; y < H; y += 40 * scale) {
          ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
        }
      } else if (bgPattern === 'stripes') {
        ctx.lineWidth = 3 * scale;
        for (let x = -H; x < W; x += 30 * scale) {
          ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + H, H); ctx.stroke();
        }
      } else if (bgPattern === 'waves') {
        ctx.lineWidth = 2 * scale;
        for (let y = 0; y < H; y += 40 * scale) {
          ctx.beginPath();
          for (let x = 0; x <= W; x += 10) {
            ctx.lineTo(x, y + Math.sin(x / 20) * 10 * scale);
          }
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // 2. Draw Storytelling Line Connectors
    if (journeyPath && photos.length > 1) {
      ctx.save();
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.7)';
      ctx.lineWidth = 4 * scale;
      ctx.setLineDash([8 * scale, 6 * scale]);
      ctx.beginPath();
      const slots = collageMode === 'freeform' ? photos.length : Math.min(photos.length, totalSlots);
      let lastX = 0, lastY = 0;
      for (let i = 0; i < slots; i++) {
        let x = W / 2, y = H / 2;
        if (collageMode === 'freeform') {
          x = (photos[i].x / 100) * W;
          y = (photos[i].y / 100) * H;
        } else {
          const placement = placements[i];
          if (placement) {
            const cellW = (W - 2 * outerPadding * scale - (cols - 1) * gap * scale) / cols;
            const cellH = (H - 2 * outerPadding * scale - (rows - 1) * gap * scale) / rows;
            x = outerPadding * scale + placement.c * (cellW + gap * scale) + cellW / 2;
            y = outerPadding * scale + placement.r * (cellH + gap * scale) + cellH / 2;
          }
        }
        if (i === 0) ctx.moveTo(x, y);
        else ctx.bezierCurveTo(lastX + (x - lastX) / 2, lastY, lastX + (x - lastX) / 2, y, x, y);
        lastX = x;
        lastY = y;
      }
      ctx.stroke();
      ctx.restore();
    }

    // 3. Draw Photos
    const activePhotos = collageMode === 'freeform'
      ? [...photos].sort((a, b) => a.zIndex - b.zIndex)
      : photos.slice(0, totalSlots);

    for (let idx = 0; idx < activePhotos.length; idx++) {
      const photo = activePhotos[idx];
      if (!photo) continue;

      let cellX = 0, cellY = 0, cellW = 0, cellH = 0;

      if (collageMode === 'freeform') {
        cellX = (photo.x / 100) * W;
        cellY = (photo.y / 100) * H;
        cellW = (photo.w / 100) * W;
        cellH = (photo.h / 100) * H;
      } else if (collageMode === 'masonry') {
        const colW = (W - 2 * outerPadding * scale - (cols - 1) * gap * scale) / cols;
        const colIdx = idx % cols;
        const rowIdx = Math.floor(idx / cols);
        cellX = outerPadding * scale + colIdx * (colW + gap * scale);
        cellW = colW;
        cellH = cellW * (photo.height / photo.width);
        let sumHeight = outerPadding * scale;
        for (let r = 0; r < rowIdx; r++) {
          const priorPhoto = photos[r * cols + colIdx];
          if (priorPhoto) sumHeight += colW * (priorPhoto.height / priorPhoto.width) + gap * scale;
        }
        cellY = sumHeight;
      } else {
        const placement = placements[idx];
        if (!placement) continue;
        const totalColWeight = colWidths.reduce((a, b) => a + b, 0);
        const totalRowWeight = rowHeights.reduce((a, b) => a + b, 0);
        const colsNetScale = W - 2 * outerPadding * scale - (cols - 1) * gap * scale;
        const rowsNetScale = H - 2 * outerPadding * scale - (rows - 1) * gap * scale;

        const colWidthScales = colWidths.map((w) => (w / totalColWeight) * colsNetScale);
        const rowHeightScales = rowHeights.map((h) => (h / totalRowWeight) * rowsNetScale);

        cellX = outerPadding * scale;
        for (let c = 0; c < placement.c; c++) cellX += colWidthScales[c] + gap * scale;
        cellY = outerPadding * scale;
        for (let r = 0; r < placement.r; r++) cellY += rowHeightScales[r] + gap * scale;

        cellW = 0;
        for (let i = 0; i < placement.colSpan; i++) cellW += colWidthScales[placement.c + i] ?? 0;
        cellW += (placement.colSpan - 1) * gap * scale;

        cellH = 0;
        for (let i = 0; i < placement.rowSpan; i++) cellH += rowHeightScales[placement.r + i] ?? 0;
        cellH += (placement.rowSpan - 1) * gap * scale;
      }

      try {
        const img = await loadImage(photo.src);
        ctx.save();

        if (collageMode === 'freeform') {
          ctx.translate(cellX + cellW / 2, cellY + cellH / 2);
          ctx.rotate((photo.angle * Math.PI) / 180);
          ctx.translate(-(cellX + cellW / 2), -(cellY + cellH / 2));
        }

        let framePadding = 0;
        let bottomPadding = 0;

        if (frameType === 'polaroid') {
          framePadding = 12 * scale;
          bottomPadding = 48 * scale;
          ctx.fillStyle = '#ffffff';
          ctx.strokeStyle = '#e2e8f0';
          ctx.lineWidth = 1 * scale;
          ctx.beginPath();
          ctx.roundRect(cellX - framePadding, cellY - framePadding, cellW + framePadding * 2, cellH + framePadding + bottomPadding, 4 * scale);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#1e293b';
          ctx.font = `italic ${14 * scale}px Caveat`;
          ctx.textAlign = 'center';
          ctx.fillText(photo.caption || `Photo ${idx + 1}`, cellX + cellW / 2, cellY + cellH + bottomPadding / 2 + 5 * scale);
        } else if (frameType === 'filmstrip') {
          framePadding = 16 * scale;
          ctx.fillStyle = '#111111';
          ctx.beginPath();
          ctx.rect(cellX - framePadding, cellY - framePadding, cellW + framePadding * 2, cellH + framePadding * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          for (let sx = cellX - framePadding + 6; sx < cellX + cellW + framePadding; sx += 20 * scale) {
            ctx.fillRect(sx, cellY - framePadding + 4, 8 * scale, 8 * scale);
            ctx.fillRect(sx, cellY + cellH + framePadding - 12, 8 * scale, 8 * scale);
          }
        } else if (frameType === 'modern') {
          ctx.shadowColor = 'rgba(0,0,0,0.15)';
          ctx.shadowBlur = 10 * scale;
          ctx.shadowOffsetX = 2 * scale;
          ctx.shadowOffsetY = 4 * scale;
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 6 * scale;
          ctx.strokeRect(cellX, cellY, cellW, cellH);
        } else if (frameType === 'scrapbook') {
          ctx.save();
          ctx.translate(cellX, cellY);
          ctx.rotate(-0.1);
          ctx.fillStyle = 'rgba(253, 224, 71, 0.45)';
          ctx.fillRect(-15 * scale, -10 * scale, 45 * scale, 15 * scale);
          ctx.restore();
        }

        if (borderWidth > 0) {
          ctx.strokeStyle = borderColor;
          ctx.lineWidth = borderWidth * scale;
          ctx.strokeRect(cellX, cellY, cellW, cellH);
        }

        ctx.beginPath();
        if (cornerRadius > 0) {
          ctx.roundRect(cellX, cellY, cellW, cellH, cornerRadius * scale);
        } else {
          ctx.rect(cellX, cellY, cellW, cellH);
        }
        ctx.clip();

        const activeFilter = FILTERS.find((f) => f.value === photoFilter) || FILTERS[0];
        ctx.filter = activeFilter.canvas;

        const imageRatio = img.width / img.height;
        const cellRatio = cellW / cellH;
        let dWidth = cellW;
        let dHeight = cellH;

        if (imageRatio > cellRatio) {
          dWidth = cellH * imageRatio;
        } else {
          dHeight = cellW / imageRatio;
        }

        dWidth *= photo.zoom;
        dHeight *= photo.zoom;

        const panXOffset = (photo.panX / 100) * (cellW - dWidth);
        const panYOffset = (photo.panY / 100) * (cellH - dHeight);

        const drawX = cellX + (cellW - dWidth) / 2 + panXOffset;
        const drawY = cellY + (cellH - dHeight) / 2 + panYOffset;

        ctx.translate(drawX + dWidth / 2, drawY + dHeight / 2);
        ctx.rotate((photo.rotation * Math.PI) / 180);
        ctx.drawImage(img, -dWidth / 2, -dHeight / 2, dWidth, dHeight);

        ctx.restore();
      } catch (err) {
        console.error('Image loading error: ', err);
      }

      if (timelineMode) {
        ctx.save();
        ctx.fillStyle = 'rgba(99, 102, 241, 0.9)';
        ctx.beginPath();
        ctx.arc(cellX + 15 * scale, cellY + 15 * scale, 12 * scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.font = `bold ${10 * scale}px Inter`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(idx + 1), cellX + 15 * scale, cellY + 15 * scale);
        ctx.restore();
      }

      if (photo.caption || photo.locationLabel) {
        ctx.save();
        ctx.fillStyle = 'rgba(0,0,0,0.6)';
        ctx.fillRect(cellX, cellY + cellH - 30 * scale, cellW, 30 * scale);
        ctx.fillStyle = '#ffffff';
        ctx.font = `${10 * scale}px Inter`;
        ctx.textAlign = 'center';
        ctx.fillText(photo.caption || photo.locationLabel || '', cellX + cellW / 2, cellY + cellH - 12 * scale);
        ctx.restore();
      }
    }

    // 5. Draw Text Overlays
    for (const overlay of overlays) {
      if (!overlay.text.trim()) continue;
      ctx.save();
      const oFontSize = overlay.size * scale;
      ctx.font = `bold ${oFontSize}px ${getFontCss(overlay.font)}`;
      ctx.textAlign = overlay.alignment;
      ctx.textBaseline = 'middle';

      const oX = (overlay.x / 100) * W;
      const oY = (overlay.y / 100) * H;

      ctx.translate(oX, oY);
      ctx.rotate((overlay.rotation * Math.PI) / 180);

      const oMetrics = ctx.measureText(overlay.text);
      const oTW = oMetrics.width;

      if (overlay.bgOpacity > 0) {
        ctx.fillStyle = overlay.bgColor;
        ctx.globalAlpha = overlay.bgOpacity;
        ctx.beginPath();
        const boxPaddingW = 14 * scale;
        const boxPaddingH = 8 * scale;
        ctx.roundRect(-oTW / 2 - boxPaddingW, -oFontSize / 2 - boxPaddingH, oTW + boxPaddingW * 2, oFontSize + boxPaddingH * 2, 6 * scale);
        ctx.fill();
        ctx.globalAlpha = 1.0;
      }

      ctx.shadowColor = 'rgba(0,0,0,0.3)';
      ctx.shadowBlur = 4 * scale;
      ctx.shadowOffsetX = 1 * scale;
      ctx.shadowOffsetY = 2 * scale;

      ctx.fillStyle = overlay.color;
      ctx.fillText(overlay.text, 0, 0);
      ctx.restore();
    }

    // 6. Draw Stickers
    for (const sticker of stickers) {
      ctx.save();
      const sX = (sticker.x / 100) * W;
      const sY = (sticker.y / 100) * H;
      const sSize = sticker.size * scale;

      ctx.translate(sX, sY);
      ctx.rotate((sticker.rotation * Math.PI) / 180);

      if (sticker.type === 'emoji') {
        ctx.font = `${sSize}px Inter`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(sticker.content, 0, 0);
      } else if (sticker.type === 'shape') {
        ctx.fillStyle = sticker.color || '#6366f1';
        ctx.beginPath();
        if (sticker.content === '⭐') {
          const points = 5;
          const outerRadius = sSize / 2;
          const innerRadius = sSize / 4;
          let cx = 0, cy = 0;
          let rot = (Math.PI / 2) * 3;
          let x = cx, y = cy;
          const step = Math.PI / points;

          ctx.moveTo(cx, cy - outerRadius);
          for (let i = 0; i < points; i++) {
            x = cx + Math.cos(rot) * outerRadius;
            y = cy + Math.sin(rot) * outerRadius;
            ctx.lineTo(x, y);
            rot += step;

            x = cx + Math.cos(rot) * innerRadius;
            y = cy + Math.sin(rot) * innerRadius;
            ctx.lineTo(x, y);
            rot += step;
          }
          ctx.lineTo(cx, cy - outerRadius);
          ctx.closePath();
          ctx.fill();
        } else if (sticker.content === '🔴') {
          ctx.arc(0, 0, sSize / 2, 0, Math.PI * 2);
          ctx.fill();
        } else if (sticker.content === '⬛') {
          ctx.fillRect(-sSize / 2, -sSize / 2, sSize, sSize);
        } else if (sticker.content === '➡️') {
          ctx.strokeStyle = sticker.color || '#6366f1';
          ctx.lineWidth = 6 * scale;
          ctx.lineCap = 'round';
          ctx.moveTo(-sSize / 2, 0);
          ctx.lineTo(sSize / 2, 0);
          ctx.lineTo(sSize / 4, -sSize / 4);
          ctx.moveTo(sSize / 2, 0);
          ctx.lineTo(sSize / 4, sSize / 4);
          ctx.stroke();
        }
      } else if (sticker.type === 'badge') {
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(-sSize / 2, -sSize / 4, sSize, sSize / 2);
        ctx.fillStyle = '#ffffff';
        ctx.font = `bold ${10 * scale}px Inter`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(sticker.content, 0, 0);
      }

      ctx.restore();
    }

    // 7. Watermark
    if (watermarkLogo) {
      try {
        const logoImg = await loadImage(watermarkLogo);
        const wScale = (watermarkScale / 100) * W;
        const hScale = wScale * (logoImg.height / logoImg.width);

        let wX = W - wScale - 20 * scale;
        let wY = H - hScale - 20 * scale;

        if (watermarkPos === 'bottom-left') {
          wX = 20 * scale;
        } else if (watermarkPos === 'top-right') {
          wX = W - wScale - 20 * scale;
          wY = 20 * scale;
        } else if (watermarkPos === 'top-left') {
          wX = 20 * scale;
          wY = 20 * scale;
        }

        ctx.save();
        ctx.globalAlpha = watermarkOpacity;
        ctx.drawImage(logoImg, wX, wY, wScale, hScale);
        ctx.restore();
      } catch (err) {
        console.error('Error drawing watermark logo: ', err);
      }
    }
  }, [
    photos, bgType, bgColor, gradientColor1, gradientColor2, gradientType,
    gradientAngle, bgPattern, frameType, borderWidth, borderColor, cornerRadius,
    photoFilter, outerPadding, gap, cols, rows, cellSpans, colWidths, rowHeights,
    placements, totalSlots, overlays, stickers, watermarkLogo, watermarkScale,
    watermarkOpacity, watermarkPos, journeyPath, timelineMode, collageMode
  ]);

  // Update canvas live preview on state change
  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const updatePreview = async () => {
      const previewW = gridDimensions
        ? gridDimensions.w
        : cols * cellPx + (cols - 1) * gap + 2 * outerPadding;
      const previewH = gridDimensions
        ? gridDimensions.h
        : rows * cellPx + (rows - 1) * gap + 2 * outerPadding;

      canvas.width = previewW;
      canvas.height = previewH;
      await drawCollageToCanvas(canvas, previewScaleFactor, false);
    };
    updatePreview();
  }, [drawCollageToCanvas, gridDimensions, cols, cellPx, gap, outerPadding, rows, previewScaleFactor]);

  // ─── Direct Interactive Canvas Clicks (Freeform layers) ─────────────────────
  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;

    const W = canvas.width;
    const H = canvas.height;

    const clickedOverlay = [...overlays].reverse().find((o) => {
      const oX = (o.x / 100) * W;
      const oY = (o.y / 100) * H;
      const oSize = o.size * previewScaleFactor;
      return Math.abs(px - oX) < o.text.length * 6 && Math.abs(py - oY) < oSize;
    });

    if (clickedOverlay) {
      setSelectedOverlayId(clickedOverlay.id);
      setSelectedStickerId(null);
      setSelectedCellIdx(null);
      setSettingsTab('text');
      return;
    }

    const clickedSticker = [...stickers].reverse().find((s) => {
      const sX = (s.x / 100) * W;
      const sY = (s.y / 100) * H;
      const sSize = s.size * previewScaleFactor;
      return Math.abs(px - sX) < sSize / 2 && Math.abs(py - sY) < sSize / 2;
    });

    if (clickedSticker) {
      setSelectedStickerId(clickedSticker.id);
      setSelectedOverlayId(null);
      setSelectedCellIdx(null);
      setSettingsTab('text');
      return;
    }

    if (collageMode === 'freeform') {
      const clickedPhoto = [...photos]
        .sort((a, b) => b.zIndex - a.zIndex)
        .find((p) => {
          const rx = (p.x / 100) * W;
          const ry = (p.y / 100) * H;
          const rw = (p.w / 100) * W;
          const rh = (p.h / 100) * H;
          return isPointInRotatedRect(px, py, rx + rw / 2, ry + rh / 2, rw, rh, p.angle);
        });

      if (clickedPhoto) {
        const pIdx = photos.findIndex((x) => x.id === clickedPhoto.id);
        setSelectedCellIdx(pIdx);
        setSelectedOverlayId(null);
        setSelectedStickerId(null);
        setSettingsTab('layout');
        return;
      }
    } else {
      for (let idx = 0; idx < totalSlots; idx++) {
        const placement = placements[idx];
        if (!placement) continue;
        const cellW = (W - 2 * outerPadding * previewScaleFactor - (cols - 1) * gap * previewScaleFactor) / cols;
        const cellH = (H - 2 * outerPadding * previewScaleFactor - (rows - 1) * gap * previewScaleFactor) / rows;
        const cX = outerPadding * previewScaleFactor + placement.c * (cellW + gap * previewScaleFactor);
        const cY = outerPadding * previewScaleFactor + placement.r * (cellH + gap * previewScaleFactor);

        if (px >= cX && px <= cX + cellW && py >= cY && py <= cY + cellH) {
          setSelectedCellIdx(idx);
          setSelectedOverlayId(null);
          setSelectedStickerId(null);
          setSettingsTab('layout');
          return;
        }
      }
    }

    setSelectedOverlayId(null);
    setSelectedStickerId(null);
    setSelectedCellIdx(null);
  };

  const handleCanvasMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const startX = e.clientX - rect.left;
    const startY = e.clientY - rect.top;

    const W = canvas.width;
    const H = canvas.height;

    let activeObj: { type: 'overlay' | 'sticker' | 'freeform'; id: string } | null = null;
    let initialX = 0, initialY = 0;

    if (selectedOverlayId) {
      const ov = overlays.find((o) => o.id === selectedOverlayId);
      if (ov) {
        activeObj = { type: 'overlay', id: selectedOverlayId };
        initialX = ov.x; initialY = ov.y;
      }
    } else if (selectedStickerId) {
      const st = stickers.find((s) => s.id === selectedStickerId);
      if (st) {
        activeObj = { type: 'sticker', id: selectedStickerId };
        initialX = st.x; initialY = st.y;
      }
    } else if (collageMode === 'freeform' && selectedCellIdx !== null) {
      const ph = photos[selectedCellIdx];
      if (ph) {
        activeObj = { type: 'freeform', id: ph.id };
        initialX = ph.x; initialY = ph.y;
      }
    }

    if (!activeObj) return;

    const handleMouseMove = (moveEvent: MouseEvent) => {
      const dx = moveEvent.clientX - rect.left - startX;
      const dy = moveEvent.clientY - rect.top - startY;

      const pctX = (dx / W) * 100;
      const pctY = (dy / H) * 100;

      if (activeObj?.type === 'overlay') {
        setOverlays((prev) =>
          prev.map((o) => (o.id === activeObj?.id ? { ...o, x: Math.max(0, Math.min(100, initialX + pctX)), y: Math.max(0, Math.min(100, initialY + pctY)) } : o))
        );
      } else if (activeObj?.type === 'sticker') {
        setStickers((prev) =>
          prev.map((s) => (s.id === activeObj?.id ? { ...s, x: Math.max(0, Math.min(100, initialX + pctX)), y: Math.max(0, Math.min(100, initialY + pctY)) } : s))
        );
      } else if (activeObj?.type === 'freeform') {
        setPhotos((prev) =>
          prev.map((p) => (p.id === activeObj?.id ? { ...p, x: Math.max(0, Math.min(100, initialX + pctX)), y: Math.max(0, Math.min(100, initialY + pctY)) } : p))
        );
      }
    };

    const handleMouseUp = () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      triggerStateChange();
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  };

  // ─── Add items ──────────────────────────────────────────────────────────────
  const addTextOverlay = useCallback(() => {
    const id = generateUniqueId();
    const newOverlay: TextOverlayItem = {
      id,
      text: 'Double click to edit',
      x: 50,
      y: 50,
      size: 28,
      font: brandFont,
      color: '#ffffff',
      bgColor: '#000000',
      bgOpacity: 0.3,
      alignment: 'center',
      rotation: 0,
    };
    setOverlays((o) => [...o, newOverlay]);
    setSelectedOverlayId(id);
    setSelectedStickerId(null);
    setSettingsTab('text');
    triggerStateChange();
  }, [brandFont, triggerStateChange]);

  const addSticker = useCallback((item: string, type: 'emoji' | 'shape' | 'badge') => {
    const id = generateUniqueId();
    const newSticker: StickerItem = {
      id,
      type,
      content: item,
      x: 50,
      y: 50,
      size: type === 'emoji' ? 40 : 80,
      rotation: 0,
      color: brandColors[0],
    };
    setStickers((s) => [...s, newSticker]);
    setSelectedStickerId(id);
    setSelectedOverlayId(null);
    setSettingsTab('text');
    triggerStateChange();
  }, [brandColors, triggerStateChange]);


  // ─── Export System (Single & Batch) ─────────────────────────────────────────

  async function generateOutputCollage() {
    if (photos.length === 0) {
      setStatus(errorStatus('Add at least one image to generate.'));
      return;
    }
    setRunning(true);
    setStatus(null);

    try {
      const scale = quality === 'standard' ? 1.0 : quality === 'high' ? 2.0 : 3.0;
      const exportW = EXPORT_BASE_RESOLUTION * scale;
      const exportH = gridDimensions
        ? (exportW / gridDimensions.w) * gridDimensions.h
        : exportW;

      const canvas = document.createElement('canvas');
      canvas.width = exportW;
      canvas.height = exportH;

      await drawCollageToCanvas(canvas, scale, true);

      const blob = await canvasToBlob(canvas, outputFormat, quality);
      const src = URL.createObjectURL(blob);

      setOutputBlob(blob);
      setOutputSrc(src);
      setOutputSize({ w: exportW, h: exportH });
      setActiveTab('preview');
      setStatus(successStatus('Collage generated successfully!'));

      onResultChange?.({
        title: `${tool.name} output`,
        inputSizeBytes: totalInputBytes,
        outputSizeBytes: blob.size,
        outputFormat,
        modeLabel: `${collageMode} mode`,
        targetLabel: `${photos.length} photos`,
        statusLabel: 'ready',
        outputCount: 1,
      });
    } catch (err) {
      setStatus(errorStatus(err instanceof Error ? err.message : 'Could not generate output.'));
    } finally {
      setRunning(false);
    }
  }

  const triggerBatchExport = async () => {
    if (photos.length === 0) return;
    setRunning(true);
    setStatus(null);
    const zip = new JSZip();

    try {
      const targets = [
        { name: 'instagram-square.png', ratio: 1.0, w: 1080, h: 1080 },
        { name: 'instagram-story.png', ratio: 0.5625, w: 1080, h: 1920 },
        { name: 'facebook-cover.png', ratio: 1.777, w: 1200, h: 675 },
      ];

      for (const t of targets) {
        const canvas = document.createElement('canvas');
        canvas.width = t.w;
        canvas.height = t.h;

        const prevRatio = aspectRatio;
        setAspectRatio(t.ratio === 1.0 ? '1:1' : t.ratio === 0.5625 ? '9:16' : '16:9');
        await drawCollageToCanvas(canvas, t.w / EXPORT_BASE_RESOLUTION, true);
        setAspectRatio(prevRatio);

        const b = await canvasToBlob(canvas, 'png', 'high');
        zip.file(t.name, b);
      }

      const content = await zip.generateAsync({ type: 'blob' });
      triggerDownload(content, sanitizeDownloadFilename('collage-studio-batch.zip', 'batch.zip'));
      setStatus(successStatus('Batch ZIP downloaded successfully!'));
    } catch (err) {
      setStatus(errorStatus(err instanceof Error ? err.message : 'Could not perform batch export.'));
    } finally {
      setRunning(false);
    }
  };

  const downloadSingleOutput = () => {
    if (!outputBlob) return;
    triggerDownload(
      outputBlob,
      sanitizeDownloadFilename(`collage-${collageMode}.${outputFormat}`, `collage.${outputFormat}`)
    );
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const src = await fileToDataUrl(e.target.files[0]);
      setWatermarkLogo(src);
      triggerStateChange();
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {/* ─── AI Notification Banners ────────────────────────────────────────── */}
      {duplicateWarning && (
        <div className="flex items-center gap-2 rounded-lg bg-amber-50 border border-amber-200 p-2.5 text-xs text-amber-800 animate-in fade-in slide-in-from-top-1">
          <AlertCircle className="h-4 w-4 text-amber-600 shrink-0" />
          <span>{duplicateWarning}</span>
          <button onClick={() => setDuplicateWarning(null)} className="ml-auto text-amber-500 hover:text-amber-700" aria-label="Dismiss warning">
            <X className="h-3 w-3" />
          </button>
        </div>
      )}

      {/* ─── Top Studio Action Ribbon Toolbar ─────────────────────────────────────────── */}
      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm hover:shadow transition-shadow">
        <div className="flex flex-wrap items-center justify-between border-b border-slate-100 px-5 py-3.5 bg-gradient-to-r from-slate-50/50 to-white gap-3">
          {/* Main Action Tabs */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
            {[
              { id: 'layout', label: 'Layout', icon: <LayoutGrid className="h-3.5 w-3.5" /> },
              { id: 'style', label: 'Style', icon: <Sliders className="h-3.5 w-3.5" /> },
              { id: 'text', label: 'Text & Stickers', icon: <Type className="h-3.5 w-3.5" /> },
              { id: 'brand', label: 'Brand Kit', icon: <FolderHeart className="h-3.5 w-3.5" /> },
              { id: 'export', label: 'Export', icon: <Download className="h-3.5 w-3.5" /> },
            ].map((tab) => {
              const isActive = settingsTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setSettingsTab(tab.id as any)}
                  className={`relative px-4 py-2 text-xs font-bold rounded-lg transition-all flex items-center gap-2 ${
                    isActive
                      ? 'bg-white text-indigo-700 shadow-sm'
                      : 'text-slate-500 hover:text-slate-800 hover:bg-slate-200/50'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                  {isActive && (
                    <span className="absolute bottom-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 bg-indigo-600 rounded-full animate-pulse" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Quick Undo / Redo / Generate Actions */}
          <div className="flex items-center gap-2.5">
            <div className="flex items-center bg-slate-100/60 p-0.5 rounded-lg border border-slate-200/40">
              <button
                onClick={handleUndo}
                disabled={historyIdx <= 0}
                className="p-1.5 rounded-md hover:bg-white text-slate-600 disabled:opacity-40 transition shadow-2xs"
                title="Undo (Ctrl+Z)"
                aria-label="Undo"
              >
                <Undo2 className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={handleRedo}
                disabled={historyIdx >= history.length - 1}
                className="p-1.5 rounded-md hover:bg-white text-slate-600 disabled:opacity-40 transition shadow-2xs"
                title="Redo (Ctrl+Y)"
                aria-label="Redo"
              >
                <Redo2 className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="h-6 w-[1px] bg-slate-200 mx-0.5" />
            <button
              onClick={applySmartLayout}
              disabled={photos.length === 0}
              className="flex items-center gap-1.5 px-3 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-bold transition shadow-2xs"
            >
              <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
              AI Design
            </button>
            <ActionBtn
              onClick={generateOutputCollage}
              loading={running}
              icon={<Grid3X3 className="h-3.5 w-3.5" />}
              className="py-2 px-4 text-xs font-black shadow-md shadow-indigo-100 rounded-xl"
            >
              Generate Collage
            </ActionBtn>
          </div>
        </div>

        {/* ─── Studio Config Content ─────────────────────────────────────────── */}
        <div className="p-4 bg-white border-b border-slate-100">
          {settingsTab === 'layout' && (
            <div className="flex flex-col gap-4">
              {/* Mode Selectors */}
              <div className="flex items-center gap-3">
                <span className="text-xs font-medium text-slate-500">Mode:</span>
                <div className="flex bg-slate-100 p-0.5 rounded-lg">
                  <button
                    onClick={() => { setCollageMode('grid'); triggerStateChange(); }}
                    className={`px-3 py-1 text-xs font-semibold rounded-md ${
                      collageMode === 'grid' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                    }`}
                  >
                    Structured Grid
                  </button>
                  <button
                    onClick={() => { setCollageMode('masonry'); triggerStateChange(); }}
                    className={`px-3 py-1 text-xs font-semibold rounded-md ${
                      collageMode === 'masonry' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                    }`}
                  >
                    Pinterest Masonry
                  </button>
                  <button
                    onClick={() => { setCollageMode('freeform'); triggerStateChange(); }}
                    className={`px-3 py-1 text-xs font-semibold rounded-md ${
                      collageMode === 'freeform' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                    }`}
                  >
                    Freeform Canva
                  </button>
                </div>
              </div>

              {/* Grid Layout controls */}
              {collageMode === 'grid' && (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6 items-end">
                  <div className="flex flex-col gap-1">
                    <label className="tv-label">Grid Rows</label>
                    <input aria-label="Grid Rows"
                      type="number"
                      min={1}
                      max={8}
                      value={rows === 0 ? '' : rows}
                      onChange={(e) => {
                        const raw = e.target.value;
                        if (raw === '') {
                          setRows(0);
                          return;
                        }
                        const v = Math.max(1, Math.min(8, Number(raw) || 1));
                        setRows(v);
                        setRowHeights(Array(v).fill(1));
                        triggerStateChange();
                      }}
                      onBlur={() => {
                        if (!rows || rows < 1) {
                          setRows(2);
                          setRowHeights(Array(2).fill(1));
                          triggerStateChange();
                        }
                      }}
                      placeholder="2"
                      className="tv-input"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="tv-label">Grid Cols</label>
                    <input aria-label="Grid Cols"
                      type="number"
                      min={1}
                      max={8}
                      value={cols === 0 ? '' : cols}
                      onChange={(e) => {
                        const raw = e.target.value;
                        if (raw === '') {
                          setCols(0);
                          return;
                        }
                        const v = Math.max(1, Math.min(8, Number(raw) || 1));
                        setCols(v);
                        setColWidths(Array(v).fill(1));
                        triggerStateChange();
                      }}
                      onBlur={() => {
                        if (!cols || cols < 1) {
                          setCols(2);
                          setColWidths(Array(2).fill(1));
                          triggerStateChange();
                        }
                      }}
                      placeholder="2"
                      className="tv-input"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="tv-label">Canvas Ratio</label>
                    <select aria-label="Canvas Ratio"
                      value={aspectRatio}
                      onChange={(e) => { setAspectRatio(e.target.value); triggerStateChange(); }}
                      className="tv-input"
                    >
                      {ASPECT_RATIOS.map((r) => (
                        <option key={r.value} value={r.value}>{r.label}</option>
                      ))}
                    </select>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="tv-label">Photos Filter</label>
                    <select aria-label="Photos Filter"
                      value={photoFilter}
                      onChange={(e) => { setPhotoFilter(e.target.value); triggerStateChange(); }}
                      className="tv-input"
                    >
                      {FILTERS.map((f) => (
                        <option key={f.value} value={f.value}>{f.label}</option>
                      ))}
                    </select>
                  </div>
                  {/* Quick Layout Presets */}
                  <div className="col-span-2 flex flex-col gap-1">
                    <span className="tv-label">Interactive Layout Presets</span>
                    <div className="flex flex-wrap gap-1">
                      {PRESETS.map((p) => (
                        <button
                          key={p.label}
                          onClick={() => {
                            setRows(p.rows);
                            setCols(p.cols);
                            setCellSpans(p.cellSpans || {});
                            setColWidths(Array(p.cols).fill(1));
                            setRowHeights(Array(p.rows).fill(1));
                            triggerStateChange();
                          }}
                          className="px-2 py-1 text-[10px] bg-slate-50 border border-slate-200 rounded hover:bg-slate-100 text-slate-600 transition"
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Alternative AI shufflers */}
              <div className="border-t border-slate-100 pt-3">
                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block mb-2">
                  One-Click Smart Alternative Layouts
                </span>
                <div className="flex flex-wrap gap-2">
                  {alternativeLayouts.map((lay, idx) => (
                    <button
                      key={idx}
                      onClick={() => selectAlternativeLayout(lay)}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50/50 hover:bg-indigo-100/70 border border-indigo-100 rounded-lg text-xs font-medium text-indigo-700 transition"
                    >
                      <Sparkles className="h-3 w-3 text-indigo-500" />
                      {lay.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {settingsTab === 'style' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Spacings & Borders */}
              <div className="flex flex-col gap-3">
                <span className="text-xs font-semibold text-slate-700">Spacings</span>
                <div className="flex flex-col gap-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-medium text-slate-500">Outer Padding</span>
                    <span className="text-[11px] font-semibold text-slate-700 tabular-nums">{outerPadding}px</span>
                  </div>
                  <input aria-label="Outer Padding"
                    type="range" min={0} max={100} value={outerPadding}
                    onChange={(e) => { setOuterPadding(Number(e.target.value)); triggerStateChange(); }}
                    className="w-full h-1.5 bg-slate-100 rounded-full accent-indigo-600 cursor-pointer"
                  />
                </div>
                <div className="flex flex-col gap-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-medium text-slate-500">Grid Gap / Space</span>
                    <span className="text-[11px] font-semibold text-slate-700 tabular-nums">{gap}px</span>
                  </div>
                  <input aria-label="Grid Gap / Space"
                    type="range" min={0} max={80} value={gap}
                    onChange={(e) => { setGap(Number(e.target.value)); triggerStateChange(); }}
                    className="w-full h-1.5 bg-slate-100 rounded-full accent-indigo-600 cursor-pointer"
                  />
                </div>
                <div className="flex flex-col gap-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-medium text-slate-500">Corner Rounding</span>
                    <span className="text-[11px] font-semibold text-slate-700 tabular-nums">{cornerRadius}px</span>
                  </div>
                  <input aria-label="Corner Rounding"
                    type="range" min={0} max={100} value={cornerRadius}
                    onChange={(e) => { setCornerRadius(Number(e.target.value)); triggerStateChange(); }}
                    className="w-full h-1.5 bg-slate-100 rounded-full accent-indigo-600 cursor-pointer"
                  />
                </div>
              </div>

              {/* Background Types */}
              <div className="flex flex-col gap-3">
                <span className="text-xs font-semibold text-slate-700">Canvas Background</span>
                <div className="grid grid-cols-5 bg-slate-100 p-0.5 rounded-lg text-center mb-1">
                  {(['color', 'gradient', 'blur', 'pattern', 'ai'] as BackgroundType[]).map((t) => (
                    <button
                      key={t}
                      onClick={() => { setBgType(t); triggerStateChange(); }}
                      className={`py-1 text-[10px] font-semibold rounded ${
                        bgType === t ? 'bg-white text-slate-800 shadow-xs' : 'text-slate-500 hover:text-slate-700'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>

                {bgType === 'color' && (
                  <div className="flex items-center gap-2">
                    <input aria-label="Background color"
                      type="color" value={bgColor}
                      onChange={(e) => { setBgColor(e.target.value); triggerStateChange(); }}
                      className="w-10 h-8 rounded border border-slate-200 cursor-pointer"
                    />
                    <input aria-label="Background color code"
                      type="text" value={bgColor}
                      onChange={(e) => { setBgColor(e.target.value); triggerStateChange(); }}
                      className="tv-input text-xs uppercase"
                    />
                  </div>
                )}

                {bgType === 'gradient' && (
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center gap-2">
                      <input aria-label="Gradient start color"
                        type="color" value={gradientColor1}
                        onChange={(e) => { setGradientColor1(e.target.value); triggerStateChange(); }}
                        className="w-8 h-8 rounded cursor-pointer"
                      />
                      <input aria-label="Gradient end color"
                        type="color" value={gradientColor2}
                        onChange={(e) => { setGradientColor2(e.target.value); triggerStateChange(); }}
                        className="w-8 h-8 rounded cursor-pointer"
                      />
                      <select aria-label="Gradient type"
                        value={gradientType}
                        onChange={(e) => { setGradientType(e.target.value as 'linear' | 'radial'); triggerStateChange(); }}
                        className="tv-input text-xs py-1 h-8"
                      >
                        <option value="linear">Linear</option>
                        <option value="radial">Radial</option>
                      </select>
                    </div>
                    {gradientType === 'linear' && (
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-slate-400">Angle:</span>
                        <input aria-label="Angle"
                          type="range" min={0} max={360} value={gradientAngle}
                          onChange={(e) => { setGradientAngle(Number(e.target.value)); triggerStateChange(); }}
                          className="flex-1 h-1 bg-slate-100 rounded accent-indigo-600"
                        />
                      </div>
                    )}
                  </div>
                )}

                {bgType === 'pattern' && (
                  <select aria-label="Background pattern"
                    value={bgPattern}
                    onChange={(e) => { setBgPattern(e.target.value as any); triggerStateChange(); }}
                    className="tv-input"
                  >
                    <option value="dots">Polka Dots</option>
                    <option value="grid">Grid Mesh</option>
                    <option value="stripes">Diagonal Stripes</option>
                    <option value="waves">Sine Waves</option>
                  </select>
                )}

                {bgType === 'ai' && (
                  <div className="flex gap-1.5">
                    <input aria-label="Background idea"
                      type="text"
                      placeholder="Prompt: Sunset, pastel dream, etc."
                      value={bgAiPrompt}
                      onChange={(e) => setBgAiPrompt(e.target.value)}
                      className="tv-input text-xs"
                    />
                    <button
                      onClick={generateAiBackground}
                      className="px-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold"
                    >
                      Generate
                    </button>
                  </div>
                )}
              </div>

              {/* Frames, Shadows & Custom Borders */}
              <div className="flex flex-col gap-3">
                <span className="text-xs font-semibold text-slate-700">Frames & Borders</span>
                <div className="grid grid-cols-2 gap-2">
                  <div className="flex flex-col gap-1">
                    <span className="text-[10px] text-slate-400">Art Frames</span>
                    <select aria-label="Art Frames"
                      value={frameType}
                      onChange={(e) => { setFrameType(e.target.value as FrameType); triggerStateChange(); }}
                      className="tv-input text-xs py-1"
                    >
                      <option value="minimal">No Frame</option>
                      <option value="polaroid">Polaroid Classic</option>
                      <option value="filmstrip">Vintage Film Strip</option>
                      <option value="modern">Modern Gallery</option>
                      <option value="scrapbook">Scrapbook Tape</option>
                    </select>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-[10px] text-slate-400">Card Shadow</span>
                    <select aria-label="Card Shadow"
                      value={shadowType}
                      onChange={(e) => { setShadowType(e.target.value as ShadowType); triggerStateChange(); }}
                      className="tv-input text-xs py-1"
                    >
                      <option value="none">No Shadow</option>
                      <option value="soft">Soft Ambient</option>
                      <option value="hard">Hard Pop-Art</option>
                      <option value="floating">Floating Glow</option>
                    </select>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-[10px] text-slate-400">Border Width</span>
                    <input aria-label="Border Width"
                      type="number" placeholder="0" min={0} max={20} value={borderWidth === 0 ? '' : borderWidth}
                      onChange={(e) => { setBorderWidth(Number(e.target.value)); triggerStateChange(); }}
                      className="tv-input text-xs py-1"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-[10px] text-slate-400">Border Color</span>
                    <input aria-label="Border Color"
                      type="color" value={borderColor}
                      onChange={(e) => { setBorderColor(e.target.value); triggerStateChange(); }}
                      className="tv-input h-[32px] p-0.5 cursor-pointer"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {settingsTab === 'text' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Text Overlays builder */}
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-700">Text Overlays</span>
                  <button
                    onClick={addTextOverlay}
                    className="flex items-center gap-1 text-[11px] text-indigo-600 bg-indigo-50 hover:bg-indigo-100 px-2 py-1 rounded"
                  >
                    <Plus className="h-3 w-3" /> Add Text
                  </button>
                </div>

                <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1 border border-slate-100 rounded-lg p-1.5">
                  {overlays.length === 0 && (
                    <span className="text-xs text-slate-400 block text-center py-4">No text overlays yet.</span>
                  )}
                  {overlays.map((ov) => (
                    <div
                      key={ov.id}
                      onClick={() => setSelectedOverlayId(ov.id)}
                      className={`flex items-center justify-between p-2 rounded-lg border cursor-pointer text-xs ${
                        selectedOverlayId === ov.id ? 'border-indigo-300 bg-indigo-50/50' : 'border-slate-100 hover:border-slate-200'
                      }`}
                    >
                      <span className="truncate flex-1 font-medium">{ov.text || '(empty text)'}</span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setOverlays((o) => o.filter((x) => x.id !== ov.id));
                          setSelectedOverlayId(null);
                          triggerStateChange();
                        }}
                        className="text-slate-400 hover:text-red-500 ml-2"
                        aria-label="Remove text overlay"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>

                {selectedOverlayId && (
                  (() => {
                    const ov = overlays.find((o) => o.id === selectedOverlayId);
                    if (!ov) return null;
                    return (
                      <div className="grid grid-cols-2 gap-2 bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                        <div className="col-span-2">
                          <input aria-label="Overlay text"
                            type="text" value={ov.text}
                            onChange={(e) => {
                              setOverlays((o) => o.map((x) => (x.id === ov.id ? { ...x, text: e.target.value } : x)));
                              triggerStateChange();
                            }}
                            className="tv-input text-xs w-full"
                          />
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-400">Font</span>
                          <select aria-label="Font"
                            value={ov.font}
                            onChange={(e) => {
                              setOverlays((o) => o.map((x) => (x.id === ov.id ? { ...x, font: e.target.value } : x)));
                              triggerStateChange();
                            }}
                            className="tv-input text-xs py-1"
                          >
                            {FONTS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
                          </select>
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-400">Color</span>
                          <input aria-label="Color"
                            type="color" value={ov.color}
                            onChange={(e) => {
                              setOverlays((o) => o.map((x) => (x.id === ov.id ? { ...x, color: e.target.value } : x)));
                              triggerStateChange();
                            }}
                            className="tv-input h-8 p-0.5 cursor-pointer"
                          />
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-400">Size ({ov.size}px)</span>
                          <input aria-label="Size"
                            type="range" min={12} max={96} value={ov.size}
                            onChange={(e) => {
                              setOverlays((o) => o.map((x) => (x.id === ov.id ? { ...x, size: Number(e.target.value) } : x)));
                              triggerStateChange();
                            }}
                            className="w-full h-1 accent-indigo-600 bg-slate-200"
                          />
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-400">Rotation ({ov.rotation}°)</span>
                          <input aria-label="Rotation"
                            type="range" min={0} max={360} value={ov.rotation}
                            onChange={(e) => {
                              setOverlays((o) => o.map((x) => (x.id === ov.id ? { ...x, rotation: Number(e.target.value) } : x)));
                              triggerStateChange();
                            }}
                            className="w-full h-1 accent-indigo-600 bg-slate-200"
                          />
                        </div>
                      </div>
                    );
                  })()
                )}
              </div>

              {/* Stickers & Badges Selection */}
              <div className="flex flex-col gap-3">
                <span className="text-xs font-semibold text-slate-700">Canva-Style Stickers & Badges</span>
                <div className="space-y-3">
                  {STICKERS_POOL.map((cat) => (
                    <div key={cat.category} className="space-y-1">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">{cat.category}</span>
                      <div className="flex flex-wrap gap-1.5">
                        {cat.items.map((item) => (
                          <button
                            key={item}
                            onClick={() => addSticker(item, cat.category === 'Emojis' ? 'emoji' : cat.category === 'Badges' ? 'badge' : 'shape')}
                            className="p-1.5 bg-slate-50 border border-slate-100 hover:border-slate-200 hover:bg-slate-100 rounded text-sm transition"
                          >
                            {item}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>

                {selectedStickerId && (
                  (() => {
                    const st = stickers.find((s) => s.id === selectedStickerId);
                    if (!st) return null;
                    return (
                      <div className="grid grid-cols-2 gap-2 bg-slate-50 p-2.5 rounded-lg border border-slate-100 text-xs">
                        <div>
                          <span className="text-[10px] text-slate-400">Sticker Scale ({st.size}px)</span>
                          <input aria-label="Sticker Scale"
                            type="range" min={20} max={200} value={st.size}
                            onChange={(e) => {
                              setStickers((s) => s.map((x) => (x.id === st.id ? { ...x, size: Number(e.target.value) } : x)));
                              triggerStateChange();
                            }}
                            className="w-full h-1 bg-slate-200 accent-indigo-600"
                          />
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-400">Sticker Rotation ({st.rotation}°)</span>
                          <input aria-label="Sticker Rotation"
                            type="range" min={0} max={360} value={st.rotation}
                            onChange={(e) => {
                              setStickers((s) => s.map((x) => (x.id === st.id ? { ...x, rotation: Number(e.target.value) } : x)));
                              triggerStateChange();
                            }}
                            className="w-full h-1 bg-slate-200 accent-indigo-600"
                          />
                        </div>
                      </div>
                    );
                  })()
                )}
              </div>
            </div>
          )}

          {settingsTab === 'brand' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Brand Kit Settings */}
              <div className="flex flex-col gap-3">
                <span className="text-xs font-semibold text-slate-700">Studio Brand Kit</span>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="text-[10px] text-slate-400 block mb-1">Brand Colors</label>
                    <div className="flex gap-1.5">
                      {brandColors.map((c, i) => (
                        <input aria-label="Brand color"
                          key={i} type="color" value={c}
                          onChange={(e) => {
                            setBrandColors((prev) => {
                              const next = [...prev];
                              next[i] = e.target.value;
                              return next;
                            });
                            triggerStateChange();
                          }}
                          className="w-8 h-8 rounded cursor-pointer"
                        />
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400 block mb-1">Brand Font</label>
                    <select aria-label="Brand Font"
                      value={brandFont}
                      onChange={(e) => { setBrandFont(e.target.value); triggerStateChange(); }}
                      className="tv-input py-1 text-xs"
                    >
                      {FONTS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
                    </select>
                  </div>
                </div>

                {/* Logo Watermark Upload */}
                <div className="border-t border-slate-100 pt-3">
                  <span className="text-[11px] font-semibold text-slate-700 block mb-1.5">Upload Logo Watermark</span>
                  <div className="flex items-center gap-3">
                    <label className="tv-input flex cursor-pointer items-center justify-center gap-1.5 text-xs text-slate-500 hover:bg-slate-50 transition">
                      <ImageIcon className="h-3.5 w-3.5" />
                      Browse Logo
                      <input type="file" accept={ACCEPTED_INPUT} className="sr-only" onChange={handleLogoUpload} />
                    </label>
                    {watermarkLogo && (
                      <button
                        onClick={() => { setWatermarkLogo(null); triggerStateChange(); }}
                        className="text-xs text-red-500 hover:text-red-700 font-semibold"
                      >
                        Remove Logo
                      </button>
                    )}
                  </div>

                  {watermarkLogo && (
                    <div className="grid grid-cols-2 gap-2 mt-3 text-xs">
                      <div>
                        <span className="text-[10px] text-slate-400">Logo Size ({watermarkScale}%)</span>
                        <input aria-label="Logo Size"
                          type="range" min={5} max={40} value={watermarkScale}
                          onChange={(e) => { setWatermarkScale(Number(e.target.value)); triggerStateChange(); }}
                          className="w-full h-1 bg-slate-200 accent-indigo-600"
                        />
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400">Position</span>
                        <select aria-label="Position"
                          value={watermarkPos}
                          onChange={(e) => { setWatermarkPos(e.target.value as any); triggerStateChange(); }}
                          className="tv-input py-1 text-xs"
                        >
                          <option value="bottom-right">Bottom Right</option>
                          <option value="bottom-left">Bottom Left</option>
                          <option value="top-right">Top Right</option>
                          <option value="top-left">Top Left</option>
                        </select>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Storytelling templates selection */}
              <div className="flex flex-col gap-3">
                <span className="text-xs font-semibold text-slate-700">Memory & Storytelling Modifiers</span>
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex flex-col">
                      <span className="font-semibold text-slate-700">Journey Map Path</span>
                      <span className="text-[10px] text-slate-400">Render dashed path connectors between photos</span>
                    </div>
                    <input aria-label="Render dashed path connectors between photos"
                      type="checkbox" checked={journeyPath}
                      onChange={(e) => { setJourneyPath(e.target.checked); triggerStateChange(); }}
                      className="w-4 h-4 text-indigo-600 border-slate-300 rounded focus:ring-indigo-500"
                    />
                  </div>

                  <div className="flex items-center justify-between text-xs">
                    <div className="flex flex-col">
                      <span className="font-semibold text-slate-700">Timeline Badge Overlay</span>
                      <span className="text-[10px] text-slate-400">Display photo order badges on the collage</span>
                    </div>
                    <input aria-label="Display photo order badges on the collage"
                      type="checkbox" checked={timelineMode}
                      onChange={(e) => { setTimelineMode(e.target.checked); triggerStateChange(); }}
                      className="w-4 h-4 text-indigo-600 border-slate-300 rounded focus:ring-indigo-500"
                    />
                  </div>

                  {/* Quick Text Labels for Before/After */}
                  <div className="border-t border-slate-100 pt-3">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">Before & After Setup</span>
                    <button
                      onClick={() => {
                        setOverlays([
                          { id: '1', text: 'BEFORE', x: 25, y: 10, size: 28, font: brandFont, color: '#ffffff', bgColor: '#ef4444', bgOpacity: 0.8, alignment: 'center', rotation: 0 },
                          { id: '2', text: 'AFTER', x: 75, y: 10, size: 28, font: brandFont, color: '#ffffff', bgColor: '#22c55e', bgOpacity: 0.8, alignment: 'center', rotation: 0 }
                        ]);
                        setRows(1);
                        setCols(2);
                        setColWidths([1, 1]);
                        setCollageMode('grid');
                        triggerStateChange();
                      }}
                      className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded text-xs font-semibold transition"
                    >
                      Apply 2-Image Comparison
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {settingsTab === 'export' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs">
              <div className="flex flex-col gap-2">
                <span className="font-semibold text-slate-700">Export Quality Preset</span>
                <select aria-label="Export Quality Preset"
                  value={quality}
                  onChange={(e) => setQuality(e.target.value as any)}
                  className="tv-input"
                >
                  <option value="standard">Standard Web Resolution (1x)</option>
                  <option value="high">High Definition (2x, Recommended)</option>
                  <option value="ultra">Ultra HD / Print Quality (3x)</option>
                </select>
              </div>

              <div className="flex flex-col gap-2">
                <span className="font-semibold text-slate-700">Output Format</span>
                <select aria-label="Output Format"
                  value={outputFormat}
                  onChange={(e) => setOutputFormat(e.target.value as OutputFormat)}
                  className="tv-input"
                >
                  <option value="png">PNG (Lossless Quality)</option>
                  <option value="jpg">JPEG (Balanced Size)</option>
                  <option value="webp">WebP (Optimized Size)</option>
                </select>
              </div>

              <div className="flex flex-col gap-2 justify-end">
                <button
                  onClick={triggerBatchExport}
                  className="w-full flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-semibold transition"
                >
                  <Download className="h-4 w-4" />
                  Batch Zip Social Exports
                </button>
              </div>
            </div>
          )}
        </div>

        {status && (
          <div className="px-4 py-2 border-b border-slate-100 bg-slate-50/50">
            <StatusBadge type={status.type}>{status.message}</StatusBadge>
          </div>
        )}
      </div>

      {/* ─── Studio Main Workspace ─────────────────────────────────────────── */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-col md:flex-row" style={{ minHeight: '520px' }}>
          {/* Photos Sidebar */}
          <div className="w-full md:w-56 shrink-0 border-b md:border-b-0 md:border-r border-slate-100 flex flex-col bg-slate-50/30">
            <div className="flex items-center justify-between px-3 py-2.5 border-b border-slate-100 bg-slate-50/70">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Studio Assets</span>
              <div className="flex items-center gap-1.5">
                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500">
                  {photos.length}
                </span>
                <label className="flex h-5.5 w-5.5 cursor-pointer items-center justify-center rounded bg-indigo-50 text-indigo-600 hover:bg-indigo-100 transition" title="Add photos">
                  <Plus className="h-3.5 w-3.5" />
                  <input type="file" accept={ACCEPTED_INPUT} multiple className="sr-only" onChange={(e) => { if (e.target.files) onFiles(Array.from(e.target.files)); e.target.value = ''; }} />
                </label>
              </div>
            </div>

            {/* Photos List */}
            <ul className="flex-1 overflow-y-auto p-2 space-y-1.5 max-h-[300px] md:max-h-none">
              {photos.length === 0 && (
                <li className="text-center py-8 text-slate-400 text-xs">
                  <ImageIcon className="h-6 w-6 mx-auto mb-1.5 opacity-40 text-slate-400" />
                  Upload assets to start.
                </li>
              )}
              {photos.map((photo, idx) => {
                const isSelected = selectedCellIdx === idx;
                const isCover = coverSuggestionId === photo.id;
                return (
                  <li
                    key={photo.id}
                    onClick={() => { setSelectedCellIdx(idx); setSettingsTab('layout'); }}
                    className={`group flex items-center gap-2 rounded-lg border p-1.5 cursor-pointer transition-all ${
                      isSelected ? 'border-indigo-300 bg-indigo-50/40' : 'border-slate-100 hover:border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <img src={photo.src} alt={photo.file.name} className="h-8 w-8 shrink-0 rounded object-cover border border-slate-100" />
                    <div className="min-w-0 flex-1 flex flex-col">
                      <span className="truncate text-[10px] font-medium text-slate-700">{photo.file.name}</span>
                      <span className="text-[8px] text-slate-400 tabular-nums">
                        {photo.width}×{photo.height}
                        {isCover && <span className="text-indigo-600 font-bold ml-1">★ Cover Choice</span>}
                      </span>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setPhotos((p) => p.filter((x) => x.id !== photo.id));
                        // Keep the same photo selected when an earlier one is removed.
                        if (selectedCellIdx === idx) setSelectedCellIdx(null);
                        else if (selectedCellIdx !== null && selectedCellIdx > idx) setSelectedCellIdx(selectedCellIdx - 1);
                        triggerStateChange();
                      }}
                      className="opacity-100 md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100 text-slate-400 hover:text-red-500 p-1"
                      aria-label={`Delete ${photo.file.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                );
              })}
            </ul>

            <label className="m-2 flex cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-slate-200 py-3 transition hover:border-indigo-300 hover:bg-indigo-50/40">
              <ImageIcon className="h-4 w-4 text-slate-400" />
              <span className="text-[10px] font-semibold text-slate-500">Add More Photos</span>
              <input type="file" accept={ACCEPTED_INPUT} multiple className="sr-only" onChange={(e) => { if (e.target.files) onFiles(Array.from(e.target.files)); e.target.value = ''; }} />
            </label>
          </div>

          {/* Canvas Working Area */}
          <div className="flex-1 flex flex-col bg-slate-50 border-t md:border-t-0 border-slate-100">
            {/* Inner View Switcher */}
            <div className="flex items-center justify-between border-b border-slate-100 bg-white px-4 py-2">
              <div className="flex gap-1 bg-slate-100 p-0.5 rounded-lg">
                <button
                  onClick={() => setActiveTab('editor')}
                  className={`px-3 py-1 text-xs font-semibold rounded-md transition-all ${
                    activeTab === 'editor' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  Interactive Workspace
                </button>
                <button
                  disabled={!outputSrc}
                  onClick={() => setActiveTab('preview')}
                  className={`px-3 py-1 text-xs font-semibold rounded-md transition-all disabled:opacity-40 ${
                    activeTab === 'preview' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  Export Preview
                </button>
              </div>

              {activeTab === 'preview' && outputSrc && (
                <button
                  onClick={downloadSingleOutput}
                  className="flex items-center gap-1.5 px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold transition"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download File
                </button>
              )}
            </div>

            {/* Canvas Area container */}
            <div
              ref={canvasAreaRef}
              className="flex-1 flex items-center justify-center p-6 overflow-auto max-h-[500px] md:max-h-none"
              style={{ background: 'repeating-conic-gradient(#f8fafc 0% 25%, transparent 0% 50%) 0 0 / 16px 16px' }}
            >
              {activeTab === 'editor' ? (
                <div className="relative shadow-lg border border-slate-200/50 bg-white rounded-lg overflow-hidden">
                  {photos.length === 0 ? (
                    <DropZone
                      accept={ACCEPTED_INPUT}
                      multiple
                      onFiles={onFiles}
                      label="Drop photos here to start"
                      sublabel="JPG, PNG or WebP — select multiple files at once"
                      icon={<ImageIcon className="h-8 w-8 text-indigo-500" />}
                    />
                  ) : (
                    <>
                      <canvas
                        ref={previewCanvasRef}
                        onClick={handleCanvasClick}
                        onMouseDown={handleCanvasMouseDown}
                        className="cursor-crosshair max-w-full"
                      />

                      {/* Hover Cell Action Overlays (for selected items) */}
                      {selectedCellIdx !== null && photos[selectedCellIdx] && (
                        (() => {
                          const photo = photos[selectedCellIdx];
                          return (
                            <div className="absolute bottom-2 left-1/2 -translate-x-1/2 bg-slate-900/90 text-white text-[10px] px-3 py-2 rounded-lg flex items-center gap-3 shadow-md z-30">
                              <span className="font-semibold text-slate-300">Photo {selectedCellIdx + 1}:</span>
                              <div className="flex items-center gap-1.5">
                                <span className="text-slate-400">Zoom</span>
                                <input aria-label="Zoom"
                                  type="range" min={1.0} max={3.0} step={0.1} value={photo.zoom}
                                  onChange={(e) => {
                                    setPhotos((prev) => prev.map((p, idx) => (idx === selectedCellIdx ? { ...p, zoom: Number(e.target.value) } : p)));
                                    triggerStateChange();
                                  }}
                                  className="w-16 accent-indigo-500 h-1 rounded"
                                />
                              </div>
                              <button
                                onClick={() => {
                                  setPhotos((prev) => prev.map((p, idx) => (idx === selectedCellIdx ? { ...p, rotation: (p.rotation + 90) % 360 } : p)));
                                  triggerStateChange();
                                }}
                                className="p-1 hover:bg-white/20 rounded"
                                title="Rotate Photo"
                                aria-label="Rotate photo"
                              >
                                <RotateCw className="h-3.5 w-3.5" />
                              </button>
                              {collageMode === 'grid' && (
                                <>
                                  <button
                                    onClick={() => splitCell(selectedCellIdx, 'v')}
                                    className="p-1 hover:bg-white/20 rounded"
                                    title="Split Vertically"
                                    aria-label="Split cell vertically"
                                  >
                                    <Split className="h-3.5 w-3.5 rotate-90" />
                                  </button>
                                  <button
                                    onClick={() => mergeCell(selectedCellIdx)}
                                    className="p-1 hover:bg-white/20 rounded"
                                    title="Merge Right"
                                    aria-label="Merge cells"
                                  >
                                    <Combine className="h-3.5 w-3.5" />
                                  </button>
                                </>
                              )}
                              <button
                                onClick={() => {
                                  setPhotos((p) => p.filter((_, idx) => idx !== selectedCellIdx));
                                  setSelectedCellIdx(null);
                                  triggerStateChange();
                                }}
                                className="p-1 text-red-400 hover:bg-white/20 rounded"
                                title="Delete"
                                aria-label="Delete cell contents"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          );
                        })()
                      )}
                    </>
                  )}
                </div>
              ) : (
                outputSrc && (
                  <div className="flex flex-col items-center gap-3 p-4">
                    <img
                      src={outputSrc}
                      alt="Studio Collage Output"
                      className="max-h-[460px] rounded-lg shadow-md border border-slate-200 object-contain bg-white"
                    />
                    <div className="text-[10px] text-slate-500 tabular-nums flex items-center gap-3 bg-white px-3 py-1.5 rounded-full border border-slate-100 shadow-xs">
                      <span>{outputSize?.w} × {outputSize?.h} px</span>
                      <span>·</span>
                      <span>Format: {outputFormat.toUpperCase()}</span>
                      <span>·</span>
                      <span className="text-indigo-600 font-bold">{formatBytes(outputBlob?.size ?? 0)}</span>
                    </div>
                  </div>
                )
              )}
            </div>

            {/* bottom status / info bar */}
            <div className="flex flex-wrap items-center justify-between border-t border-slate-100 bg-white px-4 py-2.5 text-[10px] text-slate-400">
              <div className="flex items-center gap-3">
                <span className="font-semibold text-slate-600">{photos.length} Photos</span>
                <span>·</span>
                <span className="capitalize">{collageMode} Mode</span>
                <span>·</span>
                <span>Aspect: {aspectRatio}</span>
              </div>
              <div className="flex items-center gap-2">
                <span>Ctrl+Z: Undo</span>
                <span>·</span>
                <span>Drag corners to reposition labels & layers</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
