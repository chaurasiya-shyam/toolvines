'use client';

/* eslint-disable react-hooks/set-state-in-effect */

import { ArrowLeftRight, ChevronDown, Download, Files, ImageIcon, RotateCcw, Sparkles } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { Tool } from '@/lib/catalog';
import { ActionBtn } from '@/components/tools/shared/ActionBtn';
import { DropZone } from '@/components/tools/shared/DropZone';
import { PreviewPanel } from '@/components/tools/shared/PreviewPanel';
import { ResultsSummaryCard } from '@/components/tools/shared/ResultsSummaryCard';
import { StatRow } from '@/components/tools/shared/StatRow';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';
import { useImageProcessor } from '@/lib/hooks/useImageProcessor';
import { formatBytes, triggerDownload } from '@/lib/tool-utils';
import type { ToolAssistantSuggestion, ToolResultSummary } from '@/lib/tool-types';
import { errorStatus, infoStatus, successStatus, type UiStatus } from '@/lib/ui-status';
import { clampInteger, sanitizeDownloadFilename } from '@/lib/validation';

type ConverterMode = 'auto' | 'to-png' | 'to-jpg';
type BackgroundMode = 'white' | 'black' | 'custom';
type RatioMode = 'original' | '1:1' | '4:3' | '16:9' | 'custom';
type ItemStatus = 'pending' | 'processing' | 'done' | 'error';

type BatchItem = {
  id: string;
  file: File;
  src: string;
  width: number;
  height: number;
  inputFormat: 'jpg' | 'png';
  outputFormat: 'jpg' | 'png' | null;
  outputBlob: Blob | null;
  outputDataUrl: string;
  outputSize: number;
  outputWidth: number;
  outputHeight: number;
  status: ItemStatus;
  message?: string;
};

type Props = {
  tool: Tool;
  workflowConfig?: ToolAssistantSuggestion | null;
  onResultChange?: (result: ToolResultSummary | null) => void;
};

const ACCEPTED_INPUT = 'image/jpeg,image/png';
const MAX_SIZE_PRESETS_KB = [50, 100, 200, 500, 1024] as const;

function detectInputFormat(file: File): 'jpg' | 'png' | null {
  const mime = file.type.toLowerCase();
  if (mime === 'image/png') {
    return 'png';
  }

  if (mime === 'image/jpeg') {
    return 'jpg';
  }

  const lowered = file.name.toLowerCase();
  if (lowered.endsWith('.png')) {
    return 'png';
  }

  if (lowered.endsWith('.jpg') || lowered.endsWith('.jpeg')) {
    return 'jpg';
  }

  return null;
}

function resolveOutputFormat(input: 'jpg' | 'png', mode: ConverterMode): 'jpg' | 'png' {
  if (mode === 'to-png') {
    return 'png';
  }

  if (mode === 'to-jpg') {
    return 'jpg';
  }

  return input === 'jpg' ? 'png' : 'jpg';
}

function parseHexColor(raw: string): string | null {
  const value = raw.trim();
  if (!/^#[0-9a-fA-F]{6}$/.test(value)) {
    return null;
  }

  return value;
}

function getBackgroundColor(mode: BackgroundMode, customColor: string): string {
  if (mode === 'black') {
    return '#000000';
  }

  if (mode === 'custom') {
    return parseHexColor(customColor) ?? '#FFFFFF';
  }

  return '#FFFFFF';
}

function getInputLabel(format: 'jpg' | 'png') {
  return format === 'jpg' ? 'JPG/JPEG' : 'PNG';
}

function getOutputLabel(format: 'jpg' | 'png') {
  return format === 'jpg' ? 'JPG' : 'PNG';
}

function createItemId(file: File, index: number) {
  return `${Date.now()}-${index}-${file.name}`;
}

function readImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Could not decode this image. Please try another file.'));
    image.src = src;
  });
}

function createOutputName(fileName: string, output: 'jpg' | 'png') {
  const base = fileName.replace(/\.[^.]+$/, '');
  const extension = output === 'jpg' ? 'jpg' : 'png';
  return sanitizeDownloadFilename(`${base}-converted.${extension}`, `converted.${extension}`);
}

async function toDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('Could not prepare output preview.'));
    reader.readAsDataURL(blob);
  });
}

async function canvasToBlob(canvas: HTMLCanvasElement, mimeType: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('Could not generate converted output.'));
        return;
      }

      resolve(blob);
    }, mimeType, quality);
  });
}

function parseOptionalKb(value: string, label: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }

  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    throw new Error(`${label} must be a positive number.`);
  }

  return parsed;
}

function parseDimension(value: string, label: string): number {
  const trimmed = value.trim();
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed < 1 || !Number.isInteger(parsed)) {
    throw new Error(`${label} must be a whole number greater than 0.`);
  }

  return parsed;
}

function parseOptionalDimension(value: string, label: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }

  return parseDimension(trimmed, label);
}

function parseRatio(mode: RatioMode, custom: string): number | null {
  if (mode === 'original') {
    return null;
  }

  if (mode === '1:1') {
    return 1;
  }

  if (mode === '4:3') {
    return 4 / 3;
  }

  if (mode === '16:9') {
    return 16 / 9;
  }

  const match = custom.trim().match(/^(\d+)\s*:\s*(\d+)$/);
  if (!match) {
    throw new Error('Custom aspect ratio must use format like 3:2 or 16:9.');
  }

  const widthPart = Number(match[1]);
  const heightPart = Number(match[2]);
  if (widthPart <= 0 || heightPart <= 0) {
    throw new Error('Custom aspect ratio values must be greater than zero.');
  }

  return widthPart / heightPart;
}

function computeOutputSize(
  sourceWidth: number,
  sourceHeight: number,
  options: {
    resizeEnabled: boolean;
    maxWidth: string;
    maxHeight: string;
    lockAspect: boolean;
    ratioMode: RatioMode;
    customRatio: string;
  },
): { width: number; height: number } {
  if (!options.resizeEnabled) {
    return { width: sourceWidth, height: sourceHeight };
  }

  const maxWidth = parseOptionalDimension(options.maxWidth, 'Max width');
  const maxHeight = parseOptionalDimension(options.maxHeight, 'Max height');
  const ratio = parseRatio(options.ratioMode, options.customRatio);

  if (!ratio && maxWidth === null && maxHeight === null) {
    return { width: sourceWidth, height: sourceHeight };
  }

  if (ratio) {
    if (maxWidth === null || maxHeight === null) {
      throw new Error('For ratio resize, provide both max width and max height.');
    }

    let width = maxWidth;
    let height = Math.round(width / ratio);

    if (height > maxHeight) {
      height = maxHeight;
      width = Math.round(height * ratio);
    }

    return {
      width: Math.max(1, width),
      height: Math.max(1, height),
    };
  }

  const widthLimit = maxWidth ?? sourceWidth;
  const heightLimit = maxHeight ?? sourceHeight;

  if (options.lockAspect) {
    const scale = Math.min(widthLimit / sourceWidth, heightLimit / sourceHeight, 1);
    return {
      width: Math.max(1, Math.round(sourceWidth * scale)),
      height: Math.max(1, Math.round(sourceHeight * scale)),
    };
  }

  return {
    width: Math.min(sourceWidth, widthLimit),
    height: Math.min(sourceHeight, heightLimit),
  };
}

export default function JpgPngConverter({ tool, workflowConfig, onResultChange }: Props) {
  const { readFile, clearError, error: processorError } = useImageProcessor();
  const [items, setItems] = useState<BatchItem[]>([]);
  const [activeId, setActiveId] = useState('');
  const [converterMode, setConverterMode] = useState<ConverterMode>(() => {
    if (workflowConfig?.format === 'png') {
      return 'to-png';
    }

    if (workflowConfig?.format === 'jpeg') {
      return 'to-jpg';
    }

    return 'auto';
  });
  const [quality, setQuality] = useState(clampInteger(workflowConfig?.quality ?? 92, 5, 100, 92));
  const [backgroundMode, setBackgroundMode] = useState<BackgroundMode>('white');
  const [customBackground, setCustomBackground] = useState('#FFFFFF');
  const [maxOutputKb, setMaxOutputKb] = useState('');
  const [resizeEnabled, setResizeEnabled] = useState(false);
  const [maxWidthInput, setMaxWidthInput] = useState('');
  const [maxHeightInput, setMaxHeightInput] = useState('');
  const [lockAspect, setLockAspect] = useState(true);
  const [ratioMode, setRatioMode] = useState<RatioMode>('original');
  const [customRatio, setCustomRatio] = useState('');
  const [status, setStatus] = useState<UiStatus>(null);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!workflowConfig) return;
    const { format, quality: q, maxKb, width, height } = workflowConfig;
    if (format === 'png') {
      setConverterMode('to-png');
    } else if (format === 'jpeg') {
      setConverterMode('to-jpg');
    }
    if (q) setQuality(clampInteger(q, 5, 100, 92));
    if (maxKb) setMaxOutputKb(String(maxKb));
    if (width || height) {
      setResizeEnabled(true);
      if (width) setMaxWidthInput(String(width));
      if (height) setMaxHeightInput(String(height));
    }
  }, [workflowConfig]);

  const activeItem = useMemo(() => items.find((item) => item.id === activeId) ?? null, [activeId, items]);
  const doneItems = useMemo(() => items.filter((item) => item.status === 'done' && item.outputBlob), [items]);

  const totalInputBytes = useMemo(() => items.reduce((sum, item) => sum + item.file.size, 0), [items]);
  const totalOutputBytes = useMemo(() => doneItems.reduce((sum, item) => sum + item.outputSize, 0), [doneItems]);
  const percentSaved = totalInputBytes > 0 && totalOutputBytes > 0 ? ((totalInputBytes - totalOutputBytes) / totalInputBytes) * 100 : 0;

  async function onFiles(files: File[]) {
    if (!files.length) {
      return;
    }

    try {
      clearError();
      setStatus(null);

      const prepared = await Promise.all(
        files.map(async (file, index) => {
          const format = detectInputFormat(file);
          if (!format) {
            throw new Error(`Unsupported file format: ${file.name}. Please upload JPG or PNG files only.`);
          }

          const image = await readFile(file);
          return {
            id: createItemId(file, index),
            file,
            src: image.src,
            width: image.width,
            height: image.height,
            inputFormat: format,
            outputFormat: null,
            outputBlob: null,
            outputDataUrl: '',
            outputSize: 0,
            outputWidth: image.width,
            outputHeight: image.height,
            status: 'pending' as ItemStatus,
          };
        }),
      );
      
      setItems((prev) => [...prev, ...prepared]);
      setActiveId(prepared[0]?.id ?? '');
      setStatus(infoStatus(`${prepared.length} image(s) ready for conversion.`));
      onResultChange?.(null);
    } catch (caughtError) {
      const message = caughtError instanceof Error ? caughtError.message : 'Could not process uploaded files.';
      setStatus(errorStatus(message));
      setItems([]);
      setActiveId('');
      onResultChange?.(null);
    }
  }

  async function convertOne(item: BatchItem) {
    const outputFormat = resolveOutputFormat(item.inputFormat, converterMode);
    const image = await readImageElement(item.src);
    const maxKb = maxOutputKb.trim() ? parseOptionalKb(maxOutputKb, 'Max output size') : null;

    const dimensions = computeOutputSize(image.width, image.height, {
      resizeEnabled,
      maxWidth: maxWidthInput,
      maxHeight: maxHeightInput,
      lockAspect,
      ratioMode,
      customRatio,
    });

    const canvas = document.createElement('canvas');
    canvas.width = dimensions.width;
    canvas.height = dimensions.height;

    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Canvas context not available.');
    }

    if (outputFormat === 'jpg') {
      context.fillStyle = getBackgroundColor(backgroundMode, customBackground);
      context.fillRect(0, 0, canvas.width, canvas.height);
    }

    context.drawImage(image, 0, 0, canvas.width, canvas.height);

    const mimeType = outputFormat === 'jpg' ? 'image/jpeg' : 'image/png';
    const qualityValue = outputFormat === 'jpg' ? quality / 100 : undefined;
    let outputBlob = await canvasToBlob(canvas, mimeType, qualityValue);

    if (outputFormat === 'jpg' && maxKb !== null && outputBlob.size > maxKb * 1024) {
      let bestBlob = outputBlob;
      for (let nextQuality = Math.max(0.1, qualityValue ?? 0.92); nextQuality >= 0.1; nextQuality -= 0.05) {
        const candidate = await canvasToBlob(canvas, mimeType, Number(nextQuality.toFixed(2)));
        if (candidate.size < bestBlob.size) {
          bestBlob = candidate;
        }
        if (candidate.size <= maxKb * 1024) {
          bestBlob = candidate;
          break;
        }
      }
      outputBlob = bestBlob;
    }

    const outputSizeKb = outputBlob.size / 1024;
    const sizeWarnings: string[] = [];

    if (maxKb !== null && outputSizeKb > maxKb) {
      sizeWarnings.push(`Output is ${outputSizeKb.toFixed(1)}KB, above targeted maximum of ${maxKb}KB.`);
    }

    const baseMessage =
      outputFormat === 'jpg'
        ? `Converted PNG/JPG to JPG with ${backgroundMode === 'custom' ? 'custom' : backgroundMode} background.`
        : 'Converted JPG/PNG to PNG while preserving dimensions and resolution.';

    return {
      outputFormat,
      outputBlob,
      outputDataUrl: await toDataUrl(outputBlob),
      outputSize: outputBlob.size,
      outputWidth: dimensions.width,
      outputHeight: dimensions.height,
      message: sizeWarnings.length ? `${baseMessage} ${sizeWarnings.join(' ')}` : baseMessage,
    };
  }

  async function convertAll() {
    if (!items.length) {
      setStatus(errorStatus('Upload at least one JPG or PNG file before converting.'));
      return;
    }

    if (backgroundMode === 'custom' && !parseHexColor(customBackground)) {
      setStatus(errorStatus('Custom background color must be a valid hex value like #FFFFFF.'));
      return;
    }

    setRunning(true);
    setStatus(null);
    const next = [...items];

    try {
      for (let index = 0; index < next.length; index += 1) {
        next[index] = { ...next[index], status: 'processing', message: 'Converting...' };
        setItems([...next]);

        try {
          const converted = await convertOne(next[index]);
          next[index] = {
            ...next[index],
            outputFormat: converted.outputFormat,
            outputBlob: converted.outputBlob,
            outputDataUrl: converted.outputDataUrl,
            outputSize: converted.outputSize,
            outputWidth: converted.outputWidth,
            outputHeight: converted.outputHeight,
            status: 'done',
            message: converted.message,
          };
        } catch (caughtError) {
          const message = caughtError instanceof Error ? caughtError.message : 'Conversion failed for this file.';
          next[index] = { ...next[index], status: 'error', message };
        }

        setItems([...next]);
      }

      const successCount = next.filter((item) => item.status === 'done').length;
      if (!successCount) {
        setStatus(errorStatus('No files were converted. Please review file quality and settings.'));
      } else {
        setStatus(successStatus(`${successCount} file(s) converted successfully.`));
      }
    } finally {
      setRunning(false);
    }
  }

  function resetAll() {
    clearError();
    setItems([]);
    setActiveId('');
    setStatus(null);
    onResultChange?.(null);
  }


  function downloadOne(item: BatchItem) {
    if (!item.outputBlob || !item.outputFormat) {
      return;
    }

    triggerDownload(item.outputBlob, createOutputName(item.file.name, item.outputFormat));
  }

  async function downloadAll() {
    if (!doneItems.length) {
      return;
    }

    if (doneItems.length === 1) {
      downloadOne(doneItems[0]);
      return;
    }

    const JSZip = (await import('jszip')).default;
    const zip = new JSZip();
    doneItems.forEach((item) => {
      if (!item.outputBlob || !item.outputFormat) {
        return;
      }

      zip.file(createOutputName(item.file.name, item.outputFormat), item.outputBlob);
    });

    const zipBlob = await zip.generateAsync({ type: 'blob' });
    triggerDownload(zipBlob, sanitizeDownloadFilename(`${tool.id}-converted-images.zip`, 'converted-images.zip'));
  }

  useEffect(() => {
    if (!onResultChange) {
      return;
    }

    if (!doneItems.length) {
      onResultChange(null);
      return;
    }

    const modeLabel = converterMode === 'auto' ? 'Auto direction' : converterMode === 'to-png' ? 'Convert to PNG' : 'Convert to JPG';
    const targetLabel = converterMode === 'auto' ? 'JPG->PNG, PNG->JPG' : converterMode === 'to-png' ? 'All to PNG' : 'All to JPG';

    onResultChange({
      title: `${tool.name} output ready`,
      inputSizeBytes: totalInputBytes,
      outputSizeBytes: totalOutputBytes,
      percentSaved,
      outputFormat: converterMode === 'to-png' ? 'png' : converterMode === 'to-jpg' ? 'jpg' : 'mixed',
      modeLabel,
      targetLabel,
      statusLabel: `${doneItems.length}/${items.length} complete`,
      outputCount: doneItems.length,
    });
  }, [converterMode, doneItems, items.length, onResultChange, percentSaved, tool.name, totalInputBytes, totalOutputBytes]);

  return (
    <div className="min-w-0 w-full max-w-full">
      {!items.length ? (
        <DropZone
          accept={ACCEPTED_INPUT}
          multiple
          onFiles={onFiles}
          label="Drop JPG or PNG images to convert"
          sublabel="JPG ↔ PNG · Batch supported · 100% private, runs in your browser"
          icon={<ArrowLeftRight className="h-5 w-5" />}
        />
      ) : (
        <div className="grid min-w-0 gap-5 lg:grid-cols-[1fr_340px]">

          {/* ════ LEFT — previews ════ */}
          <div className="min-w-0 space-y-4 order-2 lg:order-1">

            {/* Thumbnail strip */}
            <div className="flex gap-2 overflow-x-auto pb-1">
              {items.map((item) => {
                const isActive = activeId === item.id;
                return (
                  <button key={item.id} type="button" onClick={() => setActiveId(item.id)}
                    className={`flex shrink-0 flex-col items-center gap-1.5 rounded-2xl border-2 p-2.5 w-[72px] transition-all ${
                      isActive ? 'border-indigo-400 bg-indigo-50 shadow-md shadow-indigo-100' : 'border-transparent bg-white hover:border-slate-200'
                    }`}
                  >
                    <div className="relative h-10 w-10 overflow-hidden rounded-xl border border-slate-100 bg-slate-50 shrink-0">
                      <img src={item.src} alt="" className="h-full w-full object-cover" />
                      {item.status === 'processing' && (
                        <div className="absolute inset-0 bg-indigo-600/60 flex items-center justify-center">
                          <div className="h-3 w-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        </div>
                      )}
                      {item.status === 'done' && (
                        <div className="absolute top-0 right-0 h-4 w-4 bg-emerald-500 rounded-bl-lg flex items-center justify-center">
                          <span className="text-white text-[8px] font-black">✓</span>
                        </div>
                      )}
                    </div>
                    <p className="w-full truncate text-[9px] font-semibold text-slate-600 leading-none">{item.file.name.replace(/\.[^.]+$/, '')}</p>
                    <span className={`text-[9px] font-bold px-1 py-0.5 rounded-full leading-none ${
                      item.status === 'done' ? 'bg-emerald-100 text-emerald-700'
                      : item.status === 'error' ? 'bg-red-100 text-red-600'
                      : item.status === 'processing' ? 'bg-indigo-100 text-indigo-600'
                      : 'bg-slate-100 text-slate-400'
                    }`}>
                      {item.status === 'done'
                        ? item.inputFormat.toUpperCase() + '→' + (item.outputFormat ?? '?').toUpperCase()
                        : item.status === 'error' ? 'Error'
                        : item.status === 'processing' ? '…' : 'Pending'}
                    </span>
                  </button>
                );
              })}
              <label className="flex shrink-0 flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-slate-200 cursor-pointer w-[72px] text-slate-400 hover:border-indigo-300 hover:text-indigo-400 transition-all bg-white">
                <span className="text-lg leading-none font-light">+</span>
                <span className="text-[9px] font-semibold">Add more</span>
                <input type="file" accept={ACCEPTED_INPUT} multiple className="sr-only"
                  onChange={(e) => e.target.files && onFiles(Array.from(e.target.files))} />
              </label>
            </div>

            {activeItem && (
              <>
                <div className="grid grid-cols-2 gap-3">
                  {/* BEFORE */}
                  <div className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                    <div className="flex items-center justify-between px-3 py-2 border-b border-slate-100">
                      <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Original</span>
                      <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">{getInputLabel(activeItem.inputFormat)}</span>
                    </div>
                    <PreviewPanel
                      title="Original"
                      src={activeItem.src}
                      alt="Original"
                      emptyLabel="Original"
                      onCrop={(croppedBlob, croppedDataUrl) => {
                        const croppedFile = new File([croppedBlob], activeItem.file.name, { type: croppedBlob.type });
                        const img = new Image();
                        img.onload = () => {
                          setItems((prev) =>
                            prev.map((item) =>
                              item.id === activeItem.id
                                ? {
                                    ...item,
                                    file: croppedFile,
                                    src: croppedDataUrl,
                                    width: img.width,
                                    height: img.height,
                                    outputBlob: null,
                                    outputDataUrl: '',
                                    outputSize: 0,
                                    status: 'pending',
                                    message: undefined,
                                  }
                                : item
                            )
                          );
                        };
                        img.src = croppedDataUrl;
                      }}
                    />
                    <div className="px-3 py-2.5 space-y-1 border-t border-slate-50">
                      <StatRow label="Size" value={formatBytes(activeItem.file.size)} />
                      <StatRow label="Dimensions" value={`${activeItem.width} × ${activeItem.height}px`} />
                    </div>
                  </div>

                  {/* AFTER */}
                  <div className={`min-w-0 overflow-hidden rounded-2xl border shadow-sm transition-all ${
                    activeItem.status === 'done' ? 'border-emerald-200 bg-emerald-50/30' : 'border-slate-200 bg-white'
                  }`}>
                    <div className="flex items-center justify-between px-3 py-2 border-b border-slate-100">
                      <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Converted</span>
                      {activeItem.outputFormat
                        ? <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded">{getOutputLabel(activeItem.outputFormat)}</span>
                        : <span className="text-[10px] text-slate-400 italic">not yet</span>}
                    </div>
                    {activeItem.outputDataUrl ? (
                      <>
                        <PreviewPanel title="Converted" src={activeItem.outputDataUrl} alt="Converted" emptyLabel="" />
                        <div className="px-3 py-2.5 space-y-1 border-t border-slate-50">
                          <StatRow label="Size" value={formatBytes(activeItem.outputSize)} highlight />
                          <StatRow label="Dimensions" value={`${activeItem.outputWidth} × ${activeItem.outputHeight}px`} />
                        </div>
                      </>
                    ) : (
                      <div className="flex flex-col items-center justify-center py-10 text-center px-4">
                        {activeItem.status === 'processing' ? (
                          <>
                            <div className="h-8 w-8 rounded-full border-[3px] border-indigo-200 border-t-indigo-600 animate-spin mb-3" />
                            <p className="text-xs font-semibold text-indigo-600">Converting…</p>
                          </>
                        ) : (
                          <>
                            <div className="h-12 w-12 rounded-full bg-slate-100 flex items-center justify-center mb-3">
                              <ArrowLeftRight className="h-5 w-5 text-slate-300" />
                            </div>
                            <p className="text-xs font-semibold text-slate-400">Press <span className="text-indigo-600">Convert</span> to preview</p>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Result bar */}
                {activeItem.status === 'done' && activeItem.outputBlob && (
                  <div className="rounded-2xl border border-emerald-200 bg-gradient-to-r from-emerald-50 to-teal-50 p-4 shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div className="flex items-center gap-6 flex-wrap">
                        <div className="text-center">
                          <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide mb-0.5">Input</p>
                          <p className="text-base font-black text-slate-700">{getInputLabel(activeItem.inputFormat)}</p>
                        </div>
                        <div className="text-slate-300 font-light text-xl">→</div>
                        <div className="text-center">
                          <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide mb-0.5">Output</p>
                          <p className="text-base font-black text-emerald-600">{activeItem.outputFormat ? getOutputLabel(activeItem.outputFormat) : '—'}</p>
                        </div>
                        <div className="text-center">
                          <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide mb-0.5">Size</p>
                          <p className="text-base font-black text-slate-700 tabular-nums">{formatBytes(activeItem.outputSize)}</p>
                        </div>
                      </div>
                      <button type="button" onClick={() => downloadOne(activeItem)}
                        className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white shadow-md shadow-emerald-200 hover:bg-emerald-700 active:scale-95 transition-all"
                      >
                        <Download className="h-4 w-4" /> Download
                      </button>
                    </div>
                    {activeItem.message && (
                      <p className="mt-2.5 flex items-center gap-1.5 text-[11px] text-emerald-700">
                        <Sparkles className="h-3 w-3 shrink-0" />{activeItem.message}
                      </p>
                    )}
                  </div>
                )}
                {activeItem.status === 'error' && activeItem.message && <StatusBadge type="error">{activeItem.message}</StatusBadge>}
              </>
            )}

            {items.length > 1 && doneItems.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3">
                <div className="text-sm text-slate-600">
                  <span className="font-black text-emerald-600">{doneItems.length}</span><span className="text-slate-400"> / {items.length} converted</span>
                </div>
                <button type="button" onClick={downloadAll} disabled={!doneItems.length}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:border-indigo-300 hover:text-indigo-700 transition-all disabled:opacity-40"
                >
                  <Download className="h-3.5 w-3.5" />{doneItems.length > 1 ? `Download ZIP (${doneItems.length})` : 'Download Output'}
                </button>
              </div>
            )}

            {status && <StatusBadge type={status.type}>{status.message}</StatusBadge>}
            {processorError && !status && <StatusBadge type="error">{processorError}</StatusBadge>}
          </div>

          {/* ════ RIGHT — Sticky sidebar ════ */}
          <div className="order-1 lg:order-2 lg:sticky lg:top-6 lg:self-start space-y-3">

            {/* Conversion Direction */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-2.5">
              <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block">Conversion Direction</label>
              <div className="space-y-1.5">
                {([
                  { value: 'auto' as const, label: 'Auto (JPG ↔ PNG)', desc: 'Detects input and flips format' },
                  { value: 'to-png' as const, label: 'Force → PNG', desc: 'All files output as PNG (lossless)' },
                  { value: 'to-jpg' as const, label: 'Force → JPG', desc: 'All files output as JPG (smaller)' },
                ]).map((opt) => (
                  <button key={opt.value} type="button" onClick={() => setConverterMode(opt.value)}
                    className={`w-full flex items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-all ${
                      converterMode === opt.value ? 'border-indigo-400 bg-indigo-50' : 'border-slate-200 bg-slate-50 hover:border-slate-300 hover:bg-white'
                    }`}
                  >
                    <div className={`h-3.5 w-3.5 rounded-full border-2 shrink-0 flex items-center justify-center ${
                      converterMode === opt.value ? 'border-indigo-600 bg-indigo-600' : 'border-slate-300 bg-white'
                    }`}>
                      {converterMode === opt.value && <div className="h-1.5 w-1.5 rounded-full bg-white" />}
                    </div>
                    <div className="min-w-0">
                      <p className={`text-xs font-bold leading-tight ${converterMode === opt.value ? 'text-indigo-700' : 'text-slate-700'}`}>{opt.label}</p>
                      <p className="text-[10px] text-slate-400 leading-tight mt-0.5">{opt.desc}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* JPG Quality */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">JPG Quality</label>
                <span className="text-sm font-black text-indigo-600 tabular-nums bg-indigo-50 px-2 py-0.5 rounded-lg">{quality}%</span>
              </div>
              <input type="range" min={5} max={100} value={quality} onChange={(e) => setQuality(Number(e.target.value))} className="w-full accent-indigo-600 cursor-pointer" />
              <div className="flex justify-between text-[10px] text-slate-400 font-medium"><span>Smaller</span><span>Best quality</span></div>
              <p className="text-[10px] text-slate-400">PNG output is always lossless.</p>
            </div>

            {/* PNG→JPG Background */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-2.5">
              <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block">PNG→JPG Background</label>
              <div className="flex gap-2">
                {(['white', 'black', 'custom'] as const).map((bg) => (
                  <button key={bg} type="button" onClick={() => setBackgroundMode(bg)}
                    className={`flex-1 rounded-xl py-2 text-xs font-bold capitalize transition-all ${
                      backgroundMode === bg ? 'bg-indigo-600 text-white shadow-sm' : 'border border-slate-200 bg-slate-50 text-slate-600 hover:border-indigo-200 hover:text-indigo-600'
                    }`}
                  >{bg}</button>
                ))}
              </div>
              {backgroundMode === 'custom' && (
                <div className="flex gap-2 items-center">
                  <input type="text" value={customBackground} onChange={(e) => setCustomBackground(e.target.value)} className="tv-input flex-1 font-mono text-sm" placeholder="#FFFFFF" />
                  {parseHexColor(customBackground) && <div className="h-9 w-9 rounded-xl border border-slate-200 shrink-0" style={{ backgroundColor: customBackground }} />}
                </div>
              )}
            </div>

            {/* Primary action */}
            <button type="button" onClick={convertAll} disabled={running}
              className="w-full flex items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-br from-indigo-500 to-indigo-700 px-6 py-4 text-sm font-black text-white shadow-lg shadow-indigo-200 hover:from-indigo-400 hover:to-indigo-600 hover:shadow-xl active:scale-[0.97] transition-all disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {running ? (
                <><div className="h-4 w-4 rounded-full border-2 border-white border-t-transparent animate-spin" />Converting…</>
              ) : (
                <><ArrowLeftRight className="h-4 w-4" />{items.length > 1 ? `Convert ${items.length} Files` : 'Convert File'}</>
              )}
            </button>

            {/* Secondary actions */}
            <div className="flex gap-2">
              <button type="button" onClick={downloadAll} disabled={!doneItems.length}
                className="flex-1 flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:border-indigo-300 hover:text-indigo-700 active:scale-95 transition-all disabled:opacity-40 shadow-sm"
              >
                <Download className="h-3.5 w-3.5" />{doneItems.length > 1 ? 'Download ZIP' : 'Download'}
              </button>
              <button type="button" onClick={resetAll}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-500 hover:text-rose-600 hover:border-rose-200 active:scale-95 transition-all shadow-sm"
              >
                <RotateCcw className="h-3.5 w-3.5" />Reset
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}