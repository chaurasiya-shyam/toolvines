'use client';

import { Download, ImageIcon, RefreshCcw, Shuffle } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { Tool } from '@/lib/catalog';
import { ActionBtn } from '@/components/tools/shared/ActionBtn';
import { DropZone } from '@/components/tools/shared/DropZone';
import { PreviewPanel } from '@/components/tools/shared/PreviewPanel';
import { ResultsSummaryCard } from '@/components/tools/shared/ResultsSummaryCard';
import { StatRow } from '@/components/tools/shared/StatRow';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';
import { formatBytes, triggerDownload } from '@/lib/tool-utils';
import type { ToolAssistantSuggestion, ToolResultSummary } from '@/lib/tool-types';
import { errorStatus, infoStatus, successStatus, type UiStatus } from '@/lib/ui-status';
import { clampInteger, sanitizeDownloadFilename } from '@/lib/validation';

type OutputFormat = 'jpg' | 'png' | 'webp' | 'avif' | 'bmp' | 'tiff';
type ItemStatus = 'pending' | 'processing' | 'done' | 'error';

type BatchItem = {
  id: string;
  file: File;
  src: string;
  width: number;
  height: number;
  inputLabel: string;
  outputBlob: Blob | null;
  outputDataUrl: string;
  outputSize: number;
  outputFormat: OutputFormat | null;
  status: ItemStatus;
  message?: string;
};

type Props = {
  tool: Tool;
  workflowConfig?: ToolAssistantSuggestion | null;
  onResultChange?: (result: ToolResultSummary | null) => void;
};

const ACCEPTED_INPUT = 'image/jpeg,image/png,image/webp,image/avif,image/bmp,image/tiff,.jpg,.jpeg,.png,.webp,.avif,.bmp,.tif,.tiff';

function formatToMime(format: OutputFormat): string {
  switch (format) {
    case 'jpg':
      return 'image/jpeg';
    case 'png':
      return 'image/png';
    case 'webp':
      return 'image/webp';
    case 'avif':
      return 'image/avif';
    case 'bmp':
      return 'image/bmp';
    case 'tiff':
      return 'image/tiff';
    default:
      return 'image/png';
  }
}

function normalizeInputLabel(file: File): string {
  const mime = file.type.toLowerCase();
  if (mime === 'image/jpeg') {
    return 'JPG';
  }
  if (mime === 'image/png') {
    return 'PNG';
  }
  if (mime === 'image/webp') {
    return 'WebP';
  }
  if (mime === 'image/avif') {
    return 'AVIF';
  }
  if (mime === 'image/bmp') {
    return 'BMP';
  }
  if (mime === 'image/tiff') {
    return 'TIFF';
  }

  const lowered = file.name.toLowerCase();
  if (lowered.endsWith('.jpg') || lowered.endsWith('.jpeg')) {
    return 'JPG';
  }
  if (lowered.endsWith('.png')) {
    return 'PNG';
  }
  if (lowered.endsWith('.webp')) {
    return 'WebP';
  }
  if (lowered.endsWith('.avif')) {
    return 'AVIF';
  }
  if (lowered.endsWith('.bmp')) {
    return 'BMP';
  }
  if (lowered.endsWith('.tif') || lowered.endsWith('.tiff')) {
    return 'TIFF';
  }

  return 'Unknown';
}

function outputFormatLabel(format: OutputFormat): string {
  switch (format) {
    case 'jpg':
      return 'JPG';
    case 'png':
      return 'PNG';
    case 'webp':
      return 'WebP';
    case 'avif':
      return 'AVIF';
    case 'bmp':
      return 'BMP';
    case 'tiff':
      return 'TIFF';
    default:
      return 'PNG';
  }
}

function createOutputName(fileName: string, format: OutputFormat): string {
  const base = fileName.replace(/\.[^.]+$/, '');
  const extension = format === 'jpg' ? 'jpg' : format;
  return sanitizeDownloadFilename(`${base}-converted.${extension}`, `converted.${extension}`);
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('Could not read file.'));
    reader.readAsDataURL(file);
  });
}

function readImageElement(src: string, file?: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => {
      const ext = file?.name.split('.').pop()?.toLowerCase();
      if (ext === 'heic' || ext === 'heif') {
        reject(
          new Error(
            'HEIC/HEIF images are not natively supported by your browser. A dedicated WebAssembly (WASM) decoder is required to convert Apple HEIC files on this browser.'
          )
        );
      } else if (ext === 'avif') {
        reject(
          new Error(
            'AVIF images are not natively decodable in your current browser. Please try another browser (like Chrome or Firefox) or convert it to a supported format.'
          )
        );
      } else {
        reject(new Error('This image format is not decodable in the current browser.'));
      }
    };
    image.src = src;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, mimeType: string, quality?: number): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob ?? null), mimeType, quality);
  });
}

async function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('Could not generate output preview.'));
    reader.readAsDataURL(blob);
  });
}

export default function UniversalImageConverter({ tool, workflowConfig, onResultChange }: Props) {
  const [items, setItems] = useState<BatchItem[]>([]);
  const [activeId, setActiveId] = useState('');
  const [targetFormat, setTargetFormat] = useState<OutputFormat>(() => {
    if (workflowConfig?.universalFormat === 'jpeg') {
      return 'jpg';
    }
    if (workflowConfig?.universalFormat === 'png') {
      return 'png';
    }
    if (workflowConfig?.universalFormat === 'webp') {
      return 'webp';
    }
    if (workflowConfig?.universalFormat === 'avif') {
      return 'avif';
    }
    if (workflowConfig?.universalFormat === 'bmp') {
      return 'bmp';
    }
    if (workflowConfig?.universalFormat === 'tiff') {
      return 'tiff';
    }

    if (workflowConfig?.format === 'jpeg') {
      return 'jpg';
    }
    if (workflowConfig?.format === 'png') {
      return 'png';
    }
    if (workflowConfig?.format === 'webp') {
      return 'webp';
    }
    return 'png';
  });
  const [quality, setQuality] = useState(clampInteger(workflowConfig?.quality ?? 88, 5, 100, 88));
  const [running, setRunning] = useState(false);
  const [status, setStatus] = useState<UiStatus>(null);

  const doneItems = useMemo(() => items.filter((item) => item.status === 'done' && item.outputBlob), [items]);
  const activeItem = useMemo(() => items.find((item) => item.id === activeId) ?? null, [items, activeId]);

  const totalInputBytes = useMemo(() => items.reduce((sum, item) => sum + item.file.size, 0), [items]);
  const totalOutputBytes = useMemo(() => doneItems.reduce((sum, item) => sum + item.outputSize, 0), [doneItems]);
  const percentSaved = totalInputBytes > 0 ? ((totalInputBytes - totalOutputBytes) / totalInputBytes) * 100 : 0;
  const usesLossyQuality = targetFormat === 'jpg' || targetFormat === 'webp' || targetFormat === 'avif';

  async function onFiles(files: File[]) {
    if (!files.length) {
      return;
    }

    try {
      setStatus(null);
      const prepared = await Promise.all(
        files.map(async (file, index) => {
          const src = await fileToDataUrl(file);
          const image = await readImageElement(src, file);

          return {
            id: `${Date.now()}-${index}-${file.name}`,
            file,
            src,
            width: image.width,
            height: image.height,
            inputLabel: normalizeInputLabel(file),
            outputBlob: null,
            outputDataUrl: '',
            outputSize: 0,
            outputFormat: null,
            status: 'pending' as ItemStatus,
          };
        }),
      );

      setItems(prepared);
      setActiveId(prepared[0]?.id ?? '');
      setStatus(infoStatus(`${prepared.length} file(s) are ready for conversion.`));
      onResultChange?.(null);
    } catch (caughtError) {
      const message = caughtError instanceof Error ? caughtError.message : 'Failed to load files.';
      setItems([]);
      setActiveId('');
      setStatus(errorStatus(message));
      onResultChange?.(null);
    }
  }

  async function convertOne(item: BatchItem) {
    const image = await readImageElement(item.src, item.file);
    const canvas = document.createElement('canvas');
    canvas.width = image.width;
    canvas.height = image.height;

    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Canvas context not available.');
    }

    if (targetFormat === 'jpg') {
      context.fillStyle = '#FFFFFF';
      context.fillRect(0, 0, canvas.width, canvas.height);
    }
    context.drawImage(image, 0, 0);

    const preferredMime = formatToMime(targetFormat);
    const preferredQuality = usesLossyQuality ? quality / 100 : undefined;
    let outputBlob = await canvasToBlob(canvas, preferredMime, preferredQuality);
    let finalFormat: OutputFormat = targetFormat;
    let note = `Converted to ${outputFormatLabel(targetFormat)}.`;

    if (!outputBlob) {
      outputBlob = await canvasToBlob(canvas, 'image/png');
      if (!outputBlob) {
        throw new Error('Could not generate output in this browser.');
      }
      finalFormat = 'png';
      note = `Requested ${outputFormatLabel(targetFormat)} is not supported by this browser. Fallback output used PNG.`;
    }

    return {
      outputBlob,
      outputDataUrl: await blobToDataUrl(outputBlob),
      outputSize: outputBlob.size,
      outputFormat: finalFormat,
      message: note,
    };
  }

  async function convertAll() {
    if (!items.length) {
      setStatus(errorStatus('Upload files before converting.'));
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
            outputBlob: converted.outputBlob,
            outputDataUrl: converted.outputDataUrl,
            outputSize: converted.outputSize,
            outputFormat: converted.outputFormat,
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
        setStatus(errorStatus('No file was converted. Try another output format.'));
      } else {
        setStatus(successStatus(`${successCount} file(s) converted successfully.`));
      }
    } finally {
      setRunning(false);
    }
  }

  function resetAll() {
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
    triggerDownload(zipBlob, sanitizeDownloadFilename(`${tool.id}-outputs.zip`, 'converted-images.zip'));
  }

  useEffect(() => {
    if (!onResultChange) {
      return;
    }

    if (!doneItems.length) {
      onResultChange(null);
      return;
    }

    onResultChange({
      title: `${tool.name} output ready`,
      inputSizeBytes: totalInputBytes,
      outputSizeBytes: totalOutputBytes,
      percentSaved,
      outputFormat: outputFormatLabel(targetFormat),
      modeLabel: 'Universal format conversion',
      targetLabel: `Target ${outputFormatLabel(targetFormat)}`,
      statusLabel: `${doneItems.length}/${items.length} complete`,
      outputCount: doneItems.length,
    });
  }, [doneItems, items.length, onResultChange, percentSaved, targetFormat, tool.name, totalInputBytes, totalOutputBytes]);

  return (
    <div className="min-w-0 w-full max-w-full space-y-5">
      {!items.length ? (
        <DropZone
          accept={ACCEPTED_INPUT}
          multiple
          onFiles={onFiles}
          label="Drop JPG, PNG, WebP, AVIF, BMP, or TIFF images"
          sublabel="Batch conversion runs in your browser with instant previews"
          icon={<ImageIcon className="h-5 w-5" />}
        />
      ) : (
        <>
          <div className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className="tv-label">Output format</label>
                <select value={targetFormat} onChange={(event) => setTargetFormat(event.target.value as OutputFormat)} className="tv-input">
                  <option value="jpg">JPG</option>
                  <option value="png">PNG</option>
                  <option value="webp">WebP</option>
                  <option value="avif">AVIF</option>
                  <option value="bmp">BMP</option>
                  <option value="tiff">TIFF</option>
                </select>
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
                  disabled={!usesLossyQuality}
                />
              </div>
            </div>

            <div className="text-xs text-slate-600 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
              Browser support for AVIF, BMP, and TIFF export can vary. When unsupported, the converter auto-falls back to PNG and shows a note per file.
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <ActionBtn onClick={convertAll} loading={running} icon={<Shuffle className="h-4 w-4" />}>Convert Files</ActionBtn>
              <ActionBtn variant="secondary" onClick={downloadAll} disabled={!doneItems.length} icon={<Download className="h-4 w-4" />}>
                {doneItems.length > 1 ? 'Download ZIP' : 'Download Output'}
              </ActionBtn>
              <ActionBtn variant="ghost" onClick={resetAll} icon={<RefreshCcw className="h-4 w-4" />}>Start over</ActionBtn>
            </div>

            {status ? <StatusBadge type={status.type}>{status.message}</StatusBadge> : null}
          </div>

          <ResultsSummaryCard
            result={doneItems.length ? {
              title: `${tool.name} results ready`,
              inputSizeBytes: totalInputBytes,
              outputSizeBytes: totalOutputBytes,
              percentSaved,
              outputFormat: outputFormatLabel(targetFormat),
              modeLabel: 'Universal format conversion',
              targetLabel: `Target ${outputFormatLabel(targetFormat)}`,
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
                        <StatRow label="Input size" value={formatBytes(activeItem.file.size)} />
                        <StatRow label="Resolution" value={`${activeItem.width} x ${activeItem.height}px`} />
                        <StatRow label="Input format" value={activeItem.inputLabel} />
                      </div>
                    </div>

                    <div className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white p-4">
                      <PreviewPanel title="Converted" src={activeItem.outputDataUrl} alt="Converted" emptyLabel="Convert files to preview output" />
                      {activeItem.outputBlob ? (
                        <div className="mt-3 space-y-1">
                          <StatRow label="Output size" value={formatBytes(activeItem.outputSize)} highlight />
                          <StatRow label="Output format" value={activeItem.outputFormat ? outputFormatLabel(activeItem.outputFormat) : '-'} />
                          <StatRow label="Resolution" value={`${activeItem.width} x ${activeItem.height}px`} />
                        </div>
                      ) : null}
                    </div>
                  </div>

                  <div className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-3">
                    <ActionBtn variant="secondary" onClick={() => downloadOne(activeItem)} disabled={!activeItem.outputBlob} icon={<Download className="h-4 w-4" />}>
                      Download Selected
                    </ActionBtn>
                    {activeItem.message ? <StatusBadge type={activeItem.status === 'error' ? 'error' : 'info'}>{activeItem.message}</StatusBadge> : null}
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
