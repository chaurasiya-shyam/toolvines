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

type Props = {
  tool: Tool;
  workflowConfig?: ToolAssistantSuggestion | null;
  onResultChange?: (result: ToolResultSummary | null) => void;
};

export default function ImageResizer({ tool, workflowConfig, onResultChange }: Props) {
  const { readFile, processImage, loading } = useImageProcessor();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState('');
  const [output, setOutput] = useState('');
  const [outputBlob, setOutputBlob] = useState<Blob | null>(null);
  const [origW, setOrigW] = useState(0);
  const [origH, setOrigH] = useState(0);
  const [width, setWidth] = useState(0);
  const [height, setHeight] = useState(0);
  const [quality, setQuality] = useState(90);
  const [locked, setLocked] = useState(true);

  const ratio = origW / Math.max(origH, 1);

  async function onFiles(files: File[]) {
    const nextFile = files[0];
    if (!nextFile) {
      return;
    }

    const image = await readFile(nextFile);
    setFile(nextFile);
    setPreview(image.src);
    setOrigW(image.width);
    setOrigH(image.height);
    setWidth(workflowConfig?.width ?? image.width);
    setHeight(workflowConfig?.height ?? image.height);
    setQuality(workflowConfig?.quality ?? 90);
    setOutput('');
    setOutputBlob(null);
  }

  function onWidth(nextWidth: number) {
    setWidth(nextWidth);
    if (locked) {
      setHeight(Math.max(1, Math.round(nextWidth / ratio)));
    }
  }

  function onHeight(nextHeight: number) {
    setHeight(nextHeight);
    if (locked) {
      setWidth(Math.max(1, Math.round(nextHeight * ratio)));
    }
  }

  async function resizeImage() {
    if (!preview || !file) {
      return;
    }

    const result = await processImage({
      src: preview,
      width,
      height,
      mimeType: file.type === 'image/png' ? 'image/png' : 'image/jpeg',
      quality,
    });

    setOutput(result.dataUrl);
    setOutputBlob(result.blob);
  }

  function reset() {
    setFile(null);
    setPreview('');
    setOutput('');
    setOutputBlob(null);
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
                <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500">Width (px)</label>
                <input type="number" min={1} value={width} onChange={(event) => onWidth(Number(event.target.value))} className="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm font-semibold" />
              </div>
              <div>
                <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500">Height (px)</label>
                <input type="number" min={1} value={height} onChange={(event) => onHeight(Number(event.target.value))} className="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm font-semibold" />
              </div>
              <div>
                <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500">Quality {quality}%</label>
                <input type="range" min={10} max={100} value={quality} onChange={(event) => setQuality(Number(event.target.value))} className="w-full accent-indigo-600" />
              </div>
              <div>
                <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500">Aspect ratio</label>
                <button type="button" onClick={() => setLocked(!locked)} className={`flex h-11 w-full items-center justify-center rounded-xl border text-sm font-semibold ${locked ? 'border-indigo-300 bg-indigo-50 text-indigo-700' : 'border-slate-200 bg-white text-slate-600'}`}>
                  {locked ? 'Locked' : 'Free'}
                </button>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap gap-3">
              <ActionBtn onClick={resizeImage} loading={loading} icon={<RefreshCw className="h-4 w-4" />}>Resize Image</ActionBtn>
              {outputBlob ? <ActionBtn variant="secondary" onClick={() => triggerDownload(outputBlob, `${tool.id}-${width}x${height}.${file?.type === 'image/png' ? 'png' : 'jpg'}`)} icon={<Download className="h-4 w-4" />}>Download</ActionBtn> : null}
              <ActionBtn variant="ghost" onClick={reset}>Start over</ActionBtn>
            </div>
            {outputBlob ? <div className="mt-4"><StatusBadge type="success">Image resized to {width}×{height}px.</StatusBadge></div> : null}
          </div>
        </>
      )}
    </div>
  );
}
