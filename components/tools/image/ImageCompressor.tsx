'use client';

import { Download, ImageIcon, ZapIcon } from 'lucide-react';
import { useState } from 'react';
import type { Tool } from '@/lib/mock-data';
import { ActionBtn } from '@/components/tools/shared/ActionBtn';
import { DropZone } from '@/components/tools/shared/DropZone';
import { PreviewPanel } from '@/components/tools/shared/PreviewPanel';
import { StatRow } from '@/components/tools/shared/StatRow';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';
import { useImageProcessor } from '@/lib/hooks/useImageProcessor';
import { formatBytes, triggerDownload } from '@/lib/tool-utils';
import type { ToolAssistantSuggestion, ToolResultSummary } from '@/lib/tool-types';
import { errorStatus, type UiStatus } from '@/lib/ui-status';
import { useEffect } from 'react';
import { clampInteger, IMAGE_LIMITS, sanitizeDownloadFilename, validateImageProcessingOptions } from '@/lib/validation';

type Props = {
  tool: Tool;
  workflowConfig?: ToolAssistantSuggestion | null;
  onResultChange?: (result: ToolResultSummary | null) => void;
};

export default function ImageCompressor({ tool, workflowConfig, onResultChange }: Props) {
  const { readFile, processImage, loading, error: processorError, clearError } = useImageProcessor();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState('');
  const [output, setOutput] = useState('');
  const [outputBlob, setOutputBlob] = useState<Blob | null>(null);
  const [quality, setQuality] = useState(72);
  const [format, setFormat] = useState<'jpeg' | 'png' | 'webp'>('jpeg');
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
  const [targetKb, setTargetKb] = useState<number | null>(null);
  const [status, setStatus] = useState<UiStatus>(null);

  function qualityFromMaxKb(maxKb: number, inputSizeBytes: number) {
    const ratio = (maxKb * 1024) / Math.max(inputSizeBytes, 1);
    return Math.min(95, Math.max(10, Math.round(ratio * 100)));
  }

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
      setDimensions({
        width: clampInteger(workflowConfig?.width ?? image.width, IMAGE_LIMITS.minDimension, IMAGE_LIMITS.maxDimension, image.width),
        height: clampInteger(workflowConfig?.height ?? image.height, IMAGE_LIMITS.minDimension, IMAGE_LIMITS.maxDimension, image.height),
      });
      setOutput('');
      setOutputBlob(null);
      setFormat(workflowConfig?.format ?? (nextFile.type === 'image/png' ? 'png' : 'jpeg'));
      if (workflowConfig?.quality) {
        setQuality(clampInteger(workflowConfig.quality, IMAGE_LIMITS.minQuality, IMAGE_LIMITS.maxQuality, 72));
        setTargetKb(null);
      } else if (workflowConfig?.maxKb) {
        setTargetKb(workflowConfig.maxKb);
        setQuality(qualityFromMaxKb(workflowConfig.maxKb, nextFile.size));
      } else {
        setTargetKb(null);
      }
    } catch (caughtError) {
      const message = caughtError instanceof Error ? caughtError.message : 'Could not read this image file.';
      setStatus(errorStatus(message));
      setFile(null);
      setPreview('');
      setOutput('');
      setOutputBlob(null);
      onResultChange?.(null);
    }
  }

  function applyTargetSize(nextTargetKb: number) {
    setTargetKb(nextTargetKb);
    if (!file) {
      return;
    }

    setQuality(qualityFromMaxKb(nextTargetKb, file.size));
  }

  async function compress() {
    if (!preview || !file) {
      setStatus(errorStatus('Upload an image before compressing.'));
      return;
    }

    const optionsError = validateImageProcessingOptions(dimensions.width, dimensions.height, quality);
    if (optionsError) {
      setStatus(errorStatus(optionsError));
      return;
    }

    try {
      setStatus(null);
      const result = await processImage({
        src: preview,
        width: dimensions.width,
        height: dimensions.height,
        mimeType: `image/${format}`,
        quality,
      });

      setOutput(result.dataUrl);
      setOutputBlob(result.blob);
    } catch (caughtError) {
      const message = caughtError instanceof Error ? caughtError.message : 'Could not compress image. Please try again.';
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
    onResultChange?.(null);
  }

  const saved = file && outputBlob ? file.size - outputBlob.size : 0;
  const savedPercent = file && outputBlob ? ((saved / file.size) * 100).toFixed(1) : '0.0';

  useEffect(() => {
    if (!onResultChange || !file || !outputBlob) {
      return;
    }

    const percent = ((file.size - outputBlob.size) / file.size) * 100;
    onResultChange({
      title: `${tool.name} output ready`,
      inputSizeBytes: file.size,
      outputSizeBytes: outputBlob.size,
      inputDimensions: `${dimensions.width}x${dimensions.height}`,
      outputDimensions: `${dimensions.width}x${dimensions.height}`,
      percentSaved: percent,
      outputFormat: format,
    });
  }, [dimensions.height, dimensions.width, file, format, onResultChange, outputBlob, tool.name]);

  return (
    <div className="space-y-5">
      {!file ? (
        <DropZone accept="image/png,image/jpeg,image/webp" onFiles={onFiles} label="Drop your image to compress" sublabel="JPG, PNG, WebP — processed in browser" icon={<ImageIcon className="h-5 w-5" />} />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <PreviewPanel title="Original" src={preview} alt="Original" emptyLabel="Original preview" />
              <div className="mt-3 space-y-1">
                <StatRow label="Size" value={formatBytes(file.size)} />
                <StatRow label="Type" value={file.type} />
              </div>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <PreviewPanel title="Compressed" src={output} alt="Compressed" emptyLabel="Preview after compression" />
              {outputBlob ? (
                <div className="mt-3 space-y-1">
                  <StatRow label="File size" value={formatBytes(outputBlob.size)} highlight />
                  <StatRow label="Saved" value={`${formatBytes(saved)} (${savedPercent}%)`} />
                </div>
              ) : null}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="tv-label">Quality - {quality}%</label>
                <input
                  type="range"
                  min={IMAGE_LIMITS.minQuality}
                  max={IMAGE_LIMITS.maxQuality}
                  value={quality}
                  onChange={(event) => {
                    setTargetKb(null);
                    setQuality(Number(event.target.value));
                    if (status?.type === 'error') {
                      setStatus(null);
                    }
                  }}
                  className="mt-1 w-full accent-indigo-600"
                />
              </div>
              <div>
                <label className="tv-label">Output format</label>
                <div className="flex gap-2">
                  {(['jpeg', 'png', 'webp'] as const).map((value) => (
                    <button key={value} type="button" onClick={() => { setFormat(value); if (status?.type === 'error') setStatus(null); }} className={`min-h-11 flex-1 rounded-xl border py-2.5 text-xs font-semibold uppercase ${format === value ? 'border-indigo-500 bg-indigo-50 text-indigo-700' : 'border-slate-300 bg-white text-slate-700'}`}>
                      {value}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="tv-label">Preset targets</label>
                <div className="flex gap-2">
                  {[20, 30, 50, 100, 200].map((sizeTarget) => (
                    <button
                      key={sizeTarget}
                      type="button"
                      onClick={() => {
                        applyTargetSize(sizeTarget);
                        if (status?.type === 'error') {
                          setStatus(null);
                        }
                      }}
                      className={`min-h-11 flex-1 rounded-xl border py-2.5 text-xs font-semibold ${
                        targetKb === sizeTarget
                          ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                          : 'border-slate-300 bg-white text-slate-700 hover:border-indigo-200 hover:text-indigo-700'
                      }`}
                    >
                      {sizeTarget}KB
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="mt-5 flex flex-wrap gap-3">
              <ActionBtn onClick={compress} loading={loading} icon={<ZapIcon className="h-4 w-4" />}>Compress Image</ActionBtn>
              {outputBlob ? <ActionBtn variant="secondary" onClick={() => triggerDownload(outputBlob, sanitizeDownloadFilename(`${tool.id}.${format}`, `${tool.id}.jpg`))} icon={<Download className="h-4 w-4" />}>Download</ActionBtn> : null}
              <ActionBtn variant="ghost" onClick={reset}>Start over</ActionBtn>
            </div>
            {status ? <div className="mt-4"><StatusBadge type={status.type}>{status.message}</StatusBadge></div> : null}
            {processorError && !status ? <div className="mt-4"><StatusBadge type="error">{processorError}</StatusBadge></div> : null}
            {outputBlob ? <div className="mt-4"><StatusBadge type="success">Reduced by {savedPercent}%.</StatusBadge></div> : null}
          </div>
        </>
      )}
    </div>
  );
}
