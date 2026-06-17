'use client';

import {
  ChevronDown,
  Download,
  Grid3X3,
  ImageIcon,
  LayoutGrid,
  Plus,
  RotateCcw,
  Trash2,
  Type,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Tool } from '@/lib/catalog';
import { ActionBtn } from '@/components/tools/shared/ActionBtn';
import { DropZone } from '@/components/tools/shared/DropZone';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';
import { formatBytes, triggerDownload } from '@/lib/tool-utils';
import type { ToolAssistantSuggestion, ToolResultSummary } from '@/lib/tool-types';
import { errorStatus, successStatus, type UiStatus } from '@/lib/ui-status';
import { sanitizeDownloadFilename } from '@/lib/validation';

// ─── Types ───────────────────────────────────────────────────────────────────

type OutputFormat = 'png' | 'jpg';

type PhotoItem = {
  id: string;
  file: File;
  src: string;
};

type CellSpan = {
  colSpan: number;
  rowSpan: number;
};

type PresetLayout = {
  label: string;
  rows: number;
  cols: number;
};

type TextOverlayItem = {
  id: string;
  text: string;
  x: number;
  y: number;
  size: number;
  font: string;
  color: string;
  bgColor: string;
  bgOpacity: number;
};

type Props = {
  tool: Tool;
  workflowConfig?: ToolAssistantSuggestion | null;
  onResultChange?: (result: ToolResultSummary | null) => void;
};

// ─── Constants ────────────────────────────────────────────────────────────────

const ACCEPTED_INPUT = 'image/jpeg,image/png,image/webp';
const EXPORT_CELL_SIZE = 480;

const PRESETS: PresetLayout[] = [
  { label: '1×2', rows: 1, cols: 2 },
  { label: '1×3', rows: 1, cols: 3 },
  { label: '2×2', rows: 2, cols: 2 },
  { label: '2×3', rows: 2, cols: 3 },
  { label: '3×3', rows: 3, cols: 3 },
  { label: '4×4', rows: 4, cols: 4 },
];

const FILTERS = [
  { value: 'none', label: 'Original', css: 'none', canvas: 'none' },
  { value: 'grayscale', label: 'B&W', css: 'grayscale(100%)', canvas: 'grayscale(1)' },
  { value: 'sepia', label: 'Sepia', css: 'sepia(80%)', canvas: 'sepia(0.8)' },
  { value: 'warm', label: 'Warm', css: 'sepia(30%) saturate(120%) hue-rotate(-10deg)', canvas: 'sepia(0.3) saturate(1.2) hue-rotate(-10deg)' },
  { value: 'cool', label: 'Cool', css: 'saturate(110%) hue-rotate(10deg) brightness(105%)', canvas: 'saturate(1.1) hue-rotate(10deg) brightness(1.05)' },
  { value: 'vintage', label: 'Vintage', css: 'contrast(120%) sepia(20%) brightness(95%) saturate(80%)', canvas: 'contrast(1.2) sepia(0.2) brightness(0.95) saturate(0.8)' },
];

const FONTS = [
  { value: 'Inter', label: 'Inter' },
  { value: 'Montserrat', label: 'Montserrat' },
  { value: 'Playfair Display', label: 'Playfair' },
  { value: 'Pacifico', label: 'Pacifico' },
];

const ASPECT_RATIOS = [
  { value: 'grid', label: 'Auto' },
  { value: '1:1', label: '1:1', ratio: 1 },
  { value: '4:5', label: '4:5', ratio: 0.8 },
  { value: '16:9', label: '16:9', ratio: 1.7777 },
  { value: '9:16', label: '9:16', ratio: 0.5625 },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('Could not read image file.'));
    reader.readAsDataURL(file);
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

function canvasToBlob(canvas: HTMLCanvasElement, format: OutputFormat): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) { reject(new Error('Could not generate collage image.')); return; }
        resolve(blob);
      },
      format === 'png' ? 'image/png' : 'image/jpeg',
      format === 'png' ? undefined : 0.92,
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
  const grid: boolean[][] = Array.from({ length: 50 }, () => Array(50).fill(false));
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

function hexToRgb(hex: string): string {
  const cleanHex = hex.replace('#', '');
  const r = parseInt(cleanHex.substring(0, 2), 16) || 0;
  const g = parseInt(cleanHex.substring(2, 4), 16) || 0;
  const b = parseInt(cleanHex.substring(4, 6), 16) || 0;
  return `${r}, ${g}, ${b}`;
}

function getFontCss(font: string): string {
  if (font === 'Playfair Display') return '"Playfair Display", serif';
  if (font === 'Pacifico') return '"Pacifico", cursive';
  if (font === 'Montserrat') return '"Montserrat", sans-serif';
  return '"Inter", sans-serif';
}

// ─── Sub-components ───────────────────────────────────────────────────────────

type SettingsTab = 'layout' | 'style' | 'text';

function TabBtn({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={[
        'px-3 py-1.5 text-xs font-semibold rounded-md transition-all',
        active ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700',
      ].join(' ')}
    >
      {children}
    </button>
  );
}

function SliderField({
  label, value, min, max, step = 1, unit = '', onChange,
}: {
  label: string; value: number; min: number; max: number; step?: number; unit?: string; onChange: (v: number) => void;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-medium text-slate-500">{label}</span>
        <span className="text-[11px] font-semibold text-slate-700 tabular-nums">{value}{unit}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(step < 1 ? parseFloat(e.target.value) : parseInt(e.target.value))}
        className="w-full h-1.5 bg-slate-200 rounded-full appearance-none cursor-pointer accent-indigo-600"
      />
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function ImageCollageMaker({ tool, workflowConfig: _workflowConfig, onResultChange }: Props) {
  void _workflowConfig;

  // Photos
  const [photos, setPhotos] = useState<PhotoItem[]>([]);
  const totalInputBytes = useMemo(() => photos.reduce((s, p) => s + (p?.file?.size ?? 0), 0), [photos]);

  // Grid config
  const [rows, setRows] = useState(2);
  const [cols, setCols] = useState(2);
  const [gap, setGap] = useState(8);
  const [bgColor, setBgColor] = useState('#ffffff');
  const [outputFormat, setOutputFormat] = useState<OutputFormat>('png');
  const [outerPadding, setOuterPadding] = useState(0);
  const [colWidths, setColWidths] = useState<number[]>(() => Array(2).fill(1));
  const [rowHeights, setRowHeights] = useState<number[]>(() => Array(2).fill(1));
  const [cornerRadius, setCornerRadius] = useState(8);
  const [photoFilter, setPhotoFilter] = useState('none');
  const [aspectRatio, setAspectRatio] = useState('grid');
  const [cellSpans, setCellSpans] = useState<Record<number, CellSpan>>({});

  const aspectRatioVal = useMemo(() => {
    const matched = ASPECT_RATIOS.find((r) => r.value === aspectRatio);
    return matched && 'ratio' in matched ? (matched.ratio as number) : 1.0;
  }, [aspectRatio]);

  // Text overlays
  const [overlays, setOverlays] = useState<TextOverlayItem[]>([]);
  const [selectedOverlayId, setSelectedOverlayId] = useState<string | null>(null);

  // Settings tab
  const [settingsTab, setSettingsTab] = useState<SettingsTab>('layout');

  // Drag state
  const [dragCanvasIdx, setDragCanvasIdx] = useState<number | null>(null);
  const [dragSidebarIdx, setDragSidebarIdx] = useState<number | null>(null);
  const [dropTargetIdx, setDropTargetIdx] = useState<number | null>(null);
  const [sbDragIdx, setSbDragIdx] = useState<number | null>(null);
  const [sbDropIdx, setSbDropIdx] = useState<number | null>(null);

  // Output
  const [outputBlob, setOutputBlob] = useState<Blob | null>(null);
  const [outputSrc, setOutputSrc] = useState('');
  const [activeTab, setActiveTab] = useState<'editor' | 'preview'>('editor');
  const [outputSize, setOutputSize] = useState<{ w: number; h: number } | null>(null);
  const [status, setStatus] = useState<UiStatus>(null);
  const [running, setRunning] = useState(false);

  const clearOutput = useCallback(() => {
    setOutputBlob(null);
    setOutputSize(null);
    if (outputSrc) { URL.revokeObjectURL(outputSrc); setOutputSrc(''); }
    setActiveTab('editor');
    onResultChange?.(null);
  }, [outputSrc, onResultChange]);

  useEffect(() => {
    return () => { if (outputSrc) URL.revokeObjectURL(outputSrc); };
  }, [outputSrc]);

  // Load Google Fonts
  useEffect(() => {
    const link = document.createElement('link');
    link.href = 'https://fonts.googleapis.com/css2?family=Montserrat:wght@700&family=Pacifico&family=Playfair+Display:ital,wght@0,700;1,400&family=Inter:wght@400;700&display=swap';
    link.rel = 'stylesheet';
    document.head.appendChild(link);
    return () => { document.head.removeChild(link); };
  }, []);

  // Canvas sizing
  const canvasAreaRef = useRef<HTMLDivElement>(null);
  const [canvasWidth, setCanvasWidth] = useState(600);
  useEffect(() => {
    if (!canvasAreaRef.current) return;
    const ro = new ResizeObserver((entries) => {
      setCanvasWidth(entries[0]?.contentRect.width ?? 600);
    });
    ro.observe(canvasAreaRef.current);
    return () => ro.disconnect();
  }, []);

  const totalSlots = rows * cols;
  const placements = useMemo(() => computeGridPlacements(rows, cols, cellSpans, totalSlots), [rows, cols, cellSpans, totalSlots]);

  const gridDimensions = useMemo(() => {
    if (aspectRatio === 'grid') return null;
    const pad = 48 + 2 * outerPadding;
    const maxW = Math.min(500, canvasWidth - pad);
    const maxH = 440;
    let w = maxW;
    let h = w / aspectRatioVal;
    if (h > maxH) { h = maxH; w = h * aspectRatioVal; }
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
    const exportBaseWidth = aspectRatio === 'grid'
      ? cols * EXPORT_CELL_SIZE + (cols - 1) * gap + 2 * outerPadding
      : 1080;
    return previewWidth / exportBaseWidth;
  }, [gridDimensions, cols, cellPx, gap, outerPadding, aspectRatio]);

  // ── File loading ──────────────────────────────────────────────────────────

  async function onFiles(files: File[]) {
    try {
      const prepared = await Promise.all(
        Array.from(files)
          .filter((f) => f.type.startsWith('image/'))
          .map(async (file, index) => ({
            id: `${Date.now()}-${index}-${file.name}`,
            file,
            src: await fileToDataUrl(file),
          })),
      );
      if (!prepared.length) return;
      setPhotos((prev) => [...prev, ...prepared]);
      clearOutput();
      setStatus(null);
    } catch (err) {
      setStatus(errorStatus(err instanceof Error ? err.message : 'Could not load images.'));
    }
  }

  // ── Grid config ───────────────────────────────────────────────────────────

  function applyPreset(r: number, c: number) {
    setRows(r); setCols(c); setCellSpans({});
    setColWidths(Array(c).fill(1)); setRowHeights(Array(r).fill(1));
    clearOutput();
  }

  function removeFromSlot(idx: number) {
    setPhotos((prev) => { const next = [...prev]; next.splice(idx, 1); return next; });
    clearOutput();
  }

  const startCornerResize = (e: React.MouseEvent | React.TouchEvent, colIdx: number, rowIdx: number) => {
    e.preventDefault(); e.stopPropagation();
    const startX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const startY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    const initialWidths = [...colWidths];
    const initialHeights = [...rowHeights];
    const totalColsWeight = initialWidths.reduce((a, b) => a + b, 0);
    const totalRowsWeight = initialHeights.reduce((a, b) => a + b, 0);
    const gridEl = canvasAreaRef.current?.querySelector('.collage-grid-container');
    if (!gridEl) return;
    const rect = gridEl.getBoundingClientRect();
    const gridWidth = rect.width - 2 * outerPadding - (cols - 1) * gap;
    const gridHeight = rect.height - 2 * outerPadding - (rows - 1) * gap;

    const onMove = (ev: MouseEvent | TouchEvent) => {
      const cx = 'touches' in ev ? ev.touches[0].clientX : ev.clientX;
      const cy = 'touches' in ev ? ev.touches[0].clientY : ev.clientY;
      const dx = cx - startX; const dy = cy - startY;
      if (colIdx >= 0 && colIdx < cols - 1) {
        const dFrX = (dx / gridWidth) * totalColsWeight;
        setColWidths((prev) => {
          const next = [...prev];
          const pCol = initialWidths[colIdx] + dFrX;
          const pNext = initialWidths[colIdx + 1] - dFrX;
          if (pCol >= 0.2 && pNext >= 0.2) { next[colIdx] = pCol; next[colIdx + 1] = pNext; }
          return next;
        });
      }
      if (rowIdx >= 0 && rowIdx < rows - 1) {
        const dFrY = (dy / gridHeight) * totalRowsWeight;
        setRowHeights((prev) => {
          const next = [...prev];
          const pRow = initialHeights[rowIdx] + dFrY;
          const pNext = initialHeights[rowIdx + 1] - dFrY;
          if (pRow >= 0.2 && pNext >= 0.2) { next[rowIdx] = pRow; next[rowIdx + 1] = pNext; }
          return next;
        });
      }
      clearOutput();
    };

    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      window.removeEventListener('touchmove', onMove);
      window.removeEventListener('touchend', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    window.addEventListener('touchmove', onMove);
    window.addEventListener('touchend', onUp);
  };

  // ── Drag & drop ───────────────────────────────────────────────────────────

  function swapSlots(a: number, b: number) {
    setPhotos((prev) => {
      const next = [...prev];
      while (next.length <= Math.max(a, b)) next.push(undefined as unknown as PhotoItem);
      [next[a], next[b]] = [next[b], next[a]];
      while (next.length > 0 && !next[next.length - 1]) next.pop();
      return next;
    });
  }

  async function handleCellDrop(e: React.DragEvent, targetIdx: number) {
    e.preventDefault();
    setDropTargetIdx(null);
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      try {
        const imageFiles = files.filter((f) => f.type.startsWith('image/'));
        if (!imageFiles.length) return;
        const prepared = await Promise.all(
          imageFiles.map(async (file, index) => ({
            id: `${Date.now()}-${index}-${file.name}`,
            file,
            src: await fileToDataUrl(file),
          })),
        );
        setPhotos((prev) => {
          const next = [...prev];
          while (next.length <= targetIdx) next.push(undefined as any);
          next[targetIdx] = prepared[0];
          for (let i = 1; i < prepared.length; i++) next.push(prepared[i]);
          while (next.length > 0 && next[next.length - 1] === undefined) next.pop();
          return next;
        });
        clearOutput();
      } catch (err) {
        setStatus(errorStatus(err instanceof Error ? err.message : 'Could not load dropped images.'));
      }
      return;
    }
    if (dragCanvasIdx !== null && dragCanvasIdx !== targetIdx) swapSlots(dragCanvasIdx, targetIdx);
    else if (dragSidebarIdx !== null) swapSlots(dragSidebarIdx, targetIdx);
    setDragCanvasIdx(null);
    setDragSidebarIdx(null);
  }

  function reorderSidebar(fromIdx: number, toIdx: number) {
    if (fromIdx === toIdx) return;
    setPhotos((prev) => {
      const next = [...prev];
      const [item] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, item);
      return next;
    });
  }

  // ── Text overlays ─────────────────────────────────────────────────────────

  const addOverlay = () => {
    const id = `${Date.now()}-${Math.random()}`;
    setOverlays((prev) => [...prev, {
      id, text: 'Add your text', x: 50, y: 15, size: 28,
      font: 'Montserrat', color: '#ffffff', bgColor: '#000000', bgOpacity: 0,
    }]);
    setSelectedOverlayId(id);
    clearOutput();
  };

  const updateOverlay = (id: string, updates: Partial<TextOverlayItem>) => {
    setOverlays((prev) => prev.map((o) => o.id === id ? { ...o, ...updates } : o));
    clearOutput();
  };

  const removeOverlay = (id: string) => {
    setOverlays((prev) => prev.filter((o) => o.id !== id));
    if (selectedOverlayId === id) setSelectedOverlayId(null);
    clearOutput();
  };

  const selectedOverlay = overlays.find((o) => o.id === selectedOverlayId) ?? null;

  // ── Export ────────────────────────────────────────────────────────────────

  async function generateCollage() {
    const activePhotos = photos.slice(0, totalSlots).filter(Boolean);
    if (!activePhotos.length) {
      setStatus(errorStatus('Add at least one image to generate a collage.'));
      return;
    }
    setRunning(true); setStatus(null);
    try {
      const scale = 2;
      const cs = EXPORT_CELL_SIZE;
      const totalColWeight = colWidths.reduce((a, b) => a + b, 0);
      const totalRowWeight = rowHeights.reduce((a, b) => a + b, 0);
      let W = 0, H = 0, colsNetScale = 0, rowsNetScale = 0;

      if (aspectRatio === 'grid') {
        W = (cols * cs + (cols - 1) * gap + 2 * outerPadding) * scale;
        H = (rows * cs + (rows - 1) * gap + 2 * outerPadding) * scale;
        colsNetScale = cols * cs * scale;
        rowsNetScale = rows * cs * scale;
      } else {
        const targetW = 1080;
        const targetH = Math.round(targetW / aspectRatioVal);
        W = targetW * scale; H = targetH * scale;
        colsNetScale = (targetW - 2 * outerPadding - (cols - 1) * gap) * scale;
        rowsNetScale = (targetH - 2 * outerPadding - (rows - 1) * gap) * scale;
      }

      const canvas = document.createElement('canvas');
      canvas.width = W; canvas.height = H;
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, W, H);

      const colWidthScales = colWidths.map((w) => (w / totalColWeight) * colsNetScale);
      const rowHeightScales = rowHeights.map((h) => (h / totalRowWeight) * rowsNetScale);
      const colXScales: number[] = [];
      let currentX = outerPadding * scale;
      for (let c = 0; c < cols; c++) { colXScales.push(currentX); currentX += colWidthScales[c] + gap * scale; }
      const rowYScales: number[] = [];
      let currentY = outerPadding * scale;
      for (let r = 0; r < rows; r++) { rowYScales.push(currentY); currentY += rowHeightScales[r] + gap * scale; }

      const decoded = await Promise.all(photos.slice(0, totalSlots).map((p) => p ? loadImage(p.src) : null));
      decoded.forEach((img, idx) => {
        if (!img) return;
        const placement = placements[idx];
        if (!placement) return;
        const { r, c, colSpan, rowSpan } = placement;
        const cellX = colXScales[c];
        const cellY = rowYScales[r];
        let cellW = 0;
        for (let i = 0; i < colSpan; i++) cellW += colWidthScales[c + i] ?? 0;
        cellW += (colSpan - 1) * gap * scale;
        let cellH = 0;
        for (let i = 0; i < rowSpan; i++) cellH += rowHeightScales[r + i] ?? 0;
        cellH += (rowSpan - 1) * gap * scale;

        const sf = Math.max(cellW / img.width, cellH / img.height);
        const dw = img.width * sf; const dh = img.height * sf;
        ctx.save();
        ctx.beginPath();
        if (cornerRadius > 0) ctx.roundRect(cellX, cellY, cellW, cellH, cornerRadius * scale);
        else ctx.rect(cellX, cellY, cellW, cellH);
        ctx.clip();
        const activeFilter = FILTERS.find((f) => f.value === photoFilter) || FILTERS[0];
        ctx.filter = activeFilter.canvas;
        ctx.drawImage(img, cellX + (cellW - dw) / 2, cellY + (cellH - dh) / 2, dw, dh);
        ctx.restore();
      });

      for (const overlay of overlays) {
        if (!overlay.text.trim()) continue;
        ctx.save();
        const oFontSize = overlay.size * scale;
        ctx.font = `bold ${oFontSize}px ${getFontCss(overlay.font)}`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        const oX = (overlay.x / 100) * W;
        const oY = (overlay.y / 100) * H;
        const oMetrics = ctx.measureText(overlay.text);
        const oTW = oMetrics.width;
        if (overlay.bgOpacity > 0) {
          ctx.fillStyle = overlay.bgColor;
          ctx.globalAlpha = overlay.bgOpacity;
          ctx.beginPath();
          ctx.roundRect(oX - oTW / 2 - 16 * scale, oY - oFontSize / 2 - 8 * scale, oTW + 32 * scale, oFontSize + 16 * scale, 8 * scale);
          ctx.fill();
          ctx.globalAlpha = 1.0;
        }
        ctx.shadowColor = 'rgba(0,0,0,0.35)';
        ctx.shadowBlur = 4 * scale;
        ctx.shadowOffsetX = 1 * scale;
        ctx.shadowOffsetY = 1 * scale;
        ctx.fillStyle = overlay.color;
        ctx.fillText(overlay.text, oX, oY);
        ctx.restore();
      }

      const blob = await canvasToBlob(canvas, outputFormat);
      const src = URL.createObjectURL(blob);
      setOutputBlob(blob); setOutputSrc(src);
      setOutputSize({ w: W / scale, h: H / scale });
      setActiveTab('preview');
      setStatus(successStatus('Collage ready — click Download to save.'));
      onResultChange?.({
        title: `${tool.name} output ready`,
        inputSizeBytes: totalInputBytes,
        outputSizeBytes: blob.size,
        outputFormat,
        modeLabel: `${rows}×${cols} grid`,
        targetLabel: `${activePhotos.length} images`,
        statusLabel: 'ready',
        outputCount: 1,
      });
    } catch (err) {
      setStatus(errorStatus(err instanceof Error ? err.message : 'Could not generate collage.'));
    } finally {
      setRunning(false);
    }
  }

  function downloadOutput() {
    if (!outputBlob) return;
    triggerDownload(outputBlob, sanitizeDownloadFilename(`collage-${rows}x${cols}.${outputFormat}`, `collage.${outputFormat}`));
  }

  function resetAll() {
    setPhotos([]); setCellSpans({}); setColWidths(Array(cols).fill(1)); setRowHeights(Array(rows).fill(1));
    setOuterPadding(0); setBgColor('#ffffff'); setCornerRadius(8); setPhotoFilter('none');
    setAspectRatio('grid'); setOverlays([]); setSelectedOverlayId(null); setSettingsTab('layout');
    clearOutput(); setStatus(null);
    setDragCanvasIdx(null); setDragSidebarIdx(null); setDropTargetIdx(null);
  }

  // ── Render ────────────────────────────────────────────────────────────────

  if (!photos.length) {
    return (
      <DropZone
        accept={ACCEPTED_INPUT}
        multiple
        onFiles={onFiles}
        label="Drop photos here to start"
        sublabel="JPG, PNG or WebP — select multiple files at once"
        icon={<ImageIcon className="h-5 w-5" />}
      />
    );
  }

  const filledSlots = Math.min(photos.slice(0, totalSlots).filter(Boolean).length, totalSlots);

  return (
    <div className="flex flex-col gap-3">

      {/* ── Top Controls Bar ── */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        {/* Tab row */}
        <div className="flex items-center justify-between border-b border-slate-100 px-3 py-2">
          <div className="flex gap-0.5 bg-slate-100 p-1 rounded-lg">
            <TabBtn active={settingsTab === 'layout'} onClick={() => setSettingsTab('layout')}>
              Layout
            </TabBtn>
            <TabBtn active={settingsTab === 'style'} onClick={() => setSettingsTab('style')}>
              Style
            </TabBtn>
            <TabBtn active={settingsTab === 'text'} onClick={() => setSettingsTab('text')}>
              Text
            </TabBtn>
          </div>
          <div className="flex items-center gap-2">
            <ActionBtn onClick={generateCollage} loading={running} icon={<Grid3X3 className="h-3.5 w-3.5" />}>
              Generate
            </ActionBtn>
            <ActionBtn variant="secondary" onClick={downloadOutput} disabled={!outputBlob} icon={<Download className="h-3.5 w-3.5" />}>
              Download
            </ActionBtn>
            <ActionBtn variant="ghost" onClick={resetAll} icon={<RotateCcw className="h-3.5 w-3.5" />}>
              Reset
            </ActionBtn>
          </div>
        </div>

        {/* Tab content */}
        <div className="p-3">
          {settingsTab === 'layout' && (
            <div className="flex flex-col gap-3">
              {/* Preset pills */}
              <div className="flex flex-wrap gap-1.5">
                {PRESETS.map((p) => {
                  const active = p.rows === rows && p.cols === cols;
                  return (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => applyPreset(p.rows, p.cols)}
                      className={[
                        'rounded-lg border px-2.5 py-1 text-xs font-semibold transition-all',
                        active
                          ? 'border-indigo-300 bg-indigo-50 text-indigo-700'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50',
                      ].join(' ')}
                    >
                      {p.label}
                    </button>
                  );
                })}
              </div>

              {/* Config row */}
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-6 items-end">
                {/* Rows */}
                <div className="flex flex-col gap-1">
                  <label className="tv-label">Rows</label>
                  <input
                    type="number" min={1} max={6} value={rows}
                    onChange={(e) => {
                      const v = Math.max(1, Math.min(6, Number(e.target.value) || 1));
                      setRows(v); setCellSpans({});
                      setRowHeights((prev) => prev.length < v ? [...prev, ...Array(v - prev.length).fill(1)] : prev.slice(0, v));
                      clearOutput();
                    }}
                    className="tv-input"
                  />
                </div>
                {/* Cols */}
                <div className="flex flex-col gap-1">
                  <label className="tv-label">Cols</label>
                  <input
                    type="number" min={1} max={6} value={cols}
                    onChange={(e) => {
                      const v = Math.max(1, Math.min(6, Number(e.target.value) || 1));
                      setCols(v); setCellSpans({});
                      setColWidths((prev) => prev.length < v ? [...prev, ...Array(v - prev.length).fill(1)] : prev.slice(0, v));
                      clearOutput();
                    }}
                    className="tv-input"
                  />
                </div>
                {/* Format */}
                <div className="flex flex-col gap-1">
                  <label className="tv-label">Format</label>
                  <select value={outputFormat} onChange={(e) => { setOutputFormat(e.target.value as OutputFormat); clearOutput(); }} className="tv-input">
                    <option value="png">PNG</option>
                    <option value="jpg">JPG</option>
                  </select>
                </div>
                {/* Aspect ratio */}
                <div className="flex flex-col gap-1">
                  <label className="tv-label">Ratio</label>
                  <select value={aspectRatio} onChange={(e) => { setAspectRatio(e.target.value); clearOutput(); }} className="tv-input">
                    {ASPECT_RATIOS.map((r) => (
                      <option key={r.value} value={r.value}>{r.label}</option>
                    ))}
                  </select>
                </div>
                {/* Background */}
                <div className="flex flex-col gap-1">
                  <label className="tv-label">Background</label>
                  <input type="color" value={bgColor} onChange={(e) => { setBgColor(e.target.value); clearOutput(); }} className="tv-input h-[38px] cursor-pointer p-1" />
                </div>
                {/* Add photos */}
                <div className="flex flex-col gap-1">
                  <label className="tv-label">Add photos</label>
                  <label className="tv-input flex cursor-pointer items-center justify-center gap-1.5 text-xs text-slate-500 hover:bg-slate-50 transition">
                    <ImageIcon className="h-3.5 w-3.5" />
                    Browse
                    <input type="file" accept={ACCEPTED_INPUT} multiple className="sr-only" onChange={(e) => { if (e.target.files) onFiles(Array.from(e.target.files)); e.target.value = ''; }} />
                  </label>
                </div>
              </div>
            </div>
          )}

          {settingsTab === 'style' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <SliderField label="Corner radius" value={cornerRadius} min={0} max={50} unit="px" onChange={(v) => { setCornerRadius(v); clearOutput(); }} />
              <SliderField label="Gap" value={gap} min={0} max={40} unit="px" onChange={(v) => { setGap(v); clearOutput(); }} />
              <SliderField label="Padding" value={outerPadding} min={0} max={80} unit="px" onChange={(v) => { setOuterPadding(v); clearOutput(); }} />
              {/* Filter pills */}
              <div className="sm:col-span-3 flex flex-col gap-1.5">
                <span className="text-[11px] font-medium text-slate-500">Photo filter</span>
                <div className="flex flex-wrap gap-1.5">
                  {FILTERS.map((f) => (
                    <button
                      key={f.value}
                      type="button"
                      onClick={() => { setPhotoFilter(f.value); clearOutput(); }}
                      className={[
                        'rounded-lg border px-2.5 py-1 text-xs font-semibold transition-all',
                        photoFilter === f.value
                          ? 'border-indigo-300 bg-indigo-50 text-indigo-700'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50',
                      ].join(' ')}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {settingsTab === 'text' && (
            <div className="flex flex-col gap-3">
              {/* Overlay list */}
              <div className="flex items-start gap-2">
                <div className="flex-1 flex flex-col gap-1.5">
                  {overlays.length === 0 && (
                    <p className="text-[11px] text-slate-400">No text overlays yet. Add one to annotate your collage.</p>
                  )}
                  {overlays.map((o) => (
                    <div
                      key={o.id}
                      onClick={() => setSelectedOverlayId(o.id === selectedOverlayId ? null : o.id)}
                      className={[
                        'flex items-center gap-2 rounded-lg border px-2.5 py-1.5 cursor-pointer transition-all',
                        selectedOverlayId === o.id ? 'border-indigo-300 bg-indigo-50' : 'border-slate-200 bg-white hover:border-slate-300',
                      ].join(' ')}
                    >
                      <Type className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                      <span className="flex-1 text-xs truncate text-slate-700" style={{ fontFamily: getFontCss(o.font) }}>
                        {o.text || 'Empty text'}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); removeOverlay(o.id); }}
                        className="text-slate-300 hover:text-red-500 transition p-0.5 rounded"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={addOverlay}
                  className="flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-600 hover:bg-indigo-100 transition shrink-0"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add
                </button>
              </div>

              {/* Selected overlay editor */}
              {selectedOverlay && (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4 border-t border-slate-100 pt-3">
                  {/* Text */}
                  <div className="col-span-2 sm:col-span-3 lg:col-span-4 flex flex-col gap-1">
                    <label className="tv-label">Text</label>
                    <input
                      type="text"
                      value={selectedOverlay.text}
                      onChange={(e) => updateOverlay(selectedOverlay.id, { text: e.target.value })}
                      className="tv-input"
                      placeholder="Your text here"
                    />
                  </div>
                  {/* Font */}
                  <div className="flex flex-col gap-1">
                    <label className="tv-label">Font</label>
                    <select value={selectedOverlay.font} onChange={(e) => updateOverlay(selectedOverlay.id, { font: e.target.value })} className="tv-input">
                      {FONTS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
                    </select>
                  </div>
                  {/* Color */}
                  <div className="flex flex-col gap-1">
                    <label className="tv-label">Text color</label>
                    <input type="color" value={selectedOverlay.color} onChange={(e) => updateOverlay(selectedOverlay.id, { color: e.target.value })} className="tv-input h-[38px] cursor-pointer p-1" />
                  </div>
                  {/* Size */}
                  <div className="col-span-2 flex flex-col gap-1">
                    <SliderField label={`Size`} value={selectedOverlay.size} min={10} max={100} unit="px" onChange={(v) => updateOverlay(selectedOverlay.id, { size: v })} />
                  </div>
                  {/* Position X */}
                  <div className="col-span-2 flex flex-col gap-1">
                    <SliderField label="Position X" value={selectedOverlay.x} min={0} max={100} unit="%" onChange={(v) => updateOverlay(selectedOverlay.id, { x: v })} />
                  </div>
                  {/* Position Y */}
                  <div className="col-span-2 flex flex-col gap-1">
                    <SliderField label="Position Y" value={selectedOverlay.y} min={0} max={100} unit="%" onChange={(v) => updateOverlay(selectedOverlay.id, { y: v })} />
                  </div>
                  {/* BG color */}
                  <div className="flex flex-col gap-1">
                    <label className="tv-label">BG color</label>
                    <input type="color" value={selectedOverlay.bgColor} onChange={(e) => updateOverlay(selectedOverlay.id, { bgColor: e.target.value })} className="tv-input h-[38px] cursor-pointer p-1" />
                  </div>
                  {/* BG opacity */}
                  <div className="col-span-2 flex flex-col gap-1">
                    <SliderField label="BG opacity" value={selectedOverlay.bgOpacity} min={0} max={1} step={0.05} unit="" onChange={(v) => updateOverlay(selectedOverlay.id, { bgOpacity: v })} />
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {status && (
          <div className="px-3 pb-3">
            <StatusBadge type={status.type}>{status.message}</StatusBadge>
          </div>
        )}
      </div>

      {/* ── Editor / Preview panel ── */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-col sm:flex-row" style={{ minHeight: '420px' }}>

          {/* Sidebar */}
          <div className="flex w-full sm:w-44 shrink-0 flex-col border-b sm:border-b-0 sm:border-r border-slate-100">
            <div className="flex items-center justify-between px-3 py-2 border-b border-slate-100 bg-slate-50/60">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Photos</span>
              <div className="flex items-center gap-1.5">
                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
                  {photos.filter(Boolean).length}
                </span>
                <label className="flex h-5 w-5 cursor-pointer items-center justify-center rounded bg-indigo-50 text-indigo-600 hover:bg-indigo-100 transition" title="Add photos">
                  <Plus className="h-3 w-3" />
                  <input type="file" accept={ACCEPTED_INPUT} multiple className="sr-only" onChange={(e) => { if (e.target.files) onFiles(Array.from(e.target.files)); e.target.value = ''; }} />
                </label>
              </div>
            </div>

            <ul className="flex-1 overflow-y-auto p-1.5 space-y-1">
              {photos.map((photo, idx) => {
                if (!photo) return null;
                return (
                  <li
                    key={photo.id}
                    draggable
                    onDragStart={() => { setSbDragIdx(idx); setDragSidebarIdx(idx); }}
                    onDragOver={(e) => { e.preventDefault(); setSbDropIdx(idx); }}
                    onDrop={(e) => {
                      e.preventDefault();
                      if (sbDragIdx !== null) reorderSidebar(sbDragIdx, idx);
                      setSbDragIdx(null); setSbDropIdx(null); setDragSidebarIdx(null);
                    }}
                    onDragEnd={() => { setSbDragIdx(null); setSbDropIdx(null); setDragSidebarIdx(null); }}
                    className={[
                      'group flex items-center gap-2 rounded-lg border p-1.5 cursor-grab transition-all',
                      sbDragIdx === idx ? 'border-indigo-200 bg-indigo-50 opacity-50' : 'border-transparent hover:border-slate-200 hover:bg-slate-50',
                      sbDropIdx === idx && sbDragIdx !== idx ? 'border-indigo-300 bg-indigo-50/60' : '',
                    ].join(' ')}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={photo.src} alt={photo.file.name} className="h-7 w-7 shrink-0 rounded object-cover" />
                    <span className="min-w-0 flex-1 truncate text-[10px] text-slate-600">{photo.file.name}</span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setPhotos((prev) => { const next = [...prev]; next.splice(idx, 1); return next; });
                        clearOutput();
                      }}
                      className="opacity-0 group-hover:opacity-100 shrink-0 text-slate-300 hover:text-red-500 transition p-0.5 rounded"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </li>
                );
              })}
            </ul>

            <label className="m-2 flex cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-slate-200 py-2.5 transition hover:border-indigo-300 hover:bg-indigo-50/50"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => { e.preventDefault(); const files = Array.from(e.dataTransfer.files); if (files.length) onFiles(files); }}
            >
              <ImageIcon className="h-3.5 w-3.5 text-slate-300" />
              <span className="text-[9px] text-slate-400">Add more</span>
              <input type="file" accept={ACCEPTED_INPUT} multiple className="sr-only" onChange={(e) => { if (e.target.files) onFiles(Array.from(e.target.files)); e.target.value = ''; }} />
            </label>
          </div>

          {/* Canvas / Preview area */}
          <div className="flex flex-1 flex-col bg-slate-50 min-w-0">
            {/* Tab strip */}
            <div className="flex items-center justify-between border-b border-slate-100 bg-white px-3 py-2">
              <div className="flex gap-0.5 bg-slate-100 p-0.5 rounded-lg">
                <button
                  type="button"
                  onClick={() => setActiveTab('editor')}
                  className={[
                    'px-3 py-1 text-xs font-semibold rounded-md transition-all',
                    activeTab === 'editor' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700',
                  ].join(' ')}
                >
                  Editor
                </button>
                <button
                  type="button"
                  onClick={() => { if (outputBlob) setActiveTab('preview'); }}
                  disabled={!outputBlob}
                  className={[
                    'px-3 py-1 text-xs font-semibold rounded-md transition-all',
                    activeTab === 'preview' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 disabled:opacity-40 hover:enabled:text-slate-700',
                  ].join(' ')}
                >
                  Preview
                </button>
              </div>
              {outputBlob && activeTab === 'preview' && (
                <button
                  type="button"
                  onClick={downloadOutput}
                  className="flex items-center gap-1.5 px-3 py-1 text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download
                </button>
              )}
            </div>

            {/* Content */}
            <div
              ref={canvasAreaRef}
              className="flex-1 flex items-start justify-center overflow-auto p-5"
              style={{ background: 'repeating-conic-gradient(#f1f5f9 0% 25%, transparent 0% 50%) 0 0 / 14px 14px' }}
            >
              {activeTab === 'editor' ? (
                <div
                  className="collage-grid-container relative shadow-sm"
                  style={{
                    display: 'grid',
                    gridTemplateColumns: colWidths.map((w) => `${w}fr`).join(' '),
                    gridTemplateRows: rowHeights.map((h) => `${h}fr`).join(' '),
                    gap: `${gap}px`,
                    background: bgColor,
                    padding: `${outerPadding}px`,
                    width: gridDimensions ? `${gridDimensions.w}px` : `${cols * cellPx + (cols - 1) * gap + 2 * outerPadding}px`,
                    height: gridDimensions ? `${gridDimensions.h}px` : `${rows * cellPx + (rows - 1) * gap + 2 * outerPadding}px`,
                    borderRadius: '8px',
                  }}
                >
                  {Array.from({ length: totalSlots }, (_, slotIdx) => {
                    const photo = photos[slotIdx] ?? null;
                    const placement = placements[slotIdx];
                    if (!placement) return null;
                    const { r, c, colSpan, rowSpan } = placement;
                    const isDragOver = dropTargetIdx === slotIdx;
                    const isBeingDragged = dragCanvasIdx === slotIdx;

                    return (
                      <div
                        key={slotIdx}
                        draggable={!!photo}
                        onDragStart={() => setDragCanvasIdx(slotIdx)}
                        onDragEnd={() => { setDragCanvasIdx(null); setDropTargetIdx(null); }}
                        onDragOver={(e) => { e.preventDefault(); setDropTargetIdx(slotIdx); }}
                        onDragLeave={() => { if (dropTargetIdx === slotIdx) setDropTargetIdx(null); }}
                        onDrop={(e) => handleCellDrop(e, slotIdx)}
                        className={[
                          'group relative overflow-hidden transition-all',
                          photo ? 'cursor-grab' : 'cursor-default',
                          isBeingDragged ? 'opacity-40 ring-2 ring-indigo-400' : '',
                          isDragOver ? 'ring-2 ring-indigo-500' : '',
                        ].join(' ')}
                        style={{
                          gridColumn: `${c + 1} / span ${colSpan}`,
                          gridRow: `${r + 1} / span ${rowSpan}`,
                          background: photo ? undefined : 'rgba(148,163,184,0.07)',
                          borderRadius: `${cornerRadius}px`,
                          border: photo ? undefined : '1.5px dashed rgba(148,163,184,0.3)',
                        }}
                      >
                        {photo ? (
                          <>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={photo.src}
                              alt={photo.file.name}
                              className="h-full w-full object-cover select-none pointer-events-none"
                              draggable={false}
                              style={{ filter: FILTERS.find((f) => f.value === photoFilter)?.css || 'none' }}
                            />
                            {/* Remove btn */}
                            <button
                              type="button"
                              onClick={(e) => { e.stopPropagation(); removeFromSlot(slotIdx); }}
                              className="absolute right-1.5 top-1.5 z-10 flex h-5 w-5 items-center justify-center rounded-full bg-black/60 text-white hover:bg-red-600 shadow transition opacity-0 group-hover:opacity-100"
                              title="Remove photo"
                            >
                              <X className="h-3 w-3" />
                            </button>
                            {/* Slot badge */}
                            <span className="absolute left-1.5 top-1.5 rounded bg-black/30 px-1 py-0.5 text-[9px] font-semibold text-white opacity-0 transition group-hover:opacity-100">
                              {slotIdx + 1}
                            </span>
                          </>
                        ) : (
                          <label
                            className="flex h-full w-full cursor-pointer flex-col items-center justify-center gap-0.5 hover:bg-indigo-50/40 transition"
                            style={{ borderRadius: `${cornerRadius}px` }}
                          >
                            <LayoutGrid className="h-4 w-4 text-slate-300 group-hover:text-indigo-300 transition" />
                            <span className="text-[9px] text-slate-300">Slot {slotIdx + 1}</span>
                            <input
                              type="file"
                              accept={ACCEPTED_INPUT}
                              className="sr-only"
                              onChange={async (e) => {
                                if (e.target.files && e.target.files.length > 0) {
                                  try {
                                    const file = e.target.files[0];
                                    const src = await fileToDataUrl(file);
                                    setPhotos((prev) => {
                                      const next = [...prev];
                                      while (next.length <= slotIdx) next.push(undefined as any);
                                      next[slotIdx] = { id: `${Date.now()}-${file.name}`, file, src };
                                      while (next.length > 0 && !next[next.length - 1]) next.pop();
                                      return next;
                                    });
                                    clearOutput();
                                  } catch (err) {
                                    setStatus(errorStatus(err instanceof Error ? err.message : 'Could not load image.'));
                                  }
                                }
                              }}
                            />
                          </label>
                        )}

                        {/* Corner resize handle */}
                        {((c + colSpan < cols) || (r + rowSpan < rows)) && (
                          <div
                            className="absolute bottom-1 right-1 z-30 h-4 w-4 cursor-se-resize rounded bg-white/80 shadow border border-slate-200 flex items-center justify-center opacity-0 group-hover:opacity-100 transition"
                            onMouseDown={(e) => startCornerResize(e, c + colSpan - 1, r + rowSpan - 1)}
                            onTouchStart={(e) => startCornerResize(e, c + colSpan - 1, r + rowSpan - 1)}
                            title="Drag to resize"
                          >
                            <svg className="h-2.5 w-2.5 text-slate-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                              <line x1="21" y1="21" x2="9" y2="9" />
                              <line x1="21" y1="15" x2="15" y2="21" />
                              <line x1="21" y1="9" x2="9" y2="21" />
                            </svg>
                          </div>
                        )}
                      </div>
                    );
                  })}

                  {/* Text overlay previews */}
                  {overlays.map((overlay) => overlay.text.trim() ? (
                    <div
                      key={overlay.id}
                      className="absolute pointer-events-none select-none z-20 flex items-center justify-center font-bold"
                      style={{
                        left: `${overlay.x}%`,
                        top: `${overlay.y}%`,
                        transform: 'translate(-50%, -50%)',
                        fontFamily: getFontCss(overlay.font),
                        fontSize: `${overlay.size * previewScaleFactor}px`,
                        color: overlay.color,
                        lineHeight: 1,
                        textShadow: `rgba(0,0,0,0.4) ${2 * previewScaleFactor}px ${2 * previewScaleFactor}px ${3 * previewScaleFactor}px`,
                        backgroundColor: overlay.bgOpacity > 0 ? `rgba(${hexToRgb(overlay.bgColor)}, ${overlay.bgOpacity})` : 'transparent',
                        padding: overlay.bgOpacity > 0 ? `${8 * previewScaleFactor}px ${16 * previewScaleFactor}px` : undefined,
                        borderRadius: overlay.bgOpacity > 0 ? `${8 * previewScaleFactor}px` : undefined,
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {overlay.text}
                    </div>
                  ) : null)}
                </div>
              ) : (
                outputSrc && (
                  <div className="flex flex-col items-center gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={outputSrc}
                      alt="Collage preview"
                      className="max-h-[460px] rounded-lg shadow-md border border-slate-200 object-contain"
                    />
                    <p className="text-[10px] text-slate-400 tabular-nums">
                      {outputSize ? `${outputSize.w * 2} × ${outputSize.h * 2} px` : ''} · {outputBlob ? formatBytes(outputBlob.size) : ''}
                    </p>
                  </div>
                )
              )}
            </div>

            {/* Status bar */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-0.5 border-t border-slate-100 bg-white px-4 py-2">
              <span className="text-[10px] text-slate-500 tabular-nums">{filledSlots}/{totalSlots} filled</span>
              <span className="text-[10px] text-slate-400">·</span>
              <span className="text-[10px] text-slate-500">{rows}×{cols} grid</span>
              {outputSize && (
                <>
                  <span className="text-[10px] text-slate-400">·</span>
                  <span className="text-[10px] text-slate-500 tabular-nums">{outputSize.w * 2}×{outputSize.h * 2}px export</span>
                </>
              )}
              {totalInputBytes > 0 && (
                <>
                  <span className="text-[10px] text-slate-400">·</span>
                  <span className="text-[10px] text-slate-500">{formatBytes(totalInputBytes)} in</span>
                </>
              )}
              {outputBlob && (
                <>
                  <span className="text-[10px] text-slate-400">·</span>
                  <span className="text-[10px] text-emerald-600 font-medium">{formatBytes(outputBlob.size)} out</span>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Hint */}
      <p className="text-center text-[11px] text-slate-400">
        Drag to swap slots · Drag corner handle to resize · Click empty slot to add photo
      </p>
    </div>
  );
}
