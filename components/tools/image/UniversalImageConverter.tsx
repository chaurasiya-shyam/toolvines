'use client';

import { useRevealResult } from '@/lib/hooks/useRevealResult';
import { Download, ImageIcon, RefreshCcw, Shuffle, Sparkles } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useToolState } from '@/hooks/useToolState';
import { fitToSize } from '@/lib/image/target-size';
import type { Tool } from '@/lib/catalog';
import { DropZone } from '@/components/tools/shared/DropZone';
import { PreviewPanel } from '@/components/tools/shared/PreviewPanel';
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
  /** Settings the output was made with; a result made with other settings is shown as pending. */
  settingsKey?: string;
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

function encodeTiff(width: number, height: number, rgba: Uint8ClampedArray): ArrayBuffer {
  const pixelCount = width * height;
  const pixelBytes = pixelCount * 4;
  
  const headerSize = 8;
  const numDirectoryEntries = 11;
  const ifdSize = 2 + numDirectoryEntries * 12 + 4;
  const bitsPerSampleOffset = headerSize + ifdSize; // 8 + 2 + 132 + 4 = 146
  const extraDataSize = 8; // 4 * 2 bytes for [8,8,8,8]
  const pixelDataOffset = bitsPerSampleOffset + extraDataSize; // 146 + 8 = 154

  const totalSize = pixelDataOffset + pixelBytes;
  const buffer = new ArrayBuffer(totalSize);
  const view = new DataView(buffer);

  // 1. Header
  view.setUint8(0, 0x49); // 'I'
  view.setUint8(1, 0x49); // 'I' (Little Endian)
  view.setUint16(2, 42, true); // Magic 42
  view.setUint32(4, 8, true); // IFD offset = 8

  // 2. IFD Directory Entries
  let offset = 8;
  view.setUint16(offset, numDirectoryEntries, true);
  offset += 2;

  function writeEntry(tag: number, type: number, count: number, valOrOffset: number) {
    view.setUint16(offset, tag, true);
    view.setUint16(offset + 2, type, true);
    view.setUint32(offset + 4, count, true);
    view.setUint32(offset + 8, valOrOffset, true);
    offset += 12;
  }

  writeEntry(256, 4, 1, width); // ImageWidth
  writeEntry(257, 4, 1, height); // ImageLength
  writeEntry(258, 3, 4, bitsPerSampleOffset); // BitsPerSample [8,8,8,8]
  writeEntry(259, 3, 1, 1); // Compression (None)
  writeEntry(262, 3, 1, 2); // PhotometricInterpretation (RGB)
  writeEntry(273, 4, 1, pixelDataOffset); // StripOffsets
  writeEntry(274, 3, 1, 1); // Orientation (Top-Left)
  writeEntry(277, 3, 1, 4); // SamplesPerPixel
  writeEntry(278, 4, 1, height); // RowsPerStrip
  writeEntry(279, 4, 1, pixelBytes); // StripByteCounts
  writeEntry(338, 3, 1, 1); // ExtraSamples (Associated Alpha)

  view.setUint32(offset, 0, true); // Next IFD (0)
  offset += 4;

  // 3. BitsPerSample values
  view.setUint16(bitsPerSampleOffset, 8, true);
  view.setUint16(bitsPerSampleOffset + 2, 8, true);
  view.setUint16(bitsPerSampleOffset + 4, 8, true);
  view.setUint16(bitsPerSampleOffset + 6, 8, true);

  // 4. Pixel Data
  const pixelView = new Uint8Array(buffer, pixelDataOffset, pixelBytes);
  pixelView.set(rgba);

  return buffer;
}

export default function UniversalImageConverter({ tool, workflowConfig, onResultChange }: Props) {
  const [rawItems, setItems] = useState<BatchItem[]>([]);
  const [activeId, setActiveId] = useState('');
  const [toolState, updateToolState] = useToolState('universal-image-converter', {
    to: (() => {
      if (workflowConfig?.universalFormat === 'jpeg') return 'jpg';
      if (workflowConfig?.universalFormat === 'png') return 'png';
      if (workflowConfig?.universalFormat === 'webp') return 'webp';
      if (workflowConfig?.universalFormat === 'avif') return 'avif';
      if (workflowConfig?.universalFormat === 'bmp') return 'bmp';
      if (workflowConfig?.universalFormat === 'tiff') return 'tiff';
      if (workflowConfig?.format === 'jpeg') return 'jpg';
      if (workflowConfig?.format === 'png') return 'png';
      if (workflowConfig?.format === 'webp') return 'webp';
      return 'jpg';
    })() as OutputFormat,
    quality: clampInteger(workflowConfig?.quality ?? 80, 5, 100, 80),
  });

  const targetFormat = toolState.to;
  const setTargetFormat = (to: OutputFormat) => {
    updateToolState({ to });
    // Set default quality based on format: WebP: 85, JPG/JPEG: 80, AVIF: 70
    if (to === 'jpg') {
      setQuality(80);
    } else if (to === 'webp') {
      setQuality(85);
    } else if (to === 'avif') {
      setQuality(70);
    }
  };

  const quality = toolState.quality;
  const setQuality = (quality: number) => updateToolState({ quality });
  // Off by default: a format change should keep the picture's quality unless a size is asked for.
  const [useTargetSize, setUseTargetSize] = useState(false);
  const [targetKb, setTargetKb] = useState('100');
  const [running, setRunning] = useState(false);
  const [status, setStatus] = useState<UiStatus>(null);

  useEffect(() => {
    if (!workflowConfig) return;
    const fmt = (() => {
      if (workflowConfig.universalFormat === 'jpeg') return 'jpg';
      if (workflowConfig.universalFormat === 'png') return 'png';
      if (workflowConfig.universalFormat === 'webp') return 'webp';
      if (workflowConfig.universalFormat === 'avif') return 'avif';
      if (workflowConfig.universalFormat === 'bmp') return 'bmp';
      if (workflowConfig.universalFormat === 'tiff') return 'tiff';
      if (workflowConfig.format === 'jpeg') return 'jpg';
      if (workflowConfig.format === 'png') return 'png';
      if (workflowConfig.format === 'webp') return 'webp';
      return null;
    })();
    const q = workflowConfig.quality;
    const maxKb = workflowConfig.maxKb || (workflowConfig as any).targetKb;

    const timer = setTimeout(() => {
      if (fmt) setTargetFormat(fmt as OutputFormat);
      if (q) setQuality(clampInteger(q, 5, 100, 80));
      if (maxKb) {
        setUseTargetSize(true);
        setTargetKb(String(maxKb));
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [workflowConfig]);

  // A result converted with other settings is stale: show it as pending so Download never
  // hands out the old format or quality after the user changed them.
  const settingsKey = JSON.stringify([targetFormat, quality, useTargetSize, targetKb]);
  const items = useMemo(() => rawItems.map((item) => (item.settingsKey !== undefined && item.settingsKey !== settingsKey
    ? { ...item, outputBlob: null, outputDataUrl: '', outputSize: 0, outputFormat: null, status: 'pending' as ItemStatus, message: undefined, settingsKey: undefined }
    : item)), [rawItems, settingsKey]);
  const doneItems = useMemo(() => items.filter((item) => item.status === 'done' && item.outputBlob), [items]);
  const activeItem = useMemo(() => items.find((item) => item.id === activeId) ?? null, [items, activeId]);
  const resultRef = useRevealResult(activeItem?.outputBlob);

  const totalInputBytes = useMemo(() => items.reduce((sum, item) => sum + item.file.size, 0), [items]);
  const totalOutputBytes = useMemo(() => doneItems.reduce((sum, item) => sum + item.outputSize, 0), [doneItems]);
  const percentSaved = totalInputBytes > 0 ? ((totalInputBytes - totalOutputBytes) / totalInputBytes) * 100 : 0;
  const usesLossyQuality = targetFormat === 'jpg' || targetFormat === 'webp' || targetFormat === 'avif';

  async function onFiles(files: File[], append = false) {
    if (!files.length) {
      return;
    }
    const kept = append ? rawItems : [];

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

      // "Add more" keeps the files already queued.
      setItems([...kept, ...prepared]);
      setActiveId(prepared[0]?.id ?? '');
      setStatus(infoStatus(`${kept.length + prepared.length} file(s) are ready for conversion.`));
      if (!kept.length) onResultChange?.(null);
    } catch (caughtError) {
      const message = caughtError instanceof Error ? caughtError.message : 'Failed to load files.';
      if (kept.length) {
        setStatus(errorStatus(message));
        return;
      }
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
    let outputBlob: Blob | null = null;
    let finalFormat: OutputFormat = targetFormat;
    let note = `Converted to ${outputFormatLabel(targetFormat)}.`;

    if (usesLossyQuality && useTargetSize && targetKb.trim()) {
      const targetBytes = Math.round(Number(targetKb.trim()) * 1024);
      if (Number.isFinite(targetBytes) && targetBytes > 0) {
        const fit = await fitToSize(
          (percent) => canvasToBlob(canvas, preferredMime, percent / 100),
          (blob) => blob?.size ?? Infinity,
          targetBytes,
        );
        const { result: bestBlob, percent: bestQuality, found } = fit;
        outputBlob = bestBlob;
        note = found
          ? `Converted to ${outputFormatLabel(targetFormat)} under target size ${targetKb}KB (quality: ${bestQuality}%).`
          : `Converted to ${outputFormatLabel(targetFormat)} (best effort, target size of ${targetKb}KB not met).`;
      }
    }

    if (!outputBlob) {
      if (targetFormat === 'tiff') {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const tiffBuf = encodeTiff(canvas.width, canvas.height, imgData.data);
          outputBlob = new Blob([tiffBuf], { type: 'image/tiff' });
        }
      } else {
        const preferredQuality = usesLossyQuality ? quality / 100 : undefined;
        outputBlob = await canvasToBlob(canvas, preferredMime, preferredQuality);
      }
    }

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
            settingsKey,
            outputBlob: converted.outputBlob,
            outputDataUrl: converted.outputDataUrl,
            outputSize: converted.outputSize,
            outputFormat: converted.outputFormat,
            status: 'done',
            message: converted.message,
          };
        } catch (caughtError) {
          const message = caughtError instanceof Error ? caughtError.message : 'Conversion failed for this file.';
          next[index] = { ...next[index], status: 'error', message, settingsKey };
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

  function removeItem(id: string) {
    if (running) return;
    const index = rawItems.findIndex((item) => item.id === id);
    if (index < 0) return;
    const next = rawItems.filter((item) => item.id !== id);
    if (!next.length) { resetAll(); return; }
    setItems(next);
    if (activeId === id) setActiveId(next[Math.min(index, next.length - 1)].id);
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
    <div className="min-w-0 w-full max-w-full">
      {!items.length ? (
        <DropZone
          accept={ACCEPTED_INPUT}
          multiple
          onFiles={onFiles}
          sublabel="JPG, PNG, WebP, AVIF, BMP or TIFF. You can pick several."
          icon={<ImageIcon className="h-5 w-5" />}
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
                  <div key={item.id} className="relative shrink-0">
                  <button type="button" onClick={() => setActiveId(item.id)}
                    className={`flex shrink-0 flex-col items-center gap-1.5 rounded-2xl border-2 p-2.5 w-[72px] transition-all ${
                      isActive ? 'border-indigo-400 bg-indigo-50 shadow-md shadow-indigo-100 dark:bg-indigo-950/40' : 'border-transparent bg-white hover:border-slate-200 dark:bg-slate-900'
                    }`}
                  >
                    <div className="relative h-10 w-10 overflow-hidden rounded-xl border border-slate-100 bg-slate-50 shrink-0 dark:border-slate-800 dark:bg-slate-950/40">
                      <img src={item.src} alt="" className="h-full w-full object-cover" />
                      {item.status === 'processing' && (
                        <div className="absolute inset-0 bg-indigo-600/60 flex items-center justify-center">
                          <div className="h-3 w-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        </div>
                      )}
                      {item.status === 'done' && (
                        <div className="absolute top-0 right-0 h-4 w-4 bg-emerald-500 rounded-bl-lg flex items-center justify-center">
                          <span className="text-white text-[8px] font-bold">✓</span>
                        </div>
                      )}
                    </div>
                    <p className="w-full truncate text-[9px] font-semibold text-slate-600 leading-none dark:text-slate-400">{item.file.name.replace(/\.[^.]+$/, '')}</p>
                    <span className={`text-[9px] font-bold px-1 py-0.5 rounded-full leading-none ${
                      item.status === 'done' ? 'bg-emerald-100 text-emerald-700 dark:text-emerald-300 dark:bg-emerald-950/40'
                      : item.status === 'error' ? 'bg-red-100 text-red-600 dark:text-red-400 dark:bg-red-950/40'
                      : item.status === 'processing' ? 'bg-indigo-100 text-indigo-600 dark:text-indigo-400 dark:bg-indigo-950/40'
                      : 'bg-slate-100 text-slate-400 dark:bg-slate-800'
                    }`}>
                      {item.status === 'done'
                        ? item.inputLabel.toUpperCase() + '→' + (item.outputFormat ?? '?').toUpperCase()
                        : item.status === 'error' ? 'Error'
                        : item.status === 'processing' ? '…' : 'Pending'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => removeItem(item.id)}
                    disabled={running}
                    aria-label={`Remove ${item.file.name}`}
                    title="Remove file"
                    className="absolute right-0.5 top-0.5 flex h-5 w-5 items-center justify-center rounded-full border border-slate-200 bg-white text-[11px] font-bold leading-none text-slate-500 shadow-sm hover:border-red-200 hover:text-red-600 disabled:opacity-40 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:text-red-400"
                  >
                    ×
                  </button>
                  </div>
                );
              })}
              <label className="flex shrink-0 flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-slate-200 cursor-pointer w-[72px] text-slate-400 hover:border-indigo-300 hover:text-indigo-400 transition-all bg-white dark:border-slate-800 dark:bg-slate-900">
                <span className="text-lg leading-none font-light">+</span>
                <span className="text-[9px] font-semibold">Add more</span>
                <input type="file" accept={ACCEPTED_INPUT} multiple className="sr-only" aria-label="Add more images" disabled={running}
                  onChange={(e) => { const picked = e.target.files ? Array.from(e.target.files) : []; e.target.value = ''; void onFiles(picked, true); }} />
              </label>
            </div>

            {activeItem && (
              <>
                <div className="grid grid-cols-2 gap-3">
                  {/* BEFORE */}
                  <div className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex items-center justify-between px-3 py-2 border-b border-slate-100 dark:border-slate-800">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Original</span>
                      <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded dark:text-slate-400 dark:bg-slate-800">{activeItem.inputLabel}</span>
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
                                    inputLabel: normalizeInputLabel(croppedFile),
                                    outputBlob: null,
                                    outputDataUrl: '',
                                    outputSize: 0,
                                    outputFormat: null,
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
                    activeItem.status === 'done' ? 'border-emerald-200 bg-emerald-50/30 dark:border-emerald-900 dark:bg-emerald-950/40' : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
                  }`}>
                    <div className="flex items-center justify-between px-3 py-2 border-b border-slate-100 dark:border-slate-800">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Converted</span>
                      {activeItem.outputFormat
                        ? <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded dark:text-emerald-300 dark:bg-emerald-950/40">{outputFormatLabel(activeItem.outputFormat)}</span>
                        : <span className="text-[10px] text-slate-400 italic">not yet</span>}
                    </div>
                    {activeItem.outputDataUrl ? (
                      <>
                        <PreviewPanel title="Converted" src={activeItem.outputDataUrl} alt="Converted" emptyLabel="" />
                        <div className="px-3 py-2.5 space-y-1 border-t border-slate-50">
                          <StatRow label="Size" value={formatBytes(activeItem.outputSize)} highlight />
                          <StatRow label="Dimensions" value={`${activeItem.width} × ${activeItem.height}px`} />
                        </div>
                      </>
                    ) : (
                      <div className="flex flex-col items-center justify-center py-10 text-center px-4">
                        {activeItem.status === 'processing' ? (
                          <>
                            <div className="h-8 w-8 rounded-full border-[3px] border-indigo-200 border-t-indigo-600 animate-spin mb-3 dark:border-indigo-800" />
                            <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">Converting…</p>
                          </>
                        ) : (
                          <>
                            <div className="h-12 w-12 rounded-full bg-slate-100 flex items-center justify-center mb-3 dark:bg-slate-800">
                              <Shuffle className="h-5 w-5 text-slate-300" />
                            </div>
                            <p className="text-xs font-semibold text-slate-400">Press <span className="text-indigo-600 dark:text-indigo-400">Convert</span> to preview</p>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Result bar */}
                {activeItem.status === 'done' && activeItem.outputBlob && (
                  <div ref={resultRef} className="scroll-mt-24 rounded-2xl border border-emerald-200 bg-gradient-to-r from-emerald-50 to-teal-50 p-4 shadow-sm dark:border-emerald-900 dark:from-emerald-950/40 dark:to-teal-950/40">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div className="flex items-center gap-6 flex-wrap">
                        <div className="text-center">
                          <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide mb-0.5">Input</p>
                          <p className="text-base font-bold text-slate-700 dark:text-slate-300">{activeItem.inputLabel}</p>
                        </div>
                        <div className="text-slate-300 font-light text-xl">→</div>
                        <div className="text-center">
                          <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide mb-0.5">Output</p>
                          <p className="text-base font-bold text-emerald-600 dark:text-emerald-400">{activeItem.outputFormat ? outputFormatLabel(activeItem.outputFormat) : '—'}</p>
                        </div>
                        <div className="text-center">
                          <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide mb-0.5">Size</p>
                          <p className="text-base font-bold text-slate-700 tabular-nums dark:text-slate-300">{formatBytes(activeItem.outputSize)}</p>
                        </div>
                      </div>
                      <button type="button" onClick={() => downloadOne(activeItem)}
                        className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white shadow-md shadow-emerald-200 hover:bg-emerald-700 transition-all"
                      >
                        <Download className="h-4 w-4" /> Download
                      </button>
                    </div>
                    {activeItem.message && (
                      <p className="mt-2.5 flex items-center gap-1.5 text-[11px] text-emerald-700 dark:text-emerald-300">
                        <Sparkles className="h-3 w-3 shrink-0" />{activeItem.message}
                      </p>
                    )}
                  </div>
                )}
                {activeItem.status === 'error' && activeItem.message && <StatusBadge type="error">{activeItem.message}</StatusBadge>}
              </>
            )}

            {items.length > 1 && doneItems.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
                <div className="text-sm text-slate-600 dark:text-slate-400">
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">{doneItems.length}</span><span className="text-slate-400"> / {items.length} converted</span>
                </div>
                <button type="button" onClick={downloadAll} disabled={!doneItems.length}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:border-indigo-300 hover:text-indigo-700 transition-all disabled:opacity-40 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:text-indigo-300"
                >
                  <Download className="h-3.5 w-3.5" />{doneItems.length > 1 ? `Download ZIP (${doneItems.length})` : 'Download Output'}
                </button>
              </div>
            )}

            {status && <StatusBadge type={status.type}>{status.message}</StatusBadge>}
          </div>

          {/* ════ RIGHT — Sticky sidebar ════ */}
          <div className="order-1 lg:order-2 lg:sticky lg:top-6 lg:self-start space-y-3">

            {/* Output format */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-2.5 dark:border-slate-800 dark:bg-slate-900">
              <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 block">Convert to</label>
              <div className="grid grid-cols-3 gap-1.5">
                {(['jpg', 'png', 'webp', 'avif', 'bmp', 'tiff'] as const).map((fmt) => (
                  <button key={fmt} type="button" onClick={() => setTargetFormat(fmt)}
                    className={`rounded-xl border py-2 text-xs font-bold uppercase transition-all ${
                      targetFormat === fmt
                        ? 'border-indigo-400 bg-indigo-50 text-indigo-700 font-bold shadow-sm dark:bg-indigo-950/40 dark:text-indigo-300'
                        : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 hover:bg-white dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-400 dark:hover:bg-slate-800'
                    }`}
                  >
                    {fmt}
                  </button>
                ))}
              </div>
            </div>

            {/* Optimization Options for lossy formats */}
            {usesLossyQuality && (
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-4 dark:border-slate-800 dark:bg-slate-900">
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 block mb-2">File size</label>
                  <div className="flex rounded-xl bg-slate-100 p-0.5 gap-0.5 dark:bg-slate-800">
                    <button
                      type="button"
                      onClick={() => setUseTargetSize(false)}
                      className={`flex-1 py-1.5 text-xs font-bold rounded-[10px] transition-all ${
                        !useTargetSize ? 'bg-white text-indigo-700 shadow-sm dark:bg-slate-900 dark:text-indigo-300' : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
                      }`}
                    >
                      By quality
                    </button>
                    <button
                      type="button"
                      onClick={() => setUseTargetSize(true)}
                      className={`flex-1 py-1.5 text-xs font-bold rounded-[10px] transition-all ${
                        useTargetSize ? 'bg-white text-indigo-700 shadow-sm dark:bg-slate-900 dark:text-indigo-300' : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
                      }`}
                    >
                      Under a size
                    </button>
                  </div>
                </div>

                {useTargetSize ? (
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        { label: '50 KB', value: '50' },
                        { label: '100 KB', value: '100', recommended: true },
                        { label: '200 KB', value: '200' },
                        { label: '500 KB', value: '500' }
                      ].map((p) => (
                        <button
                          key={p.value}
                          type="button"
                          onClick={() => setTargetKb(p.value)}
                          className={`relative rounded-xl border py-2.5 text-xs font-bold transition-all ${
                            targetKb === p.value
                              ? 'border-indigo-600 bg-indigo-600 text-white shadow-sm'
                              : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-indigo-300 hover:bg-white dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-300 dark:hover:bg-slate-800'
                          }`}
                        >
                          {p.label}
                          {'recommended' in p && p.recommended && targetKb !== p.value && (
                            <span className="absolute -top-1.5 -right-1 bg-amber-400 text-[7px] font-bold text-white px-1 rounded-full leading-4 shadow-sm">BEST</span>
                          )}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center gap-2">
                      <input aria-label="Custom target size in KB"
                        type="text"
                        inputMode="decimal"
                        value={targetKb}
                        onChange={(e) => setTargetKb(e.target.value)}
                        placeholder="Custom KB…"
                        className="tv-input flex-1 font-bold text-slate-700 text-xs px-3 py-2 border rounded-xl dark:text-slate-300"
                      />
                      <span className="shrink-0 rounded-xl border border-slate-200 bg-slate-100 px-3 py-2.5 text-xs font-bold text-slate-500 select-none dark:border-slate-800 dark:bg-slate-800 dark:text-slate-400">KB</span>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Quality</label>
                      <span className="text-sm font-bold text-indigo-600 tabular-nums bg-indigo-50 px-2 py-0.5 rounded-lg dark:text-indigo-400 dark:bg-indigo-950/40">{quality}%</span>
                    </div>
                    <input aria-label="Quality" type="range" min={5} max={100} value={quality} onChange={(e) => setQuality(Number(e.target.value))} className="w-full accent-indigo-600 cursor-pointer" />
                    <div className="flex justify-between text-[10px] text-slate-400 font-medium"><span>Smaller</span><span>Best quality</span></div>
                  </div>
                )}
              </div>
            )}

            {/* PNG Lossless Note */}
            {targetFormat === 'png' && (
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 shadow-sm text-left dark:border-slate-800 dark:bg-slate-950/40">
                <p className="text-[11px] text-slate-500 leading-normal dark:text-slate-400">
                  PNG keeps every detail, so files are bigger. Choose JPG or WebP for a small file.
                </p>
              </div>
            )}

            {/* Warning notes */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 shadow-sm dark:border-slate-800 dark:bg-slate-950/40">
              <p className="text-[11px] text-slate-500 leading-normal dark:text-slate-400">
                Some browsers cannot save AVIF, BMP or TIFF. If yours cannot, you get a PNG and a note.
              </p>
            </div>

            {/* Primary action */}
            <button type="button" onClick={convertAll} disabled={running}
              className="tv-main-action w-full flex items-center justify-center gap-2.5 rounded-2xl bg-indigo-600 px-6 py-4 text-sm font-bold text-white shadow-lg shadow-indigo-200 hover:bg-indigo-700 hover:shadow-xl active:scale-[0.97] transition-all disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {running ? (
                <><div className="h-4 w-4 rounded-full border-2 border-white border-t-transparent animate-spin" />Converting…</>
              ) : (
                <><Shuffle className="h-4 w-4" />{items.length > 1 ? `Convert ${items.length} Files` : 'Convert File'}</>
              )}
            </button>

            {/* Secondary actions */}
            <div className="flex gap-2">
              <button type="button" onClick={downloadAll} disabled={!doneItems.length}
                className="flex-1 flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:border-indigo-300 hover:text-indigo-700 transition-all disabled:opacity-40 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:text-indigo-300"
              >
                <Download className="h-3.5 w-3.5" />{doneItems.length > 1 ? 'Download ZIP' : 'Download'}
              </button>
              <button type="button" onClick={resetAll}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-500 hover:text-rose-600 hover:border-rose-200 transition-all shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:text-rose-400"
              >
                <RefreshCcw className="h-3.5 w-3.5" />Reset
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
