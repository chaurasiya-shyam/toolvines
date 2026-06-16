'use client';

import { ChevronDown, ImageIcon, Download, RefreshCw } from 'lucide-react';
import type { Tool } from '@/lib/catalog';
import { DropZone } from '@/components/tools/shared/DropZone';
import { ActionBtn } from '@/components/tools/shared/ActionBtn';
import { PreviewPanel } from '@/components/tools/shared/PreviewPanel';
import { StatRow } from '@/components/tools/shared/StatRow';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';
import { useImageProcessor } from '@/lib/hooks/useImageProcessor';
import { formatBytes, formatPercentChange, triggerDownload } from '@/lib/tool-utils';
import { useEffect, useState } from 'react';
import type { ToolAssistantSuggestion, ToolResultSummary } from '@/lib/tool-types';
import { errorStatus, type UiStatus } from '@/lib/ui-status';
import { clampInteger, IMAGE_LIMITS, parseIntegerInput, sanitizeDownloadFilename, validateImageProcessingOptions } from '@/lib/validation';

type ResizeSizeMode = 'quality' | 'exact-target' | 'max-limit' | 'size-range' | 'percentage';

type Props = {
  tool: Tool;
  workflowConfig?: ToolAssistantSuggestion | null;
  onResultChange?: (result: ToolResultSummary | null) => void;
};

export default function ImageResizer({ tool, workflowConfig, onResultChange }: Props) {
  const { readFile, processImage, loading, error: processorError, clearError } = useImageProcessor();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState('');
  const [output, setOutput] = useState('');
  const [outputBlob, setOutputBlob] = useState<Blob | null>(null);
  const [origW, setOrigW] = useState(0);
  const [origH, setOrigH] = useState(0);
  const [width, setWidth] = useState(0);
  const [height, setHeight] = useState(0);
  const [widthInput, setWidthInput] = useState('');
  const [heightInput, setHeightInput] = useState('');
  const [quality, setQuality] = useState(90);
  const [outputFormat, setOutputFormat] = useState<'jpeg' | 'png' | 'webp'>('jpeg');
  const [sizeMode, setSizeMode] = useState<ResizeSizeMode>('quality');
  const [targetKb, setTargetKb] = useState('50');
  const [maxKb, setMaxKb] = useState('50');
  const [rangeMinKb, setRangeMinKb] = useState('20');
  const [rangeMaxKb, setRangeMaxKb] = useState('50');
  const [percentageReduce, setPercentageReduce] = useState('40');
  const [minSizeKb, setMinSizeKb] = useState('');
  const [maxSizeKb, setMaxSizeKb] = useState('');
  const [sizeNote, setSizeNote] = useState('');
  const [locked, setLocked] = useState(true);
  const [status, setStatus] = useState<UiStatus>(null);

  const ratio = origW / Math.max(origH, 1);

  async function onFiles(files: File[]) {
    const nextFile = files[0];
    if (!nextFile) {
      return;
    }

    try {
      clearError();
      setStatus(null);
      const image = await readFile(nextFile);
      setFile(nextFile);
      setPreview(image.src);
      setOrigW(image.width);
      setOrigH(image.height);
      const nextWidth = clampInteger(workflowConfig?.width ?? image.width, IMAGE_LIMITS.minDimension, IMAGE_LIMITS.maxDimension, image.width);
      const nextHeight = clampInteger(workflowConfig?.height ?? image.height, IMAGE_LIMITS.minDimension, IMAGE_LIMITS.maxDimension, image.height);
      setWidth(nextWidth);
      setHeight(nextHeight);
      setWidthInput(String(nextWidth));
      setHeightInput(String(nextHeight));
      setQuality(clampInteger(workflowConfig?.quality ?? 90, IMAGE_LIMITS.minQuality, IMAGE_LIMITS.maxQuality, 90));
      if (workflowConfig?.format) {
        setOutputFormat(workflowConfig.format);
      }
      if (workflowConfig?.maxKb) {
        setSizeMode('max-limit');
        setMaxKb(String(workflowConfig.maxKb));
      }
      setOutput('');
      setOutputBlob(null);
    } catch (caughtError) {
      const message = caughtError instanceof Error ? caughtError.message : 'Could not read this image file.';
      setStatus(errorStatus(message));
      setFile(null);
      setPreview('');
      setOutput('');
      setOutputBlob(null);
      setWidthInput('');
      setHeightInput('');
      onResultChange?.(null);
    }
  }

  function commitWidth(rawValue: string) {
    const { value, error } = parseIntegerInput(rawValue, {
      label: 'Width',
      min: IMAGE_LIMITS.minDimension,
      max: IMAGE_LIMITS.maxDimension,
    });

    if (error || value === null) {
      return { error: error ?? 'Width is invalid.', value: null as number | null };
    }

    const nextWidth = value;
    setWidth(nextWidth);
    setWidthInput(String(nextWidth));
    if (locked) {
      const nextHeight = Math.max(1, Math.round(nextWidth / ratio));
      setHeight(nextHeight);
      setHeightInput(String(nextHeight));
    }
    return { error: null, value: nextWidth };
  }

  function commitHeight(rawValue: string) {
    const { value, error } = parseIntegerInput(rawValue, {
      label: 'Height',
      min: IMAGE_LIMITS.minDimension,
      max: IMAGE_LIMITS.maxDimension,
    });

    if (error || value === null) {
      return { error: error ?? 'Height is invalid.', value: null as number | null };
    }

    const nextHeight = value;
    setHeight(nextHeight);
    setHeightInput(String(nextHeight));
    if (locked) {
      const nextWidth = Math.max(1, Math.round(nextHeight * ratio));
      setWidth(nextWidth);
      setWidthInput(String(nextWidth));
    }
    return { error: null, value: nextHeight };
  }

  function onWidthBlur() {
    if (!widthInput.trim()) {
      setStatus(errorStatus('Width is required before resizing.'));
      return;
    }

    const committed = commitWidth(widthInput);
    if (committed.error) {
      setStatus(errorStatus(committed.error));
      return;
    }

    setStatus(null);
  }

  function onHeightBlur() {
    if (!heightInput.trim()) {
      setStatus(errorStatus('Height is required before resizing.'));
      return;
    }

    const committed = commitHeight(heightInput);
    if (committed.error) {
      setStatus(errorStatus(committed.error));
      return;
    }

    setStatus(null);
  }

  async function resizeImage() {
    if (!preview || !file) {
      setStatus(errorStatus('Upload an image before resizing.'));
      return;
    }

    const widthResult = commitWidth(widthInput);
    if (widthResult.error || widthResult.value === null) {
      setStatus(errorStatus(widthResult.error ?? 'Width is invalid.'));
      return;
    }

    const heightResult = commitHeight(heightInput);
    if (heightResult.error || heightResult.value === null) {
      setStatus(errorStatus(heightResult.error ?? 'Height is invalid.'));
      return;
    }

    const nextWidth = widthResult.value;
    const nextHeight = heightResult.value;

    const optionsError = validateImageProcessingOptions(nextWidth, nextHeight, quality);
    if (optionsError) {
      setStatus(errorStatus(optionsError));
      return;
    }

    const activeOutputFormat = workflowConfig?.format ?? outputFormat;
    const activeQuality = workflowConfig?.quality
      ? clampInteger(workflowConfig.quality, IMAGE_LIMITS.minQuality, IMAGE_LIMITS.maxQuality, quality)
      : quality;
    const activeSizeMode: ResizeSizeMode = workflowConfig?.maxKb ? 'max-limit' : sizeMode;
    const activeMaxKb = workflowConfig?.maxKb ? String(workflowConfig.maxKb) : maxKb;

    function parsePositive(raw: string, label: string) {
      const parsed = Number(raw.trim());
      if (!Number.isFinite(parsed) || parsed <= 0) {
        return { value: null as number | null, error: `${label} must be a positive number.` };
      }
      return { value: parsed, error: '' };
    }

    function kbToBytes(value: number) {
      return Math.round(value * 1024);
    }

    const globalMinParsed = minSizeKb.trim() ? parsePositive(minSizeKb, 'Min size (KB)') : { value: null, error: '' };
    if (globalMinParsed.error) {
      setStatus(errorStatus(globalMinParsed.error));
      return;
    }

    const globalMaxParsed = maxSizeKb.trim() ? parsePositive(maxSizeKb, 'Max size (KB)') : { value: null, error: '' };
    if (globalMaxParsed.error) {
      setStatus(errorStatus(globalMaxParsed.error));
      return;
    }

    const globalMinBytes = globalMinParsed.value !== null ? kbToBytes(globalMinParsed.value) : undefined;
    const globalMaxBytes = globalMaxParsed.value !== null ? kbToBytes(globalMaxParsed.value) : undefined;

    if (globalMinBytes !== undefined && globalMaxBytes !== undefined && globalMinBytes > globalMaxBytes) {
      setStatus(errorStatus('Min size (KB) cannot be greater than Max size (KB).'));
      return;
    }

    try {
      setStatus(null);
      const mimeType = `image/${activeOutputFormat}`;

      async function runAtQuality(q: number) {
        return processImage({
          src: preview,
          width: nextWidth,
          height: nextHeight,
          mimeType,
          quality: clampInteger(q, IMAGE_LIMITS.minQuality, IMAGE_LIMITS.maxQuality, quality),
        });
      }

      let best = await runAtQuality(activeQuality);
      let note = 'Output ready.';

      async function findBestForTarget(targetBytes: number) {
        let candidate = best;
        let diff = Math.abs(candidate.blob.size - targetBytes);
        for (let q = 95; q >= 5; q -= 2) {
          const trial = await runAtQuality(q);
          const trialDiff = Math.abs(trial.blob.size - targetBytes);
          if (trialDiff < diff) {
            candidate = trial;
            diff = trialDiff;
          }
        }
        return candidate;
      }

      async function findBestForMax(maxBytes: number) {
        let candidate: Awaited<ReturnType<typeof runAtQuality>> | null = null;
        for (let q = 95; q >= 5; q -= 2) {
          const trial = await runAtQuality(q);
          if (trial.blob.size <= maxBytes) {
            candidate = trial;
            break;
          }
        }
        return candidate;
      }

      if (activeSizeMode === 'exact-target') {
        const parsed = parsePositive(targetKb, 'Target size (KB)');
        if (parsed.error || parsed.value === null) {
          setStatus(errorStatus(parsed.error || 'Invalid target size.'));
          return;
        }
        best = await findBestForTarget(kbToBytes(parsed.value));
        note = `Best effort near ${parsed.value}KB.`;
      }

      if (activeSizeMode === 'max-limit') {
        const parsed = parsePositive(activeMaxKb, 'Max size (KB)');
        if (parsed.error || parsed.value === null) {
          setStatus(errorStatus(parsed.error || 'Invalid max size.'));
          return;
        }
        const matched = await findBestForMax(kbToBytes(parsed.value));
        if (matched) {
          best = matched;
          note = `Matched under ${parsed.value}KB.`;
        } else {
          best = await runAtQuality(5);
          note = `Best effort; could not reach under ${parsed.value}KB.`;
        }
      }

      if (activeSizeMode === 'size-range') {
        const minParsed = parsePositive(rangeMinKb, 'Range min (KB)');
        const maxParsed = parsePositive(rangeMaxKb, 'Range max (KB)');
        if (minParsed.error || minParsed.value === null) {
          setStatus(errorStatus(minParsed.error || 'Invalid range min.'));
          return;
        }
        if (maxParsed.error || maxParsed.value === null) {
          setStatus(errorStatus(maxParsed.error || 'Invalid range max.'));
          return;
        }
        if (minParsed.value >= maxParsed.value) {
          setStatus(errorStatus('Range min must be less than range max.'));
          return;
        }

        const minBytes = kbToBytes(minParsed.value);
        const maxBytes = kbToBytes(maxParsed.value);
        let matched: Awaited<ReturnType<typeof runAtQuality>> | null = null;
        for (let q = 95; q >= 5; q -= 2) {
          const trial = await runAtQuality(q);
          if (trial.blob.size >= minBytes && trial.blob.size <= maxBytes) {
            matched = trial;
            break;
          }
        }
        if (matched) {
          best = matched;
          note = `Matched ${minParsed.value}-${maxParsed.value}KB range.`;
        } else {
          best = await findBestForTarget((minBytes + maxBytes) / 2);
          note = 'Best effort near requested range.';
        }
      }

      if (activeSizeMode === 'percentage') {
        const parsed = parseIntegerInput(percentageReduce, { min: 1, max: 95, label: 'Percentage' });
        if (parsed.error || parsed.value === null) {
          setStatus(errorStatus(parsed.error || 'Invalid reduction percentage.'));
          return;
        }
        const targetBytes = Math.max(1024, Math.round(file.size * (1 - parsed.value / 100)));
        best = await findBestForTarget(targetBytes);
        note = `Best effort at ${parsed.value}% reduction target.`;
      }

      if (globalMaxBytes !== undefined && best.blob.size > globalMaxBytes) {
        const matched = await findBestForMax(globalMaxBytes);
        if (matched) {
          best = matched;
        } else {
          setStatus(errorStatus(`Best effort output is still above max ${maxSizeKb}KB.`));
          return;
        }
      }

      if (globalMinBytes !== undefined && best.blob.size < globalMinBytes) {
        let minMatched: Awaited<ReturnType<typeof runAtQuality>> | null = null;
        for (let q = 5; q <= 95; q += 2) {
          const trial = await runAtQuality(q);
          if (trial.blob.size >= globalMinBytes) {
            minMatched = trial;
            break;
          }
        }
        if (minMatched) {
          best = minMatched;
        } else {
          setStatus(errorStatus(`Best effort output is still below min ${minSizeKb}KB.`));
          return;
        }
      }

      setSizeNote(note);
      setOutput(best.dataUrl);
      setOutputBlob(best.blob);
    } catch (caughtError) {
      const message = caughtError instanceof Error ? caughtError.message : 'Could not resize image. Please try again.';
      setStatus(errorStatus(message));
    }
  }

  function reset() {
    clearError();
    setStatus(null);
    setFile(null);
    setPreview('');
    setOutput('');
    setOutputBlob(null);
    setWidthInput('');
    setHeightInput('');
    setSizeNote('');
    onResultChange?.(null);
  }

  const outputSize = outputBlob?.size ?? 0;
  const inputSize = file?.size ?? 0;

  useEffect(() => {
    if (!onResultChange || !file || !outputBlob) {
      return;
    }

    const result: ToolResultSummary = {
      title: `${tool.name} output ready`,
      inputSizeBytes: file.size,
      outputSizeBytes: outputBlob.size,
      inputDimensions: `${origW}x${origH}`,
      outputDimensions: `${width}x${height}`,
      percentSaved: ((file.size - outputBlob.size) / file.size) * 100,
      outputFormat: workflowConfig?.format ?? outputFormat,
      modeLabel: 'Dimension resize',
      targetLabel: `${width}x${height}px`,
      statusLabel: 'Output ready',
      outputCount: 1,
    };

    onResultChange(result);
  }, [file, outputBlob, onResultChange, origH, origW, outputFormat, tool.name, width, height, workflowConfig]);

  return (
    <div className="min-w-0 w-full max-w-full space-y-5">
      {!file ? (
        <DropZone accept="image/png,image/jpeg,image/webp" onFiles={onFiles} label="Drop your image here" sublabel="JPG, PNG, WebP supported" icon={<ImageIcon className="h-5 w-5" />} />
      ) : (
        <>
          <div className="grid min-w-0 gap-4 sm:grid-cols-2">
            <div className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white p-4">
              <PreviewPanel title="Original" src={preview} alt="Original" emptyLabel="Upload an image to begin" />
              <div className="mt-3 space-y-1">
                <StatRow label="Size" value={formatBytes(inputSize)} />
                <StatRow label="Dimensions" value={`${origW} × ${origH}px`} />
              </div>
            </div>

            <div className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white p-4">
              <PreviewPanel title="Output" src={output} alt="Resized" emptyLabel="Preview appears here" />
              {outputBlob ? (
                <div className="mt-3 space-y-1">
                  <StatRow label="Size" value={formatBytes(outputSize)} />
                  <StatRow label="Dimensions" value={`${width} × ${height}px`} highlight />
                  <StatRow label="Change" value={formatPercentChange(outputSize, inputSize)} />
                </div>
              ) : null}
            </div>
          </div>

          <div className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
            {workflowConfig?.maxKb || workflowConfig?.quality || workflowConfig?.format ? (
              <p className="mb-4 inline-flex max-w-full flex-wrap rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                Preset active: {workflowConfig?.maxKb ? `max ${workflowConfig.maxKb}KB` : '-'}
                {workflowConfig?.quality ? ` | quality ${workflowConfig.quality}%` : ''}
                {workflowConfig?.format ? ` | ${workflowConfig.format.toUpperCase()}` : ''}
              </p>
            ) : null}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="tv-label">Width (px)</label>
                <input type="text" inputMode="numeric" pattern="[0-9]*" value={widthInput} onChange={(event) => { setWidthInput(event.target.value); if (status?.type === 'error') setStatus(null); }} onBlur={onWidthBlur} className="tv-input font-semibold" />
              </div>
              <div>
                <label className="tv-label">Height (px)</label>
                <input type="text" inputMode="numeric" pattern="[0-9]*" value={heightInput} onChange={(event) => { setHeightInput(event.target.value); if (status?.type === 'error') setStatus(null); }} onBlur={onHeightBlur} className="tv-input font-semibold" />
              </div>
              <div>
                <label className="tv-label">Quality {quality}%</label>
                <input type="range" min={10} max={100} value={quality} onChange={(event) => { setQuality(Number(event.target.value)); if (status?.type === 'error') setStatus(null); }} className="mt-1 w-full accent-indigo-600" />
              </div>
              <div>
                <label className="tv-label">Aspect ratio</label>
                <button type="button" onClick={() => { setLocked(!locked); if (status?.type === 'error') setStatus(null); }} className={`flex min-h-11 w-full items-center justify-center rounded-xl border text-sm font-semibold ${locked ? 'border-indigo-300 bg-indigo-50 text-indigo-700' : 'border-slate-300 bg-white text-slate-700'}`}>
                  {locked ? 'Locked' : 'Free'}
                </button>
              </div>
            </div>

            <div className="mt-4 min-w-0 sm:max-w-md">
              <label className="tv-label">Output format</label>
              <div className="flex flex-wrap gap-2">
                {(['jpeg', 'png', 'webp'] as const).map((value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setOutputFormat(value)}
                    className={`min-h-11 min-w-0 flex-1 rounded-xl border px-4 py-2.5 text-xs font-semibold uppercase sm:min-w-24 sm:flex-none ${
                      outputFormat === value
                        ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                        : 'border-slate-300 bg-white text-slate-700 hover:border-indigo-200 hover:text-indigo-700'
                    }`}
                  >
                    {value}
                  </button>
                ))}
              </div>
            </div>

            <details className="group mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3">
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 text-sm font-semibold text-slate-800">
                Advanced size targeting
                <ChevronDown className="h-4 w-4 text-slate-500 transition-transform group-open:rotate-180" />
              </summary>

              <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <div className="min-w-0">
                  <label className="tv-label">Size mode</label>
                  <select value={sizeMode} onChange={(event) => setSizeMode(event.target.value as ResizeSizeMode)} className="tv-input">
                    <option value="quality">Quality-based</option>
                    <option value="exact-target">Exact target (best effort)</option>
                    <option value="max-limit">Maximum size limit</option>
                    <option value="size-range">Size range</option>
                    <option value="percentage">Percentage reduction</option>
                  </select>
                </div>
                <div className="min-w-0 sm:col-span-2 xl:col-span-1">
                  <label className="tv-label">Quick targets</label>
                  <div className="flex flex-wrap gap-2">
                    {[20, 50, 100].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => {
                          setSizeMode('max-limit');
                          setMaxKb(String(preset));
                        }}
                        className="min-h-11 min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:border-indigo-200 hover:text-indigo-700 sm:min-w-24 sm:flex-none"
                      >
                        {preset}KB
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {sizeMode === 'exact-target' ? (
                <div className="mt-4 max-w-xs">
                  <label className="tv-label">Target size (KB)</label>
                  <input type="text" inputMode="decimal" value={targetKb} onChange={(event) => setTargetKb(event.target.value)} className="tv-input" />
                </div>
              ) : null}

              {sizeMode === 'max-limit' ? (
                <div className="mt-4 max-w-xs">
                  <label className="tv-label">Max size (KB)</label>
                  <input type="text" inputMode="decimal" value={maxKb} onChange={(event) => setMaxKb(event.target.value)} className="tv-input" />
                </div>
              ) : null}

              {sizeMode === 'size-range' ? (
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="tv-label">Range min (KB)</label>
                    <input type="text" inputMode="decimal" value={rangeMinKb} onChange={(event) => setRangeMinKb(event.target.value)} className="tv-input" />
                  </div>
                  <div>
                    <label className="tv-label">Range max (KB)</label>
                    <input type="text" inputMode="decimal" value={rangeMaxKb} onChange={(event) => setRangeMaxKb(event.target.value)} className="tv-input" />
                  </div>
                </div>
              ) : null}

              {sizeMode === 'percentage' ? (
                <div className="mt-4 max-w-xs">
                  <label className="tv-label">Reduce by (%)</label>
                  <input type="text" inputMode="numeric" value={percentageReduce} onChange={(event) => setPercentageReduce(event.target.value)} className="tv-input" />
                </div>
              ) : null}

              <div className="mt-4 rounded-xl border border-slate-200 bg-white p-4">
                <p className="text-sm font-semibold text-slate-800">Global file size constraints (KB)</p>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="tv-label">Min size (KB)</label>
                    <input type="text" inputMode="decimal" value={minSizeKb} onChange={(event) => setMinSizeKb(event.target.value)} className="tv-input" placeholder="Optional" />
                  </div>
                  <div>
                    <label className="tv-label">Max size (KB)</label>
                    <input type="text" inputMode="decimal" value={maxSizeKb} onChange={(event) => setMaxSizeKb(event.target.value)} className="tv-input" placeholder="Optional" />
                  </div>
                </div>
              </div>
            </details>

            <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <ActionBtn onClick={resizeImage} loading={loading} icon={<RefreshCw className="h-4 w-4" />}>Resize Image</ActionBtn>
              {outputBlob ? <ActionBtn variant="secondary" onClick={() => triggerDownload(outputBlob, sanitizeDownloadFilename(`${tool.id}-${width}x${height}.${outputFormat === 'jpeg' ? 'jpg' : outputFormat}`, `${tool.id}.jpg`))} icon={<Download className="h-4 w-4" />}>Download</ActionBtn> : null}
              <ActionBtn variant="ghost" onClick={reset}>Start over</ActionBtn>
            </div>
            {status ? <div className="mt-4"><StatusBadge type={status.type}>{status.message}</StatusBadge></div> : null}
            {processorError && !status ? <div className="mt-4"><StatusBadge type="error">{processorError}</StatusBadge></div> : null}
            {outputBlob ? <div className="mt-4"><StatusBadge type="success">Image resized to {width}×{height}px.</StatusBadge></div> : null}
            {sizeNote ? <div className="mt-3"><StatusBadge type="info">{sizeNote}</StatusBadge></div> : null}
          </div>
        </>
      )}
    </div>
  );
}
