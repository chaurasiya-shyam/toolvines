'use client';

import { ChevronDown, Download, ImageIcon, Sparkles, ZapIcon } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { Tool } from '@/lib/catalog';
import { ActionBtn } from '@/components/tools/shared/ActionBtn';
import { DropZone } from '@/components/tools/shared/DropZone';
import { PreviewPanel } from '@/components/tools/shared/PreviewPanel';
import { StatRow } from '@/components/tools/shared/StatRow';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';
import { useImageProcessor } from '@/lib/hooks/useImageProcessor';
import { formatBytes, triggerDownload } from '@/lib/tool-utils';
import type { ToolAssistantSuggestion, ToolResultSummary } from '@/lib/tool-types';
import { errorStatus, type UiStatus } from '@/lib/ui-status';
import { clampInteger, parseIntegerInput, sanitizeDownloadFilename } from '@/lib/validation';

type Props = {
  tool: Tool;
  workflowConfig?: ToolAssistantSuggestion | null;
  onResultChange?: (result: ToolResultSummary | null) => void;
};

type CompressionMode = 'exact-target' | 'max-limit' | 'size-range' | 'quality' | 'percentage';
type SizeUnit = 'KB' | 'MB';
type OutputFormat = 'jpeg' | 'png' | 'webp';

type BatchItem = {
  id: string;
  file: File;
  src: string;
  width: number;
  height: number;
  outputBlob: Blob | null;
  outputDataUrl: string;
  outputSize: number;
  status: 'pending' | 'processing' | 'done' | 'error';
  message?: string;
};

const MODE_LABELS: Record<CompressionMode, string> = {
  'exact-target': 'Exact Target Size',
  'max-limit': 'Maximum Size Limit',
  'size-range': 'Size Range Mode',
  quality: 'Quality-Based Compression',
  percentage: 'Percentage-Based Compression',
};

const PRESET_TARGETS_KB = [20, 50, 100] as const;

function toBytes(value: number, unit: SizeUnit) {
  return Math.round(value * (unit === 'KB' ? 1024 : 1024 * 1024));
}

function toHumanSize(bytes: number) {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return '-';
  }
  return formatBytes(bytes);
}

function estimateByPercent(inputBytes: number, percent: number) {
  const reduced = inputBytes * (1 - percent / 100);
  return Math.max(1024, Math.round(reduced));
}

function estimateByQuality(inputBytes: number, quality: number) {
  const normalized = Math.max(5, Math.min(100, quality));
  const curve = 0.22 + (normalized / 100) * 0.78;
  return Math.max(1024, Math.round(inputBytes * curve));
}

function parsePositiveDecimal(raw: string, label: string, max: number) {
  const value = raw.trim();
  if (!value) {
    return { value: null as number | null, error: `${label} is required.` };
  }

  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return { value: null as number | null, error: `${label} must be a positive number.` };
  }

  if (parsed > max) {
    return { value: null as number | null, error: `${label} must be less than or equal to ${max}.` };
  }

  return { value: parsed, error: '' };
}

function qualityFromTarget(targetBytes: number, inputBytes: number) {
  const ratio = targetBytes / Math.max(inputBytes, 1);
  return Math.min(95, Math.max(5, Math.round(ratio * 100)));
}

async function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('Could not prepare output preview.'));
    reader.readAsDataURL(blob);
  });
}

async function compressWithQualitySearch(
  processImage: (params: { src: string; width: number; height: number; mimeType: string; quality: number }) => Promise<{ blob: Blob; dataUrl: string; width: number; height: number }>,
  params: {
    src: string;
    width: number;
    height: number;
    mimeType: string;
    startQuality: number;
    mode: CompressionMode;
    exactBytes?: number;
    maxBytes?: number;
    minBytes?: number;
  },
) {
  const { src, width, height, mimeType, startQuality, mode, exactBytes, maxBytes, minBytes } = params;

  let best = await processImage({ src, width, height, mimeType, quality: startQuality });
  let bestDistance = Number.POSITIVE_INFINITY;

  if (mode === 'quality') {
    return { result: best, finalQuality: startQuality, note: `Quality ${startQuality}% applied.` };
  }

  if (mode === 'percentage') {
    return { result: best, finalQuality: startQuality, note: `Estimated via ${startQuality}% quality.` };
  }

  for (let q = 95; q >= 5; q -= 2) {
    const trial = await processImage({ src, width, height, mimeType, quality: q });
    const size = trial.blob.size;

    if (mode === 'max-limit' && maxBytes !== undefined) {
      if (size <= maxBytes) {
        return { result: trial, finalQuality: q, note: `Matched under ${toHumanSize(maxBytes)}.` };
      }
    }

    if (mode === 'size-range' && minBytes !== undefined && maxBytes !== undefined) {
      if (size >= minBytes && size <= maxBytes) {
        return { result: trial, finalQuality: q, note: `Matched range ${toHumanSize(minBytes)} - ${toHumanSize(maxBytes)}.` };
      }
    }

    if (mode === 'exact-target' && exactBytes !== undefined) {
      const distance = Math.abs(size - exactBytes);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = trial;
      }
    }
  }

  if (mode === 'exact-target' && exactBytes !== undefined) {
    return { result: best, finalQuality: startQuality, note: `Best effort near ${toHumanSize(exactBytes)}.` };
  }

  return {
    result: best,
    finalQuality: startQuality,
    note: 'Could not fully satisfy the selected limit; closest client-side result is shown.',
  };
}

export default function ImageCompressor({ tool, workflowConfig, onResultChange }: Props) {
  const { readFile, processImage, loading, error: processorError, clearError } = useImageProcessor();
  const [items, setItems] = useState<BatchItem[]>([]);
  const [activeId, setActiveId] = useState('');
  const [mode, setMode] = useState<CompressionMode>(() => workflowConfig?.maxKb ? 'max-limit' : 'max-limit');
  const [format, setFormat] = useState<OutputFormat>(() => workflowConfig?.format ?? 'jpeg');
  const [quality, setQuality] = useState(clampInteger(workflowConfig?.quality ?? 72, 5, 100, 72));
  const [targetValue, setTargetValue] = useState(workflowConfig?.maxKb ? String(workflowConfig.maxKb) : '50');
  const [targetUnit, setTargetUnit] = useState<SizeUnit>('KB');
  const [maxValue, setMaxValue] = useState(workflowConfig?.maxKb ? String(workflowConfig.maxKb) : '50');
  const [maxUnit, setMaxUnit] = useState<SizeUnit>('KB');
  const [rangeMinValue, setRangeMinValue] = useState('20');
  const [rangeMaxValue, setRangeMaxValue] = useState('50');
  const [rangeUnit, setRangeUnit] = useState<SizeUnit>('KB');
  const [minSizeKb, setMinSizeKb] = useState('');
  const [maxSizeKb, setMaxSizeKb] = useState('');
  const [percentageValue, setPercentageValue] = useState('40');
  const [keepDimensions, setKeepDimensions] = useState(true);
  const [maintainAspectRatio, setMaintainAspectRatio] = useState(true);
  const [dpiInput, setDpiInput] = useState('72');
  const [status, setStatus] = useState<UiStatus>(null);
  const [lastModeNote, setLastModeNote] = useState('');

  useEffect(() => {
    if (!workflowConfig) return;
    setTimeout(() => {
      if (workflowConfig.maxKb) {
        setMaxValue(String(workflowConfig.maxKb));
        setTargetValue(String(workflowConfig.maxKb));
        setMode('max-limit');
      }
      if (workflowConfig.quality) {
        setQuality(clampInteger(workflowConfig.quality, 5, 100, 72));
      }
      if (workflowConfig.format) {
        setFormat(workflowConfig.format);
      }
    }, 0);
  }, [workflowConfig]);

  const activeItem = useMemo(() => items.find((item) => item.id === activeId) ?? null, [activeId, items]);

  const estimatedBytes = useMemo(() => {
    if (!activeItem) {
      return null;
    }

    if (mode === 'quality') {
      return estimateByQuality(activeItem.file.size, quality);
    }

    if (mode === 'percentage') {
      const parsed = parseIntegerInput(percentageValue, { min: 1, max: 95, label: 'Percentage' });
      if (!parsed.value || parsed.error) {
        return null;
      }
      return estimateByPercent(activeItem.file.size, parsed.value);
    }

    if (mode === 'exact-target') {
      const parsed = parsePositiveDecimal(targetValue, 'Target size', 10240);
      if (!parsed.value || parsed.error) {
        return null;
      }
      return toBytes(parsed.value, targetUnit);
    }

    if (mode === 'max-limit') {
      const parsed = parsePositiveDecimal(maxValue, 'Maximum size', 10240);
      if (!parsed.value || parsed.error) {
        return null;
      }
      return toBytes(parsed.value, maxUnit);
    }

    const parsedMax = parsePositiveDecimal(rangeMaxValue, 'Range max', 10240);
    if (!parsedMax.value || parsedMax.error) {
      return null;
    }
    return toBytes(parsedMax.value, rangeUnit);
  }, [activeItem, maxUnit, maxValue, mode, percentageValue, quality, rangeMaxValue, rangeUnit, targetUnit, targetValue]);

  async function onFiles(files: File[]) {
    if (!files.length) {
      return;
    }

    try {
      clearError();
      setStatus(null);

      const readResults = await Promise.all(
        files.map(async (file, index) => {
          const image = await readFile(file);
          return {
            id: `${Date.now()}-${index}-${file.name}`,
            file,
            src: image.src,
            width: image.width,
            height: image.height,
            outputBlob: null,
            outputDataUrl: '',
            outputSize: 0,
            status: 'pending' as const,
          };
        }),
      );

      setItems(readResults);
      setActiveId(readResults[0]?.id ?? '');
      setFormat(workflowConfig?.format ?? (readResults[0]?.file.type === 'image/png' ? 'png' : 'jpeg'));
      setLastModeNote('');
      onResultChange?.(null);
    } catch (caughtError) {
      const message = caughtError instanceof Error ? caughtError.message : 'Could not read image files.';
      setStatus(errorStatus(message));
      setItems([]);
      setActiveId('');
      onResultChange?.(null);
    }
  }

  function getModeTargets(inputBytes: number, activeMode: CompressionMode, activeQuality: number, activeMaxValue: string) {
    if (activeMode === 'exact-target') {
      const target = parsePositiveDecimal(targetValue, 'Target size', 10240);
      if (target.error || target.value === null) {
        return { error: target.error, startQuality: 72 };
      }
      const bytes = toBytes(target.value, targetUnit);
      return {
        error: '',
        startQuality: qualityFromTarget(bytes, inputBytes),
        exactBytes: bytes,
        targetLabel: `~${target.value}${targetUnit}`,
      };
    }

    if (activeMode === 'max-limit') {
      const max = parsePositiveDecimal(activeMaxValue, 'Maximum size', 10240);
      if (max.error || max.value === null) {
        return { error: max.error, startQuality: 72 };
      }
      const bytes = toBytes(max.value, maxUnit);
      return {
        error: '',
        startQuality: qualityFromTarget(bytes, inputBytes),
        maxBytes: bytes,
        targetLabel: `< ${max.value}${maxUnit}`,
      };
    }

    if (activeMode === 'size-range') {
      const min = parsePositiveDecimal(rangeMinValue, 'Range minimum', 10240);
      const max = parsePositiveDecimal(rangeMaxValue, 'Range maximum', 10240);
      if (min.error || min.value === null) {
        return { error: min.error, startQuality: 72 };
      }
      if (max.error || max.value === null) {
        return { error: max.error, startQuality: 72 };
      }
      if (min.value >= max.value) {
        return { error: 'Range minimum must be less than range maximum.', startQuality: 72 };
      }
      const minBytes = toBytes(min.value, rangeUnit);
      const maxBytes = toBytes(max.value, rangeUnit);
      return {
        error: '',
        startQuality: qualityFromTarget(maxBytes, inputBytes),
        minBytes,
        maxBytes,
        targetLabel: `${min.value}-${max.value}${rangeUnit}`,
      };
    }

    if (activeMode === 'quality') {
      return {
        error: '',
        startQuality: clampInteger(activeQuality, 5, 100, 72),
        targetLabel: `Quality ${clampInteger(activeQuality, 5, 100, 72)}%`,
      };
    }

    const percent = parseIntegerInput(percentageValue, { min: 1, max: 95, label: 'Reduction percentage' });
    if (percent.error || percent.value === null) {
      return { error: percent.error ?? 'Invalid percentage value.', startQuality: 72 };
    }

    const targetBytes = estimateByPercent(inputBytes, percent.value);
    return {
      error: '',
      startQuality: qualityFromTarget(targetBytes, inputBytes),
      targetLabel: `${percent.value}% smaller (estimate)`,
    };
  }

  function getGlobalKbConstraints() {
    let minBytes: number | undefined;
    let maxBytes: number | undefined;

    const minRaw = minSizeKb.trim();
    const maxRaw = maxSizeKb.trim();

    if (minRaw) {
      const minParsed = parsePositiveDecimal(minRaw, 'Minimum size (KB)', 102400);
      if (minParsed.error || minParsed.value === null) {
        return { error: minParsed.error || 'Invalid minimum size (KB).' };
      }
      minBytes = toBytes(minParsed.value, 'KB');
    }

    if (maxRaw) {
      const maxParsed = parsePositiveDecimal(maxRaw, 'Maximum size (KB)', 102400);
      if (maxParsed.error || maxParsed.value === null) {
        return { error: maxParsed.error || 'Invalid maximum size (KB).' };
      }
      maxBytes = toBytes(maxParsed.value, 'KB');
    }

    if (minBytes !== undefined && maxBytes !== undefined && minBytes > maxBytes) {
      return { error: 'Minimum size (KB) cannot be greater than maximum size (KB).' };
    }

    return { error: '', minBytes, maxBytes };
  }

  async function compressOne(
    item: BatchItem,
    constraints: { minBytes?: number; maxBytes?: number },
    settings: { activeMode: CompressionMode; activeQuality: number; activeFormat: OutputFormat; activeMaxValue: string },
  ) {
    const dpi = parseIntegerInput(dpiInput, { min: 30, max: 600, label: 'DPI' });
    if (dpi.error || dpi.value === null) {
      throw new Error(dpi.error ?? 'DPI must be between 30 and 600.');
    }

    const targets = getModeTargets(item.file.size, settings.activeMode, settings.activeQuality, settings.activeMaxValue);
    if (targets.error) {
      throw new Error(targets.error);
    }

    const result = await compressWithQualitySearch(processImage, {
      src: item.src,
      width: keepDimensions ? item.width : item.width,
      height: maintainAspectRatio ? item.height : item.height,
      mimeType: `image/${settings.activeFormat}`,
      startQuality: targets.startQuality,
      mode: settings.activeMode,
      exactBytes: 'exactBytes' in targets ? targets.exactBytes : undefined,
      maxBytes: 'maxBytes' in targets ? targets.maxBytes : undefined,
      minBytes: 'minBytes' in targets ? targets.minBytes : undefined,
    });

    setLastModeNote(result.note);

    let constrainedResult = result.result;
    let constrainedQuality = result.finalQuality;

    if (constraints.maxBytes !== undefined && constrainedResult.blob.size > constraints.maxBytes) {
      for (let q = constrainedQuality; q >= 5; q -= 2) {
        const retry = await processImage({
          src: item.src,
          width: item.width,
          height: item.height,
          mimeType: `image/${settings.activeFormat}`,
          quality: q,
        });
        constrainedResult = retry;
        constrainedQuality = q;
        if (retry.blob.size <= constraints.maxBytes) {
          break;
        }
      }
    }

    if (constraints.minBytes !== undefined && constrainedResult.blob.size < constraints.minBytes) {
      for (let q = constrainedQuality; q <= 95; q += 2) {
        const retry = await processImage({
          src: item.src,
          width: item.width,
          height: item.height,
          mimeType: `image/${settings.activeFormat}`,
          quality: q,
        });
        constrainedResult = retry;
        constrainedQuality = q;
        if (retry.blob.size >= constraints.minBytes) {
          break;
        }
      }
    }

    const previewDataUrl = constrainedResult.dataUrl || (await blobToDataUrl(constrainedResult.blob));

    if (constraints.maxBytes !== undefined && constrainedResult.blob.size > constraints.maxBytes) {
      throw new Error(`Best effort output is still above max ${toHumanSize(constraints.maxBytes)}.`);
    }

    if (constraints.minBytes !== undefined && constrainedResult.blob.size < constraints.minBytes) {
      throw new Error(`Best effort output is still below min ${toHumanSize(constraints.minBytes)}.`);
    }

    return {
      outputBlob: constrainedResult.blob,
      outputDataUrl: previewDataUrl,
      outputSize: constrainedResult.blob.size,
      qualityUsed: constrainedQuality,
      targetLabel: targets.targetLabel ?? '-',
      dpiValue: dpi.value,
    };
  }

  async function runCompression() {
    if (!items.length) {
      setStatus(errorStatus('Upload one or more images before compressing.'));
      return;
    }

    try {
      const constraints = getGlobalKbConstraints();
      if (constraints.error) {
        setStatus(errorStatus(constraints.error));
        return;
      }

      const activeMode: CompressionMode = workflowConfig?.maxKb ? 'max-limit' : mode;
      const activeMaxValue = workflowConfig?.maxKb ? String(workflowConfig.maxKb) : maxValue;
      const activeQuality = workflowConfig?.quality
        ? clampInteger(workflowConfig.quality, 5, 100, quality)
        : quality;
      const activeFormat: OutputFormat = workflowConfig?.format ?? format;

      setStatus(null);
      const next = [...items];

      for (let i = 0; i < next.length; i += 1) {
        next[i] = { ...next[i], status: 'processing', message: 'Compressing...' };
        setItems([...next]);

        try {
          const compressed = await compressOne(next[i], {
            minBytes: constraints.minBytes,
            maxBytes: constraints.maxBytes,
          }, {
            activeMode,
            activeQuality,
            activeFormat,
            activeMaxValue,
          });
          next[i] = {
            ...next[i],
            outputBlob: compressed.outputBlob,
            outputDataUrl: compressed.outputDataUrl,
            outputSize: compressed.outputSize,
            status: 'done',
            message: `Done at quality ${compressed.qualityUsed}% (${compressed.targetLabel}, ${compressed.dpiValue} DPI metadata target).`,
          };
        } catch (caughtError) {
          const message = caughtError instanceof Error ? caughtError.message : 'Compression failed for this image.';
          next[i] = { ...next[i], status: 'error', message };
        }

        setItems([...next]);
      }

      const successCount = next.filter((item) => item.status === 'done').length;
      if (!successCount) {
        setStatus(errorStatus('No files could be compressed with the current settings.'));
      } else {
        setStatus({ type: 'success', message: `${successCount} file(s) processed successfully.` });
      }
    } catch (caughtError) {
      const message = caughtError instanceof Error ? caughtError.message : 'Could not complete compression.';
      setStatus(errorStatus(message));
    }
  }

  function reset() {
    clearError();
    setItems([]);
    setActiveId('');
    setStatus(null);
    setLastModeNote('');
    onResultChange?.(null);
  }

  function downloadOne(item: BatchItem) {
    if (!item.outputBlob) {
      return;
    }

    const activeFormat: OutputFormat = workflowConfig?.format ?? format;
    const extension = activeFormat === 'jpeg' ? 'jpg' : activeFormat;
    triggerDownload(item.outputBlob, sanitizeDownloadFilename(`${item.file.name.replace(/\.[^.]+$/, '')}-${mode}.${extension}`, `${tool.id}.${extension}`));
  }

  function downloadAll() {
    const readyItems = items.filter((item) => item.outputBlob);
    readyItems.forEach((item) => downloadOne(item));
  }

  const totalBefore = useMemo(() => items.reduce((sum, item) => sum + item.file.size, 0), [items]);
  const totalAfter = useMemo(() => items.reduce((sum, item) => sum + (item.outputSize || 0), 0), [items]);
  const doneCount = useMemo(() => items.filter((item) => item.status === 'done').length, [items]);
  const reductionPercent = totalBefore > 0 && totalAfter > 0 ? ((totalBefore - totalAfter) / totalBefore) * 100 : 0;

  useEffect(() => {
    if (!onResultChange) {
      return;
    }

    if (!doneCount) {
      onResultChange(null);
      return;
    }

    onResultChange({
      title: `${tool.name} results ready`,
      inputSizeBytes: totalBefore,
      outputSizeBytes: totalAfter,
      percentSaved: reductionPercent,
      outputFormat: workflowConfig?.format ?? format,
      modeLabel: MODE_LABELS[workflowConfig?.maxKb ? 'max-limit' : mode],
      targetLabel:
        (workflowConfig?.maxKb ? 'max-limit' : mode) === 'exact-target'
          ? `~${targetValue}${targetUnit}`
          : (workflowConfig?.maxKb ? 'max-limit' : mode) === 'max-limit'
            ? `< ${(workflowConfig?.maxKb ? String(workflowConfig.maxKb) : maxValue)}${maxUnit}`
            : (workflowConfig?.maxKb ? 'max-limit' : mode) === 'size-range'
              ? `${rangeMinValue}-${rangeMaxValue}${rangeUnit}`
              : (workflowConfig?.maxKb ? 'max-limit' : mode) === 'quality'
                ? `Quality ${quality}%`
                : `${percentageValue}% smaller`,
      statusLabel: `${doneCount}/${items.length} complete`,
      outputCount: doneCount,
    });
  }, [doneCount, format, items.length, maxUnit, maxValue, mode, onResultChange, percentageValue, quality, rangeMaxValue, rangeMinValue, rangeUnit, reductionPercent, targetUnit, targetValue, tool.name, totalAfter, totalBefore, workflowConfig]);

  return (
    <div className="min-w-0 w-full max-w-full space-y-5">
      {!items.length ? (
        <DropZone
          accept="image/png,image/jpeg,image/webp"
          multiple
          onFiles={onFiles}
          label="Drop image(s) to compress"
          sublabel="Batch supported. JPG, PNG, WebP processed in browser"
          icon={<ImageIcon className="h-5 w-5" />}
        />
      ) : (
        <>
          <div className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
            {workflowConfig?.maxKb || workflowConfig?.quality || workflowConfig?.format ? (
              <p className="mb-4 inline-flex max-w-full flex-wrap rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                Preset active: {workflowConfig?.maxKb ? `max ${workflowConfig.maxKb}KB` : '-'}
                {workflowConfig?.quality ? ` | quality ${workflowConfig.quality}%` : ''}
                {workflowConfig?.format ? ` | ${workflowConfig.format.toUpperCase()}` : ''}
              </p>
            ) : null}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="min-w-0">
                <label className="tv-label">Output format</label>
                <div className="flex flex-wrap gap-2">
                  {(['jpeg', 'png', 'webp'] as const).map((value) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setFormat(value)}
                      className={`min-h-11 min-w-0 flex-1 rounded-xl border px-4 py-2.5 text-xs font-semibold uppercase sm:min-w-24 sm:flex-none ${
                        format === value
                          ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                          : 'border-slate-300 bg-white text-slate-700 hover:border-indigo-200 hover:text-indigo-700'
                      }`}
                    >
                      {value}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="tv-label">Quality {quality}%</label>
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
                <label className="tv-label">Maximum file size</label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={maxValue}
                  onChange={(event) => setMaxValue(event.target.value)}
                  className="tv-input"
                  placeholder="50"
                />
              </div>

              <div className="min-w-0 sm:col-span-2 lg:col-span-1">
                <label className="tv-label">Quick target presets</label>
                <div className="flex flex-wrap gap-2">
                  {PRESET_TARGETS_KB.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => {
                        setMode('exact-target');
                        setTargetValue(String(preset));
                        setTargetUnit('KB');
                      }}
                      className="min-h-11 min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:border-indigo-200 hover:text-indigo-700 sm:min-w-24 sm:flex-none"
                    >
                      {preset}KB
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-4 max-w-xs">
              <label className="tv-label">Unit</label>
              <select value={maxUnit} onChange={(event) => setMaxUnit(event.target.value as SizeUnit)} className="tv-input">
                <option value="KB">KB</option>
                <option value="MB">MB</option>
              </select>
            </div>

            <details className="group mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3">
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 text-sm font-semibold text-slate-800">
                Advanced compression settings
                <ChevronDown className="h-4 w-4 text-slate-500 transition-transform group-open:rotate-180" />
              </summary>

              <div className="mt-3">
                <p className="text-xs text-slate-600">Switch mode if you need exact targets, ranges, or percentage-based reduction.</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {(Object.keys(MODE_LABELS) as CompressionMode[]).map((value) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => {
                        setMode(value);
                        if (status?.type === 'error') {
                          setStatus(null);
                        }
                      }}
                      className={`min-h-11 min-w-0 flex-1 basis-full rounded-xl border px-3 py-2 text-xs font-semibold sm:basis-[calc(50%-0.25rem)] lg:min-w-40 lg:flex-none ${
                        mode === value
                          ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                          : 'border-slate-300 bg-white text-slate-700 hover:border-indigo-200 hover:text-indigo-700'
                      }`}
                    >
                      {MODE_LABELS[value]}
                    </button>
                  ))}
                </div>

                <div className="mt-4 max-w-xs">
                  <label className="tv-label">DPI target</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={dpiInput}
                    onChange={(event) => setDpiInput(event.target.value)}
                    className="tv-input"
                    placeholder="72"
                  />
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <label className="inline-flex min-w-0 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700">
                    <input type="checkbox" checked={keepDimensions} onChange={(event) => setKeepDimensions(event.target.checked)} className="h-4 w-4 shrink-0 rounded border-slate-300" />
                    <span className="min-w-0">Keep original dimensions</span>
                  </label>
                  <label className="inline-flex min-w-0 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700">
                    <input type="checkbox" checked={maintainAspectRatio} onChange={(event) => setMaintainAspectRatio(event.target.checked)} className="h-4 w-4 shrink-0 rounded border-slate-300" />
                    <span className="min-w-0">Maintain aspect ratio</span>
                  </label>
                </div>

                {mode === 'exact-target' ? (
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="tv-label">Target file size</label>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={targetValue}
                        onChange={(event) => setTargetValue(event.target.value)}
                        className="tv-input"
                        placeholder="50"
                      />
                    </div>
                    <div>
                      <label className="tv-label">Unit</label>
                      <select value={targetUnit} onChange={(event) => setTargetUnit(event.target.value as SizeUnit)} className="tv-input">
                        <option value="KB">KB</option>
                        <option value="MB">MB</option>
                      </select>
                    </div>
                  </div>
                ) : null}

                {mode === 'size-range' ? (
                  <div className="mt-4 grid gap-3 sm:grid-cols-3">
                    <div>
                      <label className="tv-label">Range minimum</label>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={rangeMinValue}
                        onChange={(event) => setRangeMinValue(event.target.value)}
                        className="tv-input"
                        placeholder="20"
                      />
                    </div>
                    <div>
                      <label className="tv-label">Range maximum</label>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={rangeMaxValue}
                        onChange={(event) => setRangeMaxValue(event.target.value)}
                        className="tv-input"
                        placeholder="50"
                      />
                    </div>
                    <div>
                      <label className="tv-label">Unit</label>
                      <select value={rangeUnit} onChange={(event) => setRangeUnit(event.target.value as SizeUnit)} className="tv-input">
                        <option value="KB">KB</option>
                        <option value="MB">MB</option>
                      </select>
                    </div>
                  </div>
                ) : null}

                {mode === 'percentage' ? (
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="tv-label">Reduce size by (%)</label>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={percentageValue}
                        onChange={(event) => setPercentageValue(event.target.value)}
                        className="tv-input"
                        placeholder="40"
                      />
                    </div>
                  </div>
                ) : null}

                <div className="mt-4 rounded-xl border border-slate-200 bg-white p-4">
                  <p className="text-sm font-semibold text-slate-800">Global file size constraints (KB)</p>
                  <p className="mt-1 text-xs text-slate-500">Optional hard limits applied after the selected compression mode.</p>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="tv-label">Min size (KB)</label>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={minSizeKb}
                        onChange={(event) => setMinSizeKb(event.target.value)}
                        className="tv-input"
                        placeholder="Optional"
                      />
                    </div>
                    <div>
                      <label className="tv-label">Max size (KB)</label>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={maxSizeKb}
                        onChange={(event) => setMaxSizeKb(event.target.value)}
                        className="tv-input"
                        placeholder="Optional"
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-4 rounded-xl border border-slate-200 bg-white p-4">
                  <p className="text-sm font-semibold text-slate-800">Real-time estimate</p>
                  <p className="mt-1 text-xs text-slate-500">
                    Estimated output size: <span className="font-semibold text-slate-700">{estimatedBytes ? toHumanSize(estimatedBytes) : '-'}</span>
                  </p>
                </div>
              </div>
            </details>

            <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <ActionBtn onClick={runCompression} loading={loading} icon={<ZapIcon className="h-4 w-4" />}>Compress Image</ActionBtn>
              <ActionBtn variant="secondary" onClick={downloadAll} disabled={!doneCount} icon={<Download className="h-4 w-4" />}>Download All</ActionBtn>
              <ActionBtn variant="ghost" onClick={reset}>Start over</ActionBtn>
            </div>
            {status ? <div className="mt-4"><StatusBadge type={status.type}>{status.message}</StatusBadge></div> : null}
            {processorError && !status ? <div className="mt-4"><StatusBadge type="error">{processorError}</StatusBadge></div> : null}
          </div>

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
                    <p className="mt-1 text-xs text-slate-500">{toHumanSize(item.file.size)}</p>
                    <p className="mt-1 text-xs font-medium text-slate-600">
                      {item.status === 'done' ? 'Ready' : item.status === 'error' ? 'Failed' : item.status === 'processing' ? 'Processing' : 'Pending'}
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
                        <StatRow label="Original size" value={toHumanSize(activeItem.file.size)} />
                        <StatRow label="Dimensions" value={`${activeItem.width} x ${activeItem.height}px`} />
                      </div>
                    </div>
                    <div className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white p-4">
                      <PreviewPanel title="Compressed" src={activeItem.outputDataUrl} alt="Compressed" emptyLabel="Compress to preview output" />
                      {activeItem.outputBlob ? (
                        <div className="mt-3 space-y-1">
                          <StatRow label="Compressed size" value={toHumanSize(activeItem.outputSize)} highlight />
                          <StatRow label="Saved" value={`${toHumanSize(activeItem.file.size - activeItem.outputSize)} (${(((activeItem.file.size - activeItem.outputSize) / activeItem.file.size) * 100).toFixed(1)}%)`} />
                          <StatRow label="Format" value={format.toUpperCase()} />
                        </div>
                      ) : null}
                    </div>
                  </div>

                  <div className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
                    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                      <h3 className="text-base font-semibold text-slate-900">Result</h3>
                      <div className="flex flex-wrap gap-2">
                        <ActionBtn variant="secondary" onClick={() => downloadOne(activeItem)} disabled={!activeItem.outputBlob} icon={<Download className="h-4 w-4" />}>Download</ActionBtn>
                      </div>
                    </div>

                    <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                      <div className="min-w-0 wrap-break-word rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">Mode: {MODE_LABELS[mode]}</div>
                      <div className="min-w-0 wrap-break-word rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">Estimated output: {estimatedBytes ? toHumanSize(estimatedBytes) : '-'}</div>
                      <div className="min-w-0 wrap-break-word rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">Actual output: {activeItem.outputBlob ? toHumanSize(activeItem.outputSize) : '-'}</div>
                      <div className="min-w-0 wrap-break-word rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">Status: {activeItem.status === 'done' ? 'Success' : activeItem.status === 'error' ? 'Error' : activeItem.status}</div>
                    </div>

                    {activeItem.message ? (
                      <div className="mt-3">
                        <StatusBadge type={activeItem.status === 'error' ? 'error' : 'info'}>{activeItem.message}</StatusBadge>
                      </div>
                    ) : null}

                    {lastModeNote ? (
                      <p className="mt-3 inline-flex items-center gap-2 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-medium text-indigo-700">
                        <Sparkles className="h-3.5 w-3.5" />
                        {lastModeNote}
                      </p>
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
