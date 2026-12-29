'use client';

import { useEffect, useState } from 'react';
import { Copy, Trash2, Info, FileJson, FileSpreadsheet } from 'lucide-react';
import { DropZone } from '@/components/tools/shared/DropZone';
import { useToast } from '@/lib/hooks/useToast';
import { formatBytes, exportOutputFile } from '@/lib/tool-utils';
import { trackUpload, trackDownload } from '@/lib/analytics/tool-events';
import type { ToolRendererProps } from '@/components/tools/registry-types';
import { copyText } from '@/lib/clipboard';

interface ImageMeta {
  name: string;
  size: number;
  type: string;
  width: number;
  height: number;
  aspectRatio: string;
  hasAlpha: boolean;
  colorSpace: string;
  megapixels: number;
  printSize300Dpi: string;
  lastModified: string;
}

// Greatest Common Divisor helper for simplified aspect ratio
function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

export default function ImageMetadataViewer({ tool, workflowConfig }: ToolRendererProps) {
  const { success, error: toastError, info } = useToast();

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageSrc, setImageSrc] = useState<string>('');
  const [imageMeta, setImageMeta] = useState<ImageMeta | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Synchronize suggestions / presets from AI assistant
  useEffect(() => {
    if (!workflowConfig) return;
    const { searchQuery: query, notes } = workflowConfig;
    const timer = setTimeout(() => {
      if (query) {
        setSearchQuery(query);
      } else if (notes && notes.startsWith('focus:')) {
        setSearchQuery(notes.replace('focus:', ''));
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [workflowConfig]);

  const handleFilesSelected = (files: File[]) => {
    if (files.length === 0) return;
    const file = files[0];
    setImageFile(file);
    setLoading(true);
    trackUpload(tool.id, file.name, file.size);

    const reader = new FileReader();
    reader.onload = (e) => {
      const src = e.target?.result as string;
      setImageSrc(src);

      const img = new Image();
      img.onload = () => {
        const w = img.naturalWidth;
        const h = img.naturalHeight;
        const divisor = gcd(w, h);
        const aspectStr = `${w / divisor}:${h / divisor} (${(w / h).toFixed(2)})`;

        // Canvas check for alpha transparency
        let hasAlpha = false;
        try {
          const canvas = document.createElement('canvas');
          canvas.width = Math.min(100, w);
          canvas.height = Math.min(100, h);
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
            for (let i = 3; i < data.length; i += 4) {
              if (data[i] < 255) {
                hasAlpha = true;
                break;
              }
            }
          }
        } catch {}

        const printW = (w / 300).toFixed(2);
        const printH = (h / 300).toFixed(2);

        const meta: ImageMeta = {
          name: file.name,
          size: file.size,
          type: file.type || 'image/unknown',
          width: w,
          height: h,
          aspectRatio: aspectStr,
          hasAlpha,
          colorSpace: hasAlpha ? '32-bit RGBA (sRGB)' : '24-bit RGB (sRGB)',
          megapixels: parseFloat(((w * h) / 1000000).toFixed(2)),
          printSize300Dpi: `${printW} × ${printH} in (${(Number(printW) * 2.54).toFixed(1)} × ${(Number(printH) * 2.54).toFixed(1)} cm)`,
          lastModified: file.lastModified ? new Date(file.lastModified).toLocaleString() : 'N/A',
        };
        setImageMeta(meta);
        setLoading(false);
        success('Image metadata parsed.');
      };
      img.onerror = () => {
        setLoading(false);
        toastError('Failed to read image properties.');
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  };

  const handleClearImage = () => {
    setImageFile(null);
    setImageSrc('');
    setImageMeta(null);
    info('Cleared.');
  };

  const copyMetadataText = async () => {
    if (!imageMeta) return;
    const text = [
      `File Name: ${imageMeta.name}`,
      `File Size: ${formatBytes(imageMeta.size)}`,
      `MIME Type: ${imageMeta.type}`,
      `Dimensions: ${imageMeta.width} x ${imageMeta.height} px`,
      `Aspect Ratio: ${imageMeta.aspectRatio}`,
      `Color Model: ${imageMeta.colorSpace}`,
      `Alpha Channel: ${imageMeta.hasAlpha ? 'Yes' : 'No'}`,
      `Resolution: ${imageMeta.megapixels} MP`,
      `Print Size (300 DPI): ${imageMeta.printSize300Dpi}`,
      `Last Modified: ${imageMeta.lastModified}`,
    ].join('\n');
    if (await copyText(text)) success('Details copied.');
  };

  const handleExportJson = () => {
    if (!imageMeta) return;
    const blob = new Blob([JSON.stringify(imageMeta, null, 2)], { type: 'application/json' });
    const filename = `${imageMeta.name.split('.')[0]}_meta.json`;
    exportOutputFile({ blob, filename, mimeType: 'application/json' });
    trackDownload(tool.id, filename, blob.size);
  };

  const handleExportCsv = () => {
    if (!imageMeta) return;
    const rows = [
      ['Property', 'Value'],
      ['File Name', imageMeta.name],
      ['File Size', formatBytes(imageMeta.size)],
      ['MIME Type', imageMeta.type],
      ['Width', `${imageMeta.width} px`],
      ['Height', `${imageMeta.height} px`],
      ['Aspect Ratio', imageMeta.aspectRatio],
      ['Color Model', imageMeta.colorSpace],
      ['Alpha Transparency', imageMeta.hasAlpha ? 'Yes' : 'No'],
      ['Megapixels', `${imageMeta.megapixels} MP`],
      ['Print Size at 300 DPI', imageMeta.printSize300Dpi],
      ['Last Modified', imageMeta.lastModified],
    ];
    const csvContent = rows.map((r) => r.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const filename = `${imageMeta.name.split('.')[0]}_meta.csv`;
    exportOutputFile({ blob, filename, mimeType: 'text/csv' });
    trackDownload(tool.id, filename, blob.size);
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Settings Side Panel */}
        <div className={imageSrc ? 'min-w-0 space-y-5 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 lg:col-span-5 dark:border-slate-800 dark:bg-slate-900' : 'min-w-0 lg:col-span-12'}>
          <div className={imageSrc ? 'flex items-center justify-between' : 'hidden'}>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">Options</h3>
            {imageSrc && (
              <button
                type="button"
                onClick={handleClearImage}
                className="text-xs font-bold text-rose-600 hover:underline flex items-center gap-1 dark:text-rose-400"
              >
                <Trash2 className="h-3.5 w-3.5" /> Start over
              </button>
            )}
          </div>

          {!imageSrc ? (
            <DropZone
              accept="image/*"
              onFilesSelected={handleFilesSelected}
              sublabel="JPG, PNG, WebP and more"
            />
          ) : (
            <div className="space-y-4">
              <div className="border border-slate-100 p-2.5 rounded-xl bg-slate-50 flex items-center justify-center min-h-[180px] dark:border-slate-800 dark:bg-slate-950/40">
                <img src={imageSrc} className="max-h-[160px] max-w-full object-contain rounded shadow-sm" alt="" />
              </div>

              {imageMeta && (
                <div className="border-t border-slate-100 pt-4 space-y-3 dark:border-slate-800">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                    Save these details
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={handleExportJson}
                      className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50 transition dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-slate-800"
                    >
                      <FileJson className="h-4 w-4" /> Save JSON
                    </button>
                    <button
                      type="button"
                      onClick={handleExportCsv}
                      className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50 transition dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-slate-800"
                    >
                      <FileSpreadsheet className="h-4 w-4" /> Save CSV
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Results Panel */}
        <div className={imageSrc ? 'order-first min-w-0 lg:order-none lg:col-span-7 flex flex-col gap-4' : 'hidden'}>
          <div className="flex-1 flex flex-col rounded-2xl border border-slate-200 bg-slate-50/50 p-6 min-h-[350px] dark:border-slate-800 dark:bg-slate-950/40">
            {loading ? (
              <div className="m-auto text-center space-y-2">
                <div className="h-6 w-6 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto" />
                <p className="text-xs text-slate-500 font-medium dark:text-slate-400">Reading the photo…</p>
              </div>
            ) : !imageMeta ? (
              <div className="m-auto text-center text-slate-400 max-w-xs">
                <Info className="h-10 w-10 text-slate-300 mx-auto mb-2" />
                <p className="text-xs font-semibold">Upload an image file on the left to read MIME profiles, resolutions, and properties.</p>
              </div>
            ) : (
              <div className="space-y-4 w-full">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
                  <div className="flex items-center gap-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Photo details
                    </h4>
                    <button
                      type="button"
                      onClick={copyMetadataText}
                      className="flex items-center gap-1 text-[11px] font-bold text-indigo-600 hover:underline dark:text-indigo-400"
                    >
                      <Copy className="h-3 w-3" /> Copy Summary
                    </button>
                  </div>
                  <input aria-label="Copy Summary"
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search metadata..."
                    className="text-xs border border-slate-200 px-3 py-1.5 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-indigo-300 w-full sm:w-48 dark:border-slate-800 dark:bg-slate-900"
                  />
                </div>

                <div className="bg-white border border-slate-200 rounded-2xl p-4 font-mono text-xs text-slate-700 divide-y divide-slate-100 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-300">
                  {[
                    ['File Name', imageMeta.name],
                    ['File Size', formatBytes(imageMeta.size)],
                    ['MIME Type', imageMeta.type],
                    ['Dimensions', `${imageMeta.width} × ${imageMeta.height} px`],
                    ['Aspect Ratio', imageMeta.aspectRatio],
                    ['Color Model', imageMeta.colorSpace],
                    ['Alpha Channel', imageMeta.hasAlpha ? 'Present (Transparent)' : 'None (Opaque)'],
                    ['Resolution', `${imageMeta.megapixels} Megapixels`],
                    ['Print @ 300 DPI', imageMeta.printSize300Dpi],
                    ['Last Modified', imageMeta.lastModified],
                  ].filter(([label, val]) => {
                    if (!searchQuery) return true;
                    const q = searchQuery.toLowerCase();
                    return label.toLowerCase().includes(q) || (val && String(val).toLowerCase().includes(q));
                  }).map(([label, val]) => (
                    <div key={label} className="flex justify-between py-2.5">
                      <span className="text-slate-400">{label}</span>
                      <span className="font-semibold break-all text-right max-w-[240px]">{val}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

