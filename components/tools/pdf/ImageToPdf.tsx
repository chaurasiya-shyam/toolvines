'use client';

import { ArrowDown, ArrowUp, Download, FileImage, Trash2 } from 'lucide-react';
import { useState } from 'react';
import type { Tool } from '@/lib/catalog';
import { ActionBtn } from '@/components/tools/shared/ActionBtn';
import { DropZone } from '@/components/tools/shared/DropZone';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';
import { formatBytes, triggerDownload } from '@/lib/tool-utils';
import { errorStatus, successStatus, type UiStatus } from '@/lib/ui-status';
import { usePdfLib } from '@/lib/hooks/usePdfLib';
import { sanitizeDownloadFilename } from '@/lib/validation';

type Item = {
  id: string;
  file: File;
};

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('Could not read image file.'));
    reader.readAsDataURL(file);
  });
}

function imageDimensions(src: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve({ width: image.width, height: image.height });
    image.onerror = () => reject(new Error('Could not decode image.'));
    image.src = src;
  });
}

async function convertToPngBuffer(file: File): Promise<ArrayBuffer> {
  const src = await fileToDataUrl(file);
  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const i = new Image();
    i.onload = () => resolve(i);
    i.onerror = () => reject(new Error('Could not decode image for PDF conversion.'));
    i.src = src;
  });

  const canvas = document.createElement('canvas');
  canvas.width = image.width;
  canvas.height = image.height;
  const context = canvas.getContext('2d');
  if (!context) {
    throw new Error('Canvas context not available.');
  }
  context.drawImage(image, 0, 0);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((nextBlob) => {
      if (!nextBlob) {
        reject(new Error('Could not prepare image for PDF conversion.'));
        return;
      }
      resolve(nextBlob);
    }, 'image/png');
  });

  return blob.arrayBuffer();
}

import PdfViewer from '@/components/tools/shared/PdfViewer';

export default function ImageToPdf({ tool: _tool }: { tool: Tool }) {
  void _tool;
  const [items, setItems] = useState<Item[]>([]);
  const [outputName, setOutputName] = useState('images-document.pdf');
  const [status, setStatus] = useState<UiStatus>(null);
  const [pdfBlob, setPdfBlob] = useState<Blob | null>(null);
  const { loadPdfLib, loading, error } = usePdfLib();

  async function onFiles(files: File[]) {
    const valid = files.filter((file) => file.type.startsWith('image/'));
    if (!valid.length) {
      setStatus(errorStatus('Only image files are supported.'));
      return;
    }

    setPdfBlob(null);
    setItems(valid.map((file, index) => ({ id: `${Date.now()}-${index}-${file.name}`, file })));
    setStatus(null);
  }

  function move(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= items.length) {
      return;
    }

    setPdfBlob(null);
    const next = [...items];
    const [picked] = next.splice(index, 1);
    next.splice(target, 0, picked);
    setItems(next);
  }

  function remove(index: number) {
    setPdfBlob(null);
    setItems((previous) => previous.filter((_, currentIndex) => currentIndex !== index));
  }

  async function convert() {
    if (!items.length) {
      setStatus(errorStatus('Upload at least one image file.'));
      return;
    }

    try {
      setStatus(null);
      setPdfBlob(null);
      const pdfLib = await loadPdfLib();
      const document = await pdfLib.PDFDocument.create();

      for (const item of items) {
        const file = item.file;
        const mime = file.type.toLowerCase();
        const src = await fileToDataUrl(file);
        const dimensions = await imageDimensions(src);
        const page = document.addPage([dimensions.width, dimensions.height]);

        if (mime === 'image/png') {
          const embedded = await document.embedPng(await file.arrayBuffer());
          page.drawImage(embedded, { x: 0, y: 0, width: dimensions.width, height: dimensions.height });
        } else if (mime === 'image/jpeg' || mime === 'image/jpg') {
          const embedded = await document.embedJpg(await file.arrayBuffer());
          page.drawImage(embedded, { x: 0, y: 0, width: dimensions.width, height: dimensions.height });
        } else {
          const converted = await convertToPngBuffer(file);
          const embedded = await document.embedPng(converted);
          page.drawImage(embedded, { x: 0, y: 0, width: dimensions.width, height: dimensions.height });
        }
      }

      const bytes = await document.save();
      const safeName = sanitizeDownloadFilename(outputName, 'images-document.pdf');
      const blob = new Blob([bytes as any], { type: 'application/pdf' });
      setPdfBlob(blob);
      setStatus(successStatus(`PDF created successfully: ${safeName}`));
    } catch (caughtError) {
      const message = caughtError instanceof Error ? caughtError.message : 'Image to PDF conversion failed.';
      setStatus(errorStatus(message));
    }
  }

  const totalSize = items.reduce((sum, item) => sum + item.file.size, 0);

  return (
    <div className="space-y-5">
      <DropZone
        accept="image/jpeg,image/png,image/webp,image/avif,image/bmp,image/tiff"
        multiple
        onFiles={onFiles}
        label="Drop images to convert into one PDF"
        sublabel="JPG, PNG, and WebP are recommended"
        icon={<FileImage className="h-5 w-5" />}
      />

      {items.length ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-slate-800">{items.length} image(s) queued</p>
              <p className="text-xs text-slate-500">Total size: {formatBytes(totalSize)}</p>
            </div>
            <ActionBtn variant="ghost" onClick={() => { setItems([]); setPdfBlob(null); }} icon={<Trash2 className="h-4 w-4" />}>Clear</ActionBtn>
          </div>

          <ul className="mt-4 space-y-2">
            {items.map((item, index) => (
              <li key={item.id} className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-slate-800">{item.file.name}</p>
                  <p className="text-xs text-slate-500">{formatBytes(item.file.size)}</p>
                </div>
                <button type="button" onClick={() => move(index, -1)} className="tv-icon-btn"><ArrowUp className="h-4 w-4" /></button>
                <button type="button" onClick={() => move(index, 1)} className="tv-icon-btn"><ArrowDown className="h-4 w-4" /></button>
                <button type="button" onClick={() => remove(index)} className="tv-icon-btn"><Trash2 className="h-4 w-4" /></button>
              </li>
            ))}
          </ul>

          <div className="mt-4">
            <label className="tv-label">Output filename</label>
            <input value={outputName} onChange={(event) => setOutputName(event.target.value)} className="tv-input" maxLength={120} />
          </div>

          <div className="mt-4 flex flex-wrap gap-3">
            <ActionBtn onClick={convert} loading={loading} icon={<Download className="h-4 w-4" />}>Convert to PDF</ActionBtn>
            <ActionBtn variant="ghost" onClick={() => { setItems([]); setPdfBlob(null); setStatus(null); }} icon={<Trash2 className="h-4 w-4" />}>New Conversion</ActionBtn>
          </div>

          {status ? <div className="mt-4"><StatusBadge type={status.type}>{status.message}</StatusBadge></div> : null}
          {error ? <div className="mt-4"><StatusBadge type="error">{error}</StatusBadge></div> : null}

          {pdfBlob && (
            <div className="mt-6 rounded-2xl border border-emerald-100 bg-emerald-50/50 p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <h4 className="text-sm font-semibold text-emerald-900">✅ PDF Created Successfully</h4>
                  <p className="text-xs text-slate-600 mt-0.5">Preview below or download. Add more images and convert again to replace.</p>
                </div>
                <ActionBtn
                  onClick={() => triggerDownload(pdfBlob, sanitizeDownloadFilename(outputName, 'images-document.pdf'))}
                  icon={<Download className="h-4 w-4" />}
                >
                  Download PDF
                </ActionBtn>
              </div>
              <div className="h-[380px] w-full rounded-xl overflow-hidden border border-slate-200">
                <PdfViewer file={pdfBlob} filename={outputName} />
              </div>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
