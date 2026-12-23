'use client';

import { useState, useCallback, useRef } from 'react';
import { Package, Download, Trash2, CheckCircle, AlertCircle, ArrowDownToLine, GripVertical } from 'lucide-react';
import { DropZone } from '@/components/tools/shared/DropZone';
import { ActionBtn } from '@/components/tools/shared/ActionBtn';
import { useToast } from '@/lib/hooks/useToast';
import { formatBytes } from '@/lib/tool-utils';
import { trackUpload, trackDownload, trackSuccess, trackError } from '@/lib/analytics/tool-events';
import type { ToolRendererProps } from '@/components/tools/registry-types';

interface CompressedFile {
  name: string;
  originalSize: number;
  compressedSize: number;
  blob: Blob;
  previewUrl: string;
  savings: number;
  done: boolean;
}

async function compressImage(
  file: File,
  quality: number,
  targetFormat: 'original' | 'image/webp' | 'image/jpeg' | 'image/png' = 'original'
): Promise<{ blob: Blob; previewUrl: string; exportName: string }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) { URL.revokeObjectURL(url); reject(new Error('Canvas failed')); return; }

      let mimeType = file.type === 'image/png' ? 'image/png' : file.type === 'image/webp' ? 'image/webp' : 'image/jpeg';
      let ext = file.name.split('.').pop() ?? 'jpg';

      if (targetFormat !== 'original') {
        mimeType = targetFormat;
        ext = targetFormat === 'image/webp' ? 'webp' : targetFormat === 'image/jpeg' ? 'jpg' : 'png';
      }

      // Fill white background for JPG conversion
      if (mimeType === 'image/jpeg') {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }

      ctx.drawImage(img, 0, 0);
      URL.revokeObjectURL(url);

      const q = mimeType === 'image/png' ? undefined : quality / 100;
      const exportName = file.name.replace(/\.[^.]+$/, '') + '_compressed.' + ext;

      canvas.toBlob((blob) => {
        if (!blob) { reject(new Error('Compression failed')); return; }
        const previewUrl = URL.createObjectURL(blob);
        resolve({ blob, previewUrl, exportName });
      }, mimeType, q);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Image load failed')); };
    img.src = url;
  });
}

export default function BatchImageCompressor({ tool }: ToolRendererProps) {
  const { success, error: toastError } = useToast();

  const [files, setFiles] = useState<File[]>([]);
  const [quality, setQuality] = useState(80);
  const [targetFormat, setTargetFormat] = useState<'original' | 'image/webp' | 'image/jpeg' | 'image/png'>('original');
  const [results, setResults] = useState<CompressedFile[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0 });

  const handleFiles = useCallback((newFiles: File[]) => {
    if (!newFiles.length) return;
    newFiles.forEach((f) => trackUpload(tool.id, f.name, f.size));
    setFiles((prev) => [...prev, ...newFiles]);
    setResults([]);
  }, [tool.id]);

  const removeFile = useCallback((index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
    setResults([]);
  }, []);

  const clearAll = useCallback(() => {
    setFiles([]);
    setResults([]);
  }, []);

  const fileDragItem = useRef<number | null>(null);
  const fileDragOverItem = useRef<number | null>(null);

  function fileDragStart(index: number) {
    fileDragItem.current = index;
  }

  function fileDragEnter(index: number) {
    fileDragOverItem.current = index;
  }

  function fileDragEnd() {
    if (fileDragItem.current === null || fileDragOverItem.current === null) return;
    if (fileDragItem.current !== fileDragOverItem.current) {
      setResults([]);
      setFiles((prev) => {
        const next = [...prev];
        const [moved] = next.splice(fileDragItem.current!, 1);
        next.splice(fileDragOverItem.current!, 0, moved);
        return next;
      });
    }
    fileDragItem.current = null;
    fileDragOverItem.current = null;
  }

  const compress = useCallback(async () => {
    if (!files.length) return;
    setIsProcessing(true);
    setResults([]);
    setProgress({ current: 0, total: files.length });

    const out: CompressedFile[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      setProgress({ current: i + 1, total: files.length });
      try {
        const { blob, previewUrl, exportName } = await compressImage(file, quality, targetFormat);
        const savings = Math.max(0, Math.round((1 - blob.size / file.size) * 100));
        out.push({
          name: exportName,
          originalSize: file.size,
          compressedSize: blob.size,
          blob,
          previewUrl,
          savings,
          done: true,
        });
      } catch (err) {
        console.error(`Failed to compress ${file.name}:`, err);
        out.push({
          name: file.name,
          originalSize: file.size,
          compressedSize: file.size,
          blob: file,
          previewUrl: URL.createObjectURL(file),
          savings: 0,
          done: false,
        });
      }
    }

    setResults(out);
    setIsProcessing(false);
    trackSuccess(tool.id);
    success(`Compressed ${out.length} images!`);
  }, [files, quality, tool.id, success]);

  const downloadOne = useCallback((result: CompressedFile) => {
    const ext = result.name.split('.').pop() ?? 'jpg';
    const a = document.createElement('a');
    a.href = URL.createObjectURL(result.blob);
    const filename = result.name.replace(/\.[^.]+$/, '') + '_compressed.' + ext;
    a.download = filename;
    a.click();
    trackDownload(tool.id, filename, result.compressedSize);
  }, [tool.id]);

  const downloadAll = useCallback(async () => {
    if (!results.length) return;
    try {
      const JSZip = (await import('jszip')).default;
      const zip = new JSZip();
      for (const r of results) {
        const ext = r.name.split('.').pop() ?? 'jpg';
        zip.file(r.name.replace(/\.[^.]+$/, '') + '_compressed.' + ext, r.blob);
      }
      const content = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(content);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'compressed-images.zip';
      a.click();
      URL.revokeObjectURL(url);
      trackDownload(tool.id, 'compressed-images.zip', content.size);
      success('Downloaded ZIP archive!');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'ZIP failed';
      toastError(msg);
      trackError(tool.id, msg);
    }
  }, [results, tool.id, success, toastError]);

  const totalOriginal = results.reduce((acc, r) => acc + r.originalSize, 0);
  const totalCompressed = results.reduce((acc, r) => acc + r.compressedSize, 0);
  const totalSavingsPct = totalOriginal > 0 ? Math.round((1 - totalCompressed / totalOriginal) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Upload */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
        <h2 className="text-base font-bold text-slate-800 dark:text-white mb-4 flex items-center gap-2">
          <Package className="h-5 w-5 text-amber-500" />
          Upload Images
        </h2>
        <DropZone
          accept={['image/jpeg', 'image/png', 'image/webp']}
          multiple
          allowMultiple
          onFiles={handleFiles}
          label="Drop multiple images here or click to browse"
          sublabel="JPG, PNG, WebP · Multiple files supported · No upload — 100% private"
          maxSize={100 * 1024 * 1024}
        />

        {files.length > 0 && (
          <div className="mt-4">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">{files.length} file{files.length > 1 ? 's' : ''} ready</p>
              <button onClick={clearAll} className="text-xs font-bold text-rose-600 hover:text-rose-700 flex items-center gap-1">
                <Trash2 className="h-3.5 w-3.5" /> Clear all
              </button>
            </div>
            <div className="space-y-1.5 max-h-40 overflow-y-auto">
              {files.map((file, i) => (
                <div
                  key={i}
                  draggable
                  onDragStart={() => fileDragStart(i)}
                  onDragEnter={() => fileDragEnter(i)}
                  onDragEnd={fileDragEnd}
                  className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 px-3 py-2 cursor-grab active:cursor-grabbing hover:border-indigo-300 dark:hover:border-indigo-500 transition-colors select-none"
                >
                  <GripVertical className="h-4 w-4 text-slate-400 dark:text-slate-500 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 truncate">{file.name}</p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">{formatBytes(file.size)}</p>
                  </div>
                  {files.length > 1 && (
                    <span className="text-[10px] text-slate-400 dark:text-slate-500 select-none font-normal hidden sm:inline">drag</span>
                  )}
                  <button onClick={() => removeFile(i)} className="text-slate-400 hover:text-rose-500 transition-colors shrink-0">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Settings */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-5">
        <div>
          <h2 className="text-base font-bold text-slate-800 dark:text-white mb-3">Batch Output Format</h2>
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'original', label: 'Keep Original' },
              { id: 'image/webp', label: 'Convert All to WebP' },
              { id: 'image/jpeg', label: 'Convert All to JPG' },
              { id: 'image/png', label: 'Convert All to PNG' },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => { setTargetFormat(f.id as any); setResults([]); }}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-bold border transition-all ${
                  targetFormat === f.id
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-indigo-300'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <h2 className="text-base font-bold text-slate-800 dark:text-white mb-3">Compression Quality</h2>
          <div className="flex items-center gap-4">
            <input aria-label="Compression Quality"
              type="range" min={10} max={100} step={1}
              value={quality}
              onChange={(e) => { setQuality(parseInt(e.target.value)); setResults([]); }}
              className="flex-1 accent-indigo-600"
            />
            <span className="w-14 text-center rounded-xl bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900/50 px-3 py-1.5 text-sm font-black text-indigo-700 dark:text-indigo-300">
              {quality}%
            </span>
          </div>
          <div className="flex justify-between mt-2 text-xs text-slate-500 dark:text-slate-400">
            <span>Smallest file</span>
            <span>Best quality</span>
          </div>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            <strong>75–85%</strong> is ideal for web images. <strong>90–95%</strong> for print-quality output.
          </p>
        </div>
      </div>

      {/* Action */}
      <ActionBtn
        onClick={compress}
        disabled={!files.length || isProcessing}
        loading={isProcessing}
        size="lg"
        icon={<Package className="h-5 w-5" />}
      >
        {isProcessing
          ? `Compressing ${progress.current}/${progress.total}…`
          : `Compress ${files.length} Image${files.length !== 1 ? 's' : ''}`}
      </ActionBtn>

      {/* Progress */}
      {isProcessing && (
        <div className="rounded-2xl border border-indigo-100 dark:border-indigo-900/50 bg-indigo-50/50 dark:bg-indigo-950/20 p-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-semibold text-indigo-700 dark:text-indigo-300">Processing images…</span>
            <span className="text-sm font-bold text-indigo-700 dark:text-indigo-300">{progress.current}/{progress.total}</span>
          </div>
          <div className="h-2.5 bg-indigo-100 dark:bg-indigo-900/50 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-indigo-500 to-violet-500 rounded-full transition-all duration-300"
              style={{ width: `${(progress.current / Math.max(1, progress.total)) * 100}%` }}
            />
          </div>
        </div>
      )}

      {/* Results */}
      {results.length > 0 && !isProcessing && (
        <div className="rounded-2xl border border-emerald-200 dark:border-emerald-900/50 bg-white dark:bg-slate-900 p-5">
          {/* Summary */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
            <div className="flex flex-wrap gap-4">
              <div>
                <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide">Original</p>
                <p className="text-lg font-black text-slate-700 dark:text-slate-200">{formatBytes(totalOriginal)}</p>
              </div>
              <div className="flex items-center text-slate-400">→</div>
              <div>
                <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide">Compressed</p>
                <p className="text-lg font-black text-emerald-600 dark:text-emerald-400">{formatBytes(totalCompressed)}</p>
              </div>
              <div>
                <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide">Saved</p>
                <p className="text-lg font-black text-emerald-600 dark:text-emerald-400">
                  {formatBytes(totalOriginal - totalCompressed)} ({totalSavingsPct}%)
                </p>
              </div>
            </div>
            <ActionBtn
              onClick={downloadAll}
              size="md"
              icon={<ArrowDownToLine className="h-4 w-4" />}
            >
              Download All as ZIP
            </ActionBtn>
          </div>

          {/* Per-file list */}
          <div className="space-y-2 max-h-80 overflow-y-auto">
            {results.map((result, i) => (
              <div key={i} className={`flex items-center gap-3 rounded-xl border px-4 py-3 ${
                result.done
                  ? 'border-emerald-100 dark:border-emerald-900/40 bg-emerald-50/30 dark:bg-emerald-950/10'
                  : 'border-rose-100 dark:border-rose-900/40 bg-rose-50/30 dark:bg-rose-950/10'
              }`}>
                <div className="flex-shrink-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={result.previewUrl} alt={result.name} className="h-10 w-10 rounded-lg object-cover border border-slate-200 dark:border-slate-700" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold text-slate-700 dark:text-slate-200 truncate">{result.name}</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {formatBytes(result.originalSize)} → {formatBytes(result.compressedSize)}
                    {result.savings > 0 && (
                      <span className="ml-1.5 font-bold text-emerald-600 dark:text-emerald-400">−{result.savings}%</span>
                    )}
                  </p>
                </div>
                <button
                  onClick={() => downloadOne(result)}
                  title="Download this file"
                  className="shrink-0 rounded-lg p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 transition-all"
                >
                  <Download className="h-4 w-4" />
                </button>
                {result.done
                  ? <CheckCircle className="h-4 w-4 text-emerald-500 shrink-0" />
                  : <AlertCircle className="h-4 w-4 text-rose-500 shrink-0" />
                }
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Empty state */}
      {!files.length && !isProcessing && (
        <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 p-8 text-center">
          <Package className="h-10 w-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
          <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">Upload images to start batch compression</p>
          <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
            Compress hundreds of images at once. Download individually or as a ZIP.
          </p>
        </div>
      )}
    </div>
  );
}
