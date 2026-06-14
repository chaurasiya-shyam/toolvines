'use client';

import { ImageIcon, Download, RefreshCw } from 'lucide-react';
import type { Tool } from '@/lib/mock-data';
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

    try {
      setStatus(null);
      const result = await processImage({
        src: preview,
        width: nextWidth,
        height: nextHeight,
        mimeType: file.type === 'image/png' ? 'image/png' : 'image/jpeg',
        quality,
      });

      setOutput(result.dataUrl);
      setOutputBlob(result.blob);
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
      outputFormat: file.type,
    };

    onResultChange(result);
  }, [file, outputBlob, onResultChange, origH, origW, tool.name, width, height]);

  return (
    <div className="space-y-5">
      {!file ? (
        <DropZone accept="image/png,image/jpeg,image/webp" onFiles={onFiles} label="Drop your image here" sublabel="JPG, PNG, WebP supported" icon={<ImageIcon className="h-5 w-5" />} />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr]">
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <PreviewPanel title="Original" src={preview} alt="Original" emptyLabel="Upload an image to begin" />
              <div className="mt-3 space-y-1">
                <StatRow label="Size" value={formatBytes(inputSize)} />
                <StatRow label="Dimensions" value={`${origW} × ${origH}px`} />
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4">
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

          <div className="rounded-2xl border border-slate-200 bg-white p-5">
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

            <div className="mt-5 flex flex-wrap gap-3">
              <ActionBtn onClick={resizeImage} loading={loading} icon={<RefreshCw className="h-4 w-4" />}>Resize Image</ActionBtn>
              {outputBlob ? <ActionBtn variant="secondary" onClick={() => triggerDownload(outputBlob, sanitizeDownloadFilename(`${tool.id}-${width}x${height}.${file?.type === 'image/png' ? 'png' : 'jpg'}`, `${tool.id}.jpg`))} icon={<Download className="h-4 w-4" />}>Download</ActionBtn> : null}
              <ActionBtn variant="ghost" onClick={reset}>Start over</ActionBtn>
            </div>
            {status ? <div className="mt-4"><StatusBadge type={status.type}>{status.message}</StatusBadge></div> : null}
            {processorError && !status ? <div className="mt-4"><StatusBadge type="error">{processorError}</StatusBadge></div> : null}
            {outputBlob ? <div className="mt-4"><StatusBadge type="success">Image resized to {width}×{height}px.</StatusBadge></div> : null}
          </div>
        </>
      )}
    </div>
  );
}
