'use client';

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
  const [enforceSizeRange, setEnforceSizeRange] = useState(false);
  const [minOutputKb, setMinOutputKb] = useState('');
  const [maxOutputKb, setMaxOutputKb] = useState('');
  const [strictSizeLimit, setStrictSizeLimit] = useState(false);
  const [resizeEnabled, setResizeEnabled] = useState(false);
  const [maxWidthInput, setMaxWidthInput] = useState('');
  const [maxHeightInput, setMaxHeightInput] = useState('');
  const [lockAspect, setLockAspect] = useState(true);
  const [ratioMode, setRatioMode] = useState<RatioMode>('original');
  const [customRatio, setCustomRatio] = useState('');
  const [status, setStatus] = useState<UiStatus>(null);
  const [running, setRunning] = useState(false);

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
    const minKb = enforceSizeRange ? parseOptionalKb(minOutputKb, 'Min output size') : null;
    const maxKb = enforceSizeRange ? parseOptionalKb(maxOutputKb, 'Max output size') : null;

    if (minKb !== null && maxKb !== null && minKb > maxKb) {
      throw new Error('Min output size cannot be greater than max output size.');
    }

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

    if (minKb !== null && outputSizeKb < minKb) {
      const message = `Output is ${outputSizeKb.toFixed(1)}KB, below minimum ${minKb}KB.`;
      if (strictSizeLimit) {
        throw new Error(message);
      }
      sizeWarnings.push(message);
    }

    if (maxKb !== null && outputSizeKb > maxKb) {
      const message = `Output is ${outputSizeKb.toFixed(1)}KB, above maximum ${maxKb}KB.`;
      if (strictSizeLimit) {
        throw new Error(message);
      }
      sizeWarnings.push(message);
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

  function applyMaxSizePreset(kb: number) {
    setEnforceSizeRange(true);
    setMaxOutputKb(String(kb));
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
    <div className="min-w-0 w-full max-w-full space-y-5">
      {!items.length ? (
        <DropZone
          accept={ACCEPTED_INPUT}
          multiple
          onFiles={onFiles}
          label="Drop JPG or PNG image(s)"
          sublabel="Batch supported. Convert JPG ↔ PNG in your browser"
          icon={<ImageIcon className="h-5 w-5" />}
        />
      ) : (
        <>
          <div className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-sm font-semibold text-slate-900">Conversion settings</h3>
              <p className="text-xs text-slate-500">Client-side conversion with preserved dimensions and resolution.</p>
            </div>

            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              <button
                type="button"
                onClick={() => setConverterMode('auto')}
                className={`min-h-11 rounded-xl border px-3 py-2 text-xs font-semibold ${
                  converterMode === 'auto'
                    ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                    : 'border-slate-300 bg-white text-slate-700 hover:border-indigo-200 hover:text-indigo-700'
                }`}
              >
                Auto (JPG↔PNG)
              </button>
              <button
                type="button"
                onClick={() => setConverterMode('to-png')}
                className={`min-h-11 rounded-xl border px-3 py-2 text-xs font-semibold ${
                  converterMode === 'to-png'
                    ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                    : 'border-slate-300 bg-white text-slate-700 hover:border-indigo-200 hover:text-indigo-700'
                }`}
              >
                Force PNG
              </button>
              <button
                type="button"
                onClick={() => setConverterMode('to-jpg')}
                className={`min-h-11 rounded-xl border px-3 py-2 text-xs font-semibold ${
                  converterMode === 'to-jpg'
                    ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                    : 'border-slate-300 bg-white text-slate-700 hover:border-indigo-200 hover:text-indigo-700'
                }`}
              >
                Force JPG
              </button>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className="tv-label">JPG quality {quality}%</label>
                <input
                  type="range"
                  min={5}
                  max={100}
                  value={quality}
                  onChange={(event) => setQuality(Number(event.target.value))}
                  className="mt-1 w-full accent-indigo-600"
                />
              </div>

              <div>
                <label className="tv-label">PNG to JPG background</label>
                <select
                  value={backgroundMode}
                  onChange={(event) => setBackgroundMode(event.target.value as BackgroundMode)}
                  className="tv-input"
                >
                  <option value="white">White</option>
                  <option value="black">Black</option>
                  <option value="custom">Custom</option>
                </select>
              </div>

              <div>
                <label className="tv-label">Custom background color</label>
                <input
                  type="text"
                  value={customBackground}
                  onChange={(event) => setCustomBackground(event.target.value)}
                  className="tv-input"
                  placeholder="#FFFFFF"
                  disabled={backgroundMode !== 'custom'}
                />
              </div>
            </div>

            <details className="group mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3">
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 text-xs font-semibold text-slate-800">
                Optional output size range
                <ChevronDown className="h-4 w-4 text-slate-500 transition-transform group-open:rotate-180" />
              </summary>
              <div className="mt-2">
                <label className="inline-flex items-center gap-2 text-xs text-slate-700">
                  <input
                    type="checkbox"
                    checked={enforceSizeRange}
                    onChange={(event) => setEnforceSizeRange(event.target.checked)}
                    className="h-4 w-4 rounded border-slate-300"
                  />
                  Enable
                </label>
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                {MAX_SIZE_PRESETS_KB.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => applyMaxSizePreset(preset)}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
                      maxOutputKb === String(preset) && enforceSizeRange
                        ? 'border-indigo-400 bg-indigo-100 text-indigo-700'
                        : 'border-slate-300 bg-white text-slate-700 hover:border-indigo-200 hover:text-indigo-700'
                    }`}
                  >
                    {preset >= 1024 ? `${Math.round(preset / 1024)}MB` : `${preset}KB`}
                  </button>
                ))}
              </div>
              <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <label className="tv-label">Min output (KB)</label>
                  <input
                    type="number"
                    min={1}
                    value={minOutputKb}
                    onChange={(event) => setMinOutputKb(event.target.value)}
                    className="tv-input"
                    placeholder="e.g. 80"
                    disabled={!enforceSizeRange}
                  />
                </div>
                <div>
                  <label className="tv-label">Max output (KB)</label>
                  <input
                    type="number"
                    min={1}
                    value={maxOutputKb}
                    onChange={(event) => setMaxOutputKb(event.target.value)}
                    className="tv-input"
                    placeholder="e.g. 100"
                    disabled={!enforceSizeRange}
                  />
                </div>
                <div className="flex items-end sm:col-span-2 lg:col-span-1">
                  <label className="inline-flex items-start gap-2 wrap-break-word text-xs text-slate-700">
                    <input
                      type="checkbox"
                      checked={strictSizeLimit}
                      onChange={(event) => setStrictSizeLimit(event.target.checked)}
                      className="h-4 w-4 rounded border-slate-300"
                      disabled={!enforceSizeRange}
                    />
                    Strict mode (fail if out of range)
                  </label>
                </div>
              </div>
              {enforceSizeRange ? (
                <p className="mt-2 text-xs text-slate-600">
                  PNG output is lossless. Exact size targets may not always be achievable without resizing.
                </p>
              ) : null}
            </details>

            <details className="group mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 text-xs font-semibold text-slate-800">
                Optional pixel and ratio controls
                <ChevronDown className="h-4 w-4 text-slate-500 transition-transform group-open:rotate-180" />
              </summary>
              <div className="mt-2">
                <label className="inline-flex items-center gap-2 text-xs text-slate-700">
                  <input
                    type="checkbox"
                    checked={resizeEnabled}
                    onChange={(event) => setResizeEnabled(event.target.checked)}
                    className="h-4 w-4 rounded border-slate-300"
                  />
                  Enable resize
                </label>
              </div>
              <div className="mt-2 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
                <div>
                  <label className="tv-label">Max width (px)</label>
                  <input
                    type="number"
                    min={1}
                    value={maxWidthInput}
                    onChange={(event) => setMaxWidthInput(event.target.value)}
                    className="tv-input"
                    placeholder="e.g. 1920"
                    disabled={!resizeEnabled}
                  />
                </div>
                <div>
                  <label className="tv-label">Max height (px)</label>
                  <input
                    type="number"
                    min={1}
                    value={maxHeightInput}
                    onChange={(event) => setMaxHeightInput(event.target.value)}
                    className="tv-input"
                    placeholder="e.g. 1080"
                    disabled={!resizeEnabled}
                  />
                </div>
                <div>
                  <label className="tv-label">Aspect ratio</label>
                  <select
                    value={ratioMode}
                    onChange={(event) => setRatioMode(event.target.value as RatioMode)}
                    className="tv-input"
                    disabled={!resizeEnabled}
                  >
                    <option value="original">Original</option>
                    <option value="1:1">1:1</option>
                    <option value="4:3">4:3</option>
                    <option value="16:9">16:9</option>
                    <option value="custom">Custom</option>
                  </select>
                </div>
                <div>
                  <label className="tv-label">Custom ratio</label>
                  <input
                    type="text"
                    value={customRatio}
                    onChange={(event) => setCustomRatio(event.target.value)}
                    className="tv-input"
                    placeholder="e.g. 3:2"
                    disabled={!resizeEnabled || ratioMode !== 'custom'}
                  />
                </div>
                <div className="flex items-end sm:col-span-2 xl:col-span-1">
                  <label className="inline-flex items-start gap-2 wrap-break-word text-xs text-slate-700">
                    <input
                      type="checkbox"
                      checked={lockAspect}
                      onChange={(event) => setLockAspect(event.target.checked)}
                      className="h-4 w-4 rounded border-slate-300"
                      disabled={!resizeEnabled || ratioMode !== 'original'}
                    />
                    Keep original aspect ratio
                  </label>
                </div>
              </div>
            </details>

            <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <ActionBtn onClick={convertAll} loading={running} icon={<ArrowLeftRight className="h-4 w-4" />}>Convert Files</ActionBtn>
              <ActionBtn variant="secondary" onClick={downloadAll} disabled={!doneItems.length} icon={<Download className="h-4 w-4" />}>
                {doneItems.length > 1 ? 'Download ZIP' : 'Download Output'}
              </ActionBtn>
              <ActionBtn variant="ghost" onClick={resetAll} icon={<RotateCcw className="h-4 w-4" />}>Start over</ActionBtn>
            </div>

            {status ? <div className="mt-4"><StatusBadge type={status.type}>{status.message}</StatusBadge></div> : null}
            {processorError && !status ? <div className="mt-4"><StatusBadge type="error">{processorError}</StatusBadge></div> : null}
            {backgroundMode === 'custom' ? (
              <div className="mt-3 inline-flex items-center gap-2 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-medium text-indigo-700">
                <Sparkles className="h-3.5 w-3.5" />
                Custom color applies only when output is JPG.
              </div>
            ) : null}
          </div>

          <ResultsSummaryCard
            result={doneItems.length ? {
              title: `${tool.name} results ready`,
              inputSizeBytes: totalInputBytes,
              outputSizeBytes: totalOutputBytes,
              percentSaved,
              outputFormat: converterMode === 'to-png' ? 'png' : converterMode === 'to-jpg' ? 'jpg' : 'mixed',
              modeLabel: converterMode === 'auto' ? 'Auto direction' : converterMode === 'to-png' ? 'Convert to PNG' : 'Convert to JPG',
              targetLabel: converterMode === 'auto' ? 'JPG->PNG, PNG->JPG' : converterMode === 'to-png' ? 'All to PNG' : 'All to JPG',
              statusLabel: `${doneItems.length}/${items.length} complete`,
              outputCount: doneItems.length,
            } : null}
          />

          <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,300px)_minmax(0,1fr)]">
            <div className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white p-4">
              <h3 className="text-sm font-semibold text-slate-900">Batch files ({items.length})</h3>
              <div className="mt-3 max-h-80 space-y-2 overflow-auto pr-1">
                {items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveId(item.id)}
                    className={`w-full rounded-xl border p-3 text-left ${
                      activeId === item.id
                        ? 'border-indigo-300 bg-indigo-50'
                        : 'border-slate-200 bg-white hover:border-indigo-200 hover:bg-indigo-50/40'
                    }`}
                  >
                    <p className="truncate text-sm font-semibold text-slate-800">{item.file.name}</p>
                    <p className="mt-1 text-xs text-slate-500">{formatBytes(item.file.size)}</p>
                    <p className="mt-1 text-xs font-medium text-slate-600">
                      {item.status === 'done'
                        ? 'Ready'
                        : item.status === 'error'
                          ? 'Failed'
                          : item.status === 'processing'
                            ? 'Processing'
                            : 'Pending'}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            <div className="min-w-0 space-y-4">
              {activeItem ? (
                <>
                  <div className="grid min-w-0 gap-4 sm:grid-cols-2">
                    <div className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white p-4">
                      <PreviewPanel title="Original" src={activeItem.src} alt="Original" emptyLabel="Original preview" />
                      <div className="mt-3 space-y-1">
                        <StatRow label="Original size" value={formatBytes(activeItem.file.size)} />
                        <StatRow label="Resolution" value={`${activeItem.width} x ${activeItem.height}px`} />
                        <StatRow label="Input format" value={getInputLabel(activeItem.inputFormat)} />
                      </div>
                    </div>

                    <div className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white p-4">
                      <PreviewPanel title="Converted" src={activeItem.outputDataUrl} alt="Converted" emptyLabel="Convert to preview output" />
                      {activeItem.outputBlob ? (
                        <div className="mt-3 space-y-1">
                          <StatRow label="Converted size" value={formatBytes(activeItem.outputSize)} highlight />
                          <StatRow label="Resolution" value={`${activeItem.outputWidth} x ${activeItem.outputHeight}px`} />
                          <StatRow label="Output format" value={activeItem.outputFormat ? getOutputLabel(activeItem.outputFormat) : '-'} />
                        </div>
                      ) : null}
                    </div>
                  </div>

                  <div className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
                    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                      <h3 className="text-base font-semibold text-slate-900">Output actions</h3>
                      <ActionBtn variant="secondary" onClick={() => downloadOne(activeItem)} disabled={!activeItem.outputBlob} icon={<Files className="h-4 w-4" />}>
                        Download Selected
                      </ActionBtn>
                    </div>

                    <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                      <div className="min-w-0 wrap-break-word rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">
                        Mode: {converterMode === 'auto' ? 'Auto direction' : converterMode === 'to-png' ? 'Force PNG' : 'Force JPG'}
                      </div>
                      <div className="min-w-0 wrap-break-word rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">
                        Input: {getInputLabel(activeItem.inputFormat)}
                      </div>
                      <div className="min-w-0 wrap-break-word rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">
                        Output: {activeItem.outputFormat ? getOutputLabel(activeItem.outputFormat) : '-'}
                      </div>
                      <div className="min-w-0 wrap-break-word rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">
                        Status: {activeItem.status === 'done' ? 'Success' : activeItem.status === 'error' ? 'Error' : activeItem.status}
                      </div>
                    </div>

                    {activeItem.message ? (
                      <div className="mt-3">
                        <StatusBadge type={activeItem.status === 'error' ? 'error' : 'info'}>{activeItem.message}</StatusBadge>
                      </div>
                    ) : null}
                  </div>
                </>
              ) : null}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
