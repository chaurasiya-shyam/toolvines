'use client';

import { Download, GripVertical, Grid3X3, ImageIcon, RotateCcw, Trash2 } from 'lucide-react';
import { Fragment, useMemo, useState } from 'react';
import type { Tool } from '@/lib/catalog';
import { ActionBtn } from '@/components/tools/shared/ActionBtn';
import { DropZone } from '@/components/tools/shared/DropZone';
import { PreviewPanel } from '@/components/tools/shared/PreviewPanel';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';
import { formatBytes, triggerDownload } from '@/lib/tool-utils';
import type { ToolAssistantSuggestion, ToolResultSummary } from '@/lib/tool-types';
import { errorStatus, successStatus, type UiStatus } from '@/lib/ui-status';
import { sanitizeDownloadFilename } from '@/lib/validation';

type OutputFormat = 'png' | 'jpg';

type CollageItem = {
  id: string;
  file: File;
  src: string;
};

type Props = {
  tool: Tool;
  workflowConfig?: ToolAssistantSuggestion | null;
  onResultChange?: (result: ToolResultSummary | null) => void;
};

const ACCEPTED_INPUT = 'image/jpeg,image/png,image/webp';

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
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Could not decode image.'));
    image.src = src;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, format: OutputFormat): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Could not generate collage image.'));
          return;
        }
        resolve(blob);
      },
      format === 'png' ? 'image/png' : 'image/jpeg',
      format === 'png' ? undefined : 0.92,
    );
  });
}

export default function ImageCollageMaker({ tool, workflowConfig: _workflowConfig, onResultChange }: Props) {
  void _workflowConfig;
  const [items, setItems] = useState<CollageItem[]>([]);
  const [rows, setRows] = useState(2);
  const [cols, setCols] = useState(2);
  const [gap, setGap] = useState(8);
  const [outputFormat, setOutputFormat] = useState<OutputFormat>('png');
  const [backgroundColor, setBackgroundColor] = useState('#ffffff');
  const [outputSrc, setOutputSrc] = useState('');
  const [outputBlob, setOutputBlob] = useState<Blob | null>(null);
  const [status, setStatus] = useState<UiStatus>(null);
  const [running, setRunning] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dropSlotIndex, setDropSlotIndex] = useState<number | null>(null);

  const requiredCount = rows * cols;
  const totalInputBytes = useMemo(() => items.reduce((sum, item) => sum + item.file.size, 0), [items]);

  async function onFiles(files: File[]) {
    try {
      const prepared = await Promise.all(
        files.map(async (file, index) => ({
          id: `${Date.now()}-${index}-${file.name}`,
          file,
          src: await fileToDataUrl(file),
        })),
      );

      setItems(prepared);
      setOutputBlob(null);
      setOutputSrc('');
      setStatus(null);
      onResultChange?.(null);
    } catch (caughtError) {
      const message = caughtError instanceof Error ? caughtError.message : 'Could not load selected images.';
      setStatus(errorStatus(message));
    }
  }

  async function generateCollage() {
    if (items.length < requiredCount) {
      setStatus(errorStatus(`Add at least ${requiredCount} images for a ${rows}x${cols} collage.`));
      return;
    }

    setRunning(true);
    setStatus(null);

    try {
      const selected = items.slice(0, requiredCount);
      const decoded = await Promise.all(selected.map((item) => loadImage(item.src)));

      const cellWidth = 320;
      const cellHeight = 320;
      const canvas = document.createElement('canvas');
      canvas.width = cols * cellWidth + (cols - 1) * gap;
      canvas.height = rows * cellHeight + (rows - 1) * gap;

      const context = canvas.getContext('2d');
      if (!context) {
        throw new Error('Canvas context not available.');
      }

      context.fillStyle = backgroundColor;
      context.fillRect(0, 0, canvas.width, canvas.height);

      decoded.forEach((image, index) => {
        const r = Math.floor(index / cols);
        const c = index % cols;
        const x = c * (cellWidth + gap);
        const y = r * (cellHeight + gap);

        const scale = Math.max(cellWidth / image.width, cellHeight / image.height);
        const drawWidth = image.width * scale;
        const drawHeight = image.height * scale;
        const drawX = x + (cellWidth - drawWidth) / 2;
        const drawY = y + (cellHeight - drawHeight) / 2;
        context.drawImage(image, drawX, drawY, drawWidth, drawHeight);
      });

      const blob = await canvasToBlob(canvas, outputFormat);
      const src = URL.createObjectURL(blob);
      setOutputBlob(blob);
      setOutputSrc(src);
      setStatus(successStatus('Collage generated successfully.'));

      onResultChange?.({
        title: `${tool.name} output ready`,
        inputSizeBytes: totalInputBytes,
        outputSizeBytes: blob.size,
        outputFormat,
        modeLabel: `${rows}x${cols} grid`,
        targetLabel: `${requiredCount} images`,
        statusLabel: 'ready',
        outputCount: 1,
      });
    } catch (caughtError) {
      const message = caughtError instanceof Error ? caughtError.message : 'Could not generate collage.';
      setStatus(errorStatus(message));
    } finally {
      setRunning(false);
    }
  }

  function moveItemToSlot(fromIndex: number, slotIndex: number) {
    if (fromIndex < 0 || slotIndex < 0 || fromIndex >= items.length || slotIndex > items.length) {
      return;
    }

    const targetIndex = fromIndex < slotIndex ? slotIndex - 1 : slotIndex;
    if (targetIndex === fromIndex) {
      return;
    }

    const next = [...items];
    const [picked] = next.splice(fromIndex, 1);
    next.splice(targetIndex, 0, picked);
    setItems(next);
  }

  function remove(index: number) {
    setItems((previous) => previous.filter((_, currentIndex) => currentIndex !== index));
  }

  function downloadOutput() {
    if (!outputBlob) {
      return;
    }

    const name = sanitizeDownloadFilename(`collage-${rows}x${cols}.${outputFormat}`, `collage.${outputFormat}`);
    triggerDownload(outputBlob, name);
  }

  function resetAll() {
    setItems([]);
    setOutputBlob(null);
    setOutputSrc('');
    setStatus(null);
    setDragIndex(null);
    setDropSlotIndex(null);
    onResultChange?.(null);
  }

  return (
    <div className="space-y-5">
      {!items.length ? (
        <DropZone
          accept={ACCEPTED_INPUT}
          multiple
          onFiles={onFiles}
          label="Drop images for collage"
          sublabel="Upload JPG, PNG, or WebP files"
          icon={<ImageIcon className="h-5 w-5" />}
        />
      ) : (
        <>
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <div>
                <label className="tv-label">Rows</label>
                <input
                  type="number"
                  min={1}
                  max={4}
                  value={rows}
                  onChange={(event) => setRows(Math.max(1, Math.min(4, Number(event.target.value) || 1)))}
                  className="tv-input"
                />
              </div>
              <div>
                <label className="tv-label">Columns</label>
                <input
                  type="number"
                  min={1}
                  max={4}
                  value={cols}
                  onChange={(event) => setCols(Math.max(1, Math.min(4, Number(event.target.value) || 1)))}
                  className="tv-input"
                />
              </div>
              <div>
                <label className="tv-label">Gap (px)</label>
                <input
                  type="number"
                  min={0}
                  max={40}
                  value={gap}
                  onChange={(event) => setGap(Math.max(0, Math.min(40, Number(event.target.value) || 0)))}
                  className="tv-input"
                />
              </div>
              <div>
                <label className="tv-label">Output format</label>
                <select value={outputFormat} onChange={(event) => setOutputFormat(event.target.value as OutputFormat)} className="tv-input">
                  <option value="png">PNG</option>
                  <option value="jpg">JPG</option>
                </select>
              </div>
              <div>
                <label className="tv-label">Background</label>
                <input type="color" value={backgroundColor} onChange={(event) => setBackgroundColor(event.target.value)} className="tv-input h-11 p-1" />
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-3">
              <ActionBtn onClick={generateCollage} loading={running} icon={<Grid3X3 className="h-4 w-4" />}>
                Generate Collage
              </ActionBtn>
              <ActionBtn variant="secondary" onClick={downloadOutput} disabled={!outputBlob} icon={<Download className="h-4 w-4" />}>
                Download
              </ActionBtn>
              <ActionBtn variant="ghost" onClick={resetAll} icon={<RotateCcw className="h-4 w-4" />}>
                Reset
              </ActionBtn>
            </div>

            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs font-semibold text-slate-700">Photo Order (Switch Position)</p>
              <p className="mt-1 text-xs text-slate-500">Drag and drop photos to control where they appear in the collage grid.</p>
              <ul className="mt-3 space-y-2">
                {items.map((item, index) => (
                  <Fragment key={item.id}>
                    <li
                      onDragOver={(event) => {
                        event.preventDefault();
                        setDropSlotIndex(index);
                      }}
                      onDrop={() => {
                        if (dragIndex !== null) {
                          moveItemToSlot(dragIndex, index);
                        }
                        setDragIndex(null);
                        setDropSlotIndex(null);
                      }}
                      className={`h-1 rounded-full transition-all ${dragIndex !== null && dropSlotIndex === index ? 'bg-indigo-500' : 'bg-transparent'}`}
                      aria-hidden="true"
                    />
                    <li
                      draggable
                      onDragStart={() => {
                        setDragIndex(index);
                        setDropSlotIndex(index);
                      }}
                      onDragOver={(event) => {
                        event.preventDefault();
                        setDropSlotIndex(index);
                      }}
                      onDrop={() => {
                        if (dragIndex !== null) {
                          moveItemToSlot(dragIndex, index);
                        }
                        setDragIndex(null);
                        setDropSlotIndex(null);
                      }}
                      onDragEnd={() => {
                        setDragIndex(null);
                        setDropSlotIndex(null);
                      }}
                      className={`flex items-center gap-2 rounded-lg border bg-white px-3 py-2 ${dragIndex === index ? 'border-indigo-300 opacity-70' : 'border-slate-200'}`}
                    >
                      <GripVertical className="h-4 w-4 shrink-0 cursor-grab text-slate-400" />
                      <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-md bg-indigo-50 text-xs font-semibold text-indigo-700">
                        {index + 1}
                      </span>
                      <span className="min-w-0 flex-1 truncate text-xs font-medium text-slate-700">{item.file.name}</span>
                      <button type="button" onClick={() => remove(index)} className="tv-icon-btn" aria-label="Remove photo">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </li>
                  </Fragment>
                ))}
                <li
                  onDragOver={(event) => {
                    event.preventDefault();
                    setDropSlotIndex(items.length);
                  }}
                  onDrop={() => {
                    if (dragIndex !== null) {
                      moveItemToSlot(dragIndex, items.length);
                    }
                    setDragIndex(null);
                    setDropSlotIndex(null);
                  }}
                  className={`h-1 rounded-full transition-all ${dragIndex !== null && dropSlotIndex === items.length ? 'bg-indigo-500' : 'bg-transparent'}`}
                  aria-hidden="true"
                />
              </ul>
            </div>

            <p className="mt-3 text-xs text-slate-600">
              Uploaded: {items.length} image(s), using first {requiredCount} for {rows}x{cols} grid. Total input size: {formatBytes(totalInputBytes)}.
            </p>

            {status ? (
              <div className="mt-3">
                <StatusBadge type={status.type}>{status.message}</StatusBadge>
              </div>
            ) : null}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <PreviewPanel title="Collage Preview" src={outputSrc} alt="Collage output" emptyLabel="Generate collage to preview output" />
          </div>
        </>
      )}
    </div>
  );
}
