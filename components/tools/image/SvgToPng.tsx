'use client';

import { useRevealResult } from '@/lib/hooks/useRevealResult';
import { useState, useCallback, useRef } from 'react';
import { ImageIcon, Download, ArrowRight } from 'lucide-react';
import { DropZone } from '@/components/tools/shared/DropZone';
import { ActionBtn } from '@/components/tools/shared/ActionBtn';
import { useToast } from '@/lib/hooks/useToast';
import { triggerDownload, formatBytes } from '@/lib/tool-utils';
import { trackUpload, trackDownload, trackSuccess, trackError } from '@/lib/analytics/tool-events';
import type { ToolRendererProps } from '@/components/tools/registry-types';

type OutputFormat = 'image/png' | 'image/jpeg' | 'image/webp';

const SCALE_OPTIONS = [1, 2, 4, 8];
const FORMAT_OPTIONS: { value: OutputFormat; label: string; ext: string }[] = [
  { value: 'image/png', label: 'PNG (transparent)', ext: 'png' },
  { value: 'image/jpeg', label: 'JPG (smaller size)', ext: 'jpg' },
  { value: 'image/webp', label: 'WebP (modern)', ext: 'webp' },
];

export default function SvgToPng({ tool }: ToolRendererProps) {
  const { success, error: toastError } = useToast();

  const [svgFile, setSvgFile] = useState<File | null>(null);
  const [svgContent, setSvgContent] = useState('');
  const [naturalW, setNaturalW] = useState(0);
  const [naturalH, setNaturalH] = useState(0);

  const [scale, setScale] = useState(2);
  const [customW, setCustomW] = useState('');
  const [customH, setCustomH] = useState('');
  const [useCustom, setUseCustom] = useState(false);
  const [format, setFormat] = useState<OutputFormat>('image/png');
  const [quality, setQuality] = useState(0.92);
  const [bgColor, setBgColor] = useState('#ffffff');

  const [isConverting, setIsConverting] = useState(false);
  const [previewSrc, setPreviewSrc] = useState('');
  const outputRef = useRef<Blob | null>(null);
  const resultRef = useRevealResult(previewSrc);
  const [outputSize, setOutputSize] = useState(0);
  const [outputDims, setOutputDims] = useState({ w: 0, h: 0 });

  const imgRef = useRef<HTMLImageElement | null>(null);

  const handleFiles = useCallback((files: File[]) => {
    if (!files.length) return;
    const file = files[0];
    setSvgFile(file);
    setPreviewSrc('');
    setOutputSize(0);
    trackUpload(tool.id, file.name, file.size);

    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      setSvgContent(text);

      // Parse viewBox to get natural dimensions
      const parser = new DOMParser();
      const doc = parser.parseFromString(text, 'image/svg+xml');
      const svgEl = doc.querySelector('svg');
      if (svgEl) {
        const vb = svgEl.getAttribute('viewBox');
        if (vb) {
          const parts = vb.split(/[\s,]+/).map(Number);
          if (parts.length >= 4) {
            setNaturalW(parts[2]);
            setNaturalH(parts[3]);
          }
        } else {
          const w = parseFloat(svgEl.getAttribute('width') || '800');
          const h = parseFloat(svgEl.getAttribute('height') || '600');
          setNaturalW(w);
          setNaturalH(h);
        }
      }
    };
    reader.readAsText(file);
  }, [tool.id]);

  const convert = useCallback(async () => {
    if (!svgContent) return;
    setIsConverting(true);

    try {
      const targetW = useCustom ? parseInt(customW) || naturalW : naturalW * scale;
      const targetH = useCustom ? parseInt(customH) || naturalH : naturalH * scale;

      const blob = new Blob([svgContent], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);

      await new Promise<void>((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          canvas.width = targetW;
          canvas.height = targetH;
          const ctx = canvas.getContext('2d');
          if (!ctx) { reject(new Error('Canvas not available')); return; }

          // Fill background for non-PNG formats
          if (format !== 'image/png') {
            ctx.fillStyle = bgColor;
            ctx.fillRect(0, 0, targetW, targetH);
          }

          ctx.drawImage(img, 0, 0, targetW, targetH);
          URL.revokeObjectURL(url);

          const ext = FORMAT_OPTIONS.find((f) => f.value === format)?.ext ?? 'png';
          canvas.toBlob((resultBlob) => {
            if (!resultBlob) { reject(new Error('Conversion failed')); return; }
            setOutputSize(resultBlob.size);
            outputRef.current = resultBlob;
            setOutputDims({ w: targetW, h: targetH });
            const previewUrl = URL.createObjectURL(resultBlob);
            setPreviewSrc(previewUrl);
            trackSuccess(tool.id);
            success('Converted successfully!');
            resolve();
          }, format, quality);
        };
        img.onerror = () => reject(new Error('Failed to load SVG'));
        img.src = url;
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Conversion failed';
      toastError(msg);
      trackError(tool.id, msg);
    } finally {
      setIsConverting(false);
    }
  }, [svgContent, useCustom, customW, customH, naturalW, naturalH, scale, format, quality, bgColor, svgFile, tool.id, success, toastError]);

  const outputW = useCustom ? (parseInt(customW) || naturalW) : naturalW * scale;
  const outputH = useCustom ? (parseInt(customH) || naturalH) : naturalH * scale;

  const reset = () => {
    setSvgFile(null);
    setSvgContent('');
    setNaturalW(0);
    setNaturalH(0);
    setPreviewSrc('');
    setOutputSize(0);
  };

  // ── UPLOAD STATE ──────────────────────────────────────────────────
  if (!svgFile) {
    return (
      <div className="min-w-0 w-full max-w-full">
        <DropZone
          accept={['image/svg+xml', '.svg']}
          multiple={false}
          onFiles={handleFiles}
          icon={<ImageIcon className="h-5 w-5" />}
        />
      </div>
    );
  }

  // ── WORKING STATE ─────────────────────────────────────────────────
  return (
    <div className="min-w-0 w-full max-w-full">
      <div className="grid min-w-0 gap-5 lg:grid-cols-[1fr_340px]">
        {/* LEFT COLUMN — Previews */}
        <div className="min-w-0 space-y-4 order-2 lg:order-1">
          <div className="grid grid-cols-2 gap-3">
            {/* ORIGINAL */}
            <div className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs">
              <div className="flex items-center justify-between px-3 py-2 border-b border-slate-100 dark:border-slate-800/60">
                <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Original SVG</span>
                <span className="text-xs font-bold text-slate-700 dark:text-slate-350 tabular-nums">{formatBytes(svgFile.size)}</span>
              </div>
              <div className="flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-4 h-64 border-b border-slate-100 dark:border-slate-800/60 [background-image:radial-gradient(#cbd5e1_1px,transparent_1px)] dark:[background-image:radial-gradient(#334155_1px,transparent_1px)] [background-size:12px_12px]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`data:image/svg+xml;utf8,${encodeURIComponent(svgContent)}`} alt="Original SVG" className="max-h-56 max-w-full object-contain rounded-lg" />
              </div>
              <div className="px-3 py-2.5 space-y-1">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-400 font-semibold">Dimensions</span>
                  <span className="font-bold text-slate-700 dark:text-slate-300">{naturalW} × {naturalH}px</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-400 font-semibold">Format</span>
                  <span className="font-bold text-slate-700 dark:text-slate-300">SVG</span>
                </div>
              </div>
            </div>

            {/* CONVERTED */}
            <div className={`min-w-0 overflow-hidden rounded-2xl border shadow-xs transition-all ${
              previewSrc ? 'border-emerald-250 dark:border-emerald-950 bg-emerald-50/5 dark:bg-emerald-950/5' : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
            }`}>
              <div className="flex items-center justify-between px-3 py-2 border-b border-slate-100 dark:border-slate-800/60">
                <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Converted</span>
                {previewSrc ? (
                  <span className="text-xs font-bold text-emerald-700 dark:text-emerald-450 tabular-nums">{formatBytes(outputSize)}</span>
                ) : (
                  <span className="text-[10px] text-slate-400 italic">not yet</span>
                )}
              </div>
              <div className="flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-4 h-64 border-b border-slate-100 dark:border-slate-800/60 [background-image:radial-gradient(#cbd5e1_1px,transparent_1px)] dark:[background-image:radial-gradient(#334155_1px,transparent_1px)] [background-size:12px_12px]">
                {isConverting ? (
                  <div className="flex flex-col items-center justify-center gap-2">
                    <div className="h-8 w-8 rounded-full border-[3px] border-indigo-200 border-t-indigo-650 animate-spin dark:border-indigo-800" />
                    <span className="text-xs text-slate-500 dark:text-slate-400">Converting…</span>
                  </div>
                ) : previewSrc ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img ref={imgRef} src={previewSrc} alt="Converted Output" className="max-h-56 max-w-full object-contain rounded-lg" />
                ) : (
                  <div className="text-center px-4">
                    <ImageIcon className="h-8 w-8 text-slate-350 dark:text-slate-700 mx-auto mb-2" />
                    <p className="text-xs text-slate-400 font-semibold">Press Convert SVG to see it</p>
                  </div>
                )}
              </div>
              <div className="px-3 py-2.5 space-y-1">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-400 font-semibold">Dimensions</span>
                  <span className="font-bold text-slate-700 dark:text-slate-300">{outputDims.w || outputW} × {outputDims.h || outputH}px</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-400 font-semibold">Format</span>
                  <span className="font-bold text-slate-700 dark:text-slate-300">{format.split('/')[1]?.toUpperCase()}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Workflow Chain / Results action */}
          {previewSrc && !isConverting && (
            <div ref={resultRef} className="scroll-mt-24 rounded-2xl border border-indigo-100 dark:border-indigo-900 bg-white dark:bg-slate-900 p-4 space-y-3 shadow-xs">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-550 dark:text-slate-400">Your picture is ready</h3>
              <div className="flex flex-wrap items-center gap-2.5">
                <ActionBtn
                  onClick={() => {
                    const ext = FORMAT_OPTIONS.find((f) => f.value === format)?.ext ?? 'png';
                    const filename = (svgFile.name.replace(/\.svg$/i, '') ?? 'converted') + '.' + ext;
                    if (outputRef.current) triggerDownload(outputRef.current, filename);
                    trackDownload(tool.id, filename, outputSize);
                  }}
                  variant="primary"
                  size="md"
                  icon={<Download className="h-4 w-4" />}
                >
                  Download Image
                </ActionBtn>
              </div>
            </div>
          )}
        </div>

        {/* RIGHT COLUMN — Settings & Actions */}
        <div className="min-w-0 space-y-4 order-1 lg:order-2">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-4 shadow-xs">
            <div className="flex items-center justify-between pb-1 border-b border-slate-100 dark:border-slate-800/60">
              <h2 className="text-sm font-bold text-slate-800 dark:text-white">Options</h2>
              <button
                type="button"
                onClick={reset}
                className="text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-red-500 cursor-pointer"
              >
                Reset
              </button>
            </div>

            {/* Size scale preset options */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Size</label>
              <div className="flex flex-wrap gap-1.5">
                {SCALE_OPTIONS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => { setScale(s); setUseCustom(false); setPreviewSrc(''); }}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold border transition-all cursor-pointer ${
                      !useCustom && scale === s
                        ? 'border-indigo-600 bg-indigo-50/50 dark:bg-indigo-950/20 text-indigo-750 dark:text-indigo-400'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-650 dark:text-slate-400 hover:border-indigo-300'
                    }`}
                  >
                    {s}x
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => { setUseCustom(true); setPreviewSrc(''); }}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold border transition-all cursor-pointer ${
                    useCustom
                      ? 'border-indigo-600 bg-indigo-50/50 dark:bg-indigo-950/20 text-indigo-750 dark:text-indigo-400'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-655 dark:text-slate-400 hover:border-indigo-300'
                  }`}
                >
                  Custom
                </button>
              </div>

              {/* Custom inputs */}
              {useCustom && (
                <div className="flex items-center gap-1.5 pt-1.5">
                  <input aria-label="Custom width"
                    type="number"
                    placeholder={String(naturalW)}
                    value={customW}
                    onChange={(e) => {
                      const w = e.target.value;
                      setCustomW(w);
                      setPreviewSrc('');
                      if (naturalW > 0 && naturalH > 0 && w) {
                        const r = naturalH / naturalW;
                        setCustomH(String(Math.round(parseFloat(w) * r)));
                      }
                    }}
                    className="w-20 rounded-xl border border-slate-200 dark:border-slate-850 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs text-slate-700 dark:text-slate-250 focus:outline-none focus:ring-2 focus:ring-indigo-400"
                  />
                  <span className="text-slate-400 text-xs">×</span>
                  <input aria-label="Custom height"
                    type="number"
                    placeholder={String(naturalH)}
                    value={customH}
                    onChange={(e) => {
                      const h = e.target.value;
                      setCustomH(h);
                      setPreviewSrc('');
                      if (naturalW > 0 && naturalH > 0 && h) {
                        const r = naturalW / naturalH;
                        setCustomW(String(Math.round(parseFloat(h) * r)));
                      }
                    }}
                    className="w-20 rounded-xl border border-slate-200 dark:border-slate-850 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs text-slate-700 dark:text-slate-250 focus:outline-none focus:ring-2 focus:ring-indigo-400"
                  />
                  <span className="text-[10px] text-slate-400 font-medium font-mono">px</span>
                </div>
              )}
            </div>

            {/* Output formats preset pills */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Format</label>
              <div className="grid grid-cols-3 gap-1.5">
                {FORMAT_OPTIONS.map((f) => (
                  <button
                    key={f.value}
                    type="button"
                    onClick={() => { setFormat(f.value); setPreviewSrc(''); }}
                    className={`rounded-xl border p-2 text-center transition-all text-[11px] cursor-pointer ${
                      format === f.value
                        ? 'border-indigo-600 bg-indigo-50/50 dark:bg-indigo-950/20 text-indigo-755 dark:text-indigo-400 font-bold'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-650 dark:text-slate-450 hover:border-indigo-300'
                    }`}
                  >
                    {f.label.split(' ')[0]}
                  </button>
                ))}
              </div>
            </div>

            {/* Background Color selector */}
            {format !== 'image/png' && (
              <div className="space-y-1.5">
                <label htmlFor="svg-bg-2" className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  Background Color
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="svg-bg-2"
                    type="color"
                    value={bgColor}
                    onChange={(e) => { setBgColor(e.target.value); setPreviewSrc(''); }}
                    className="h-9 w-12 cursor-pointer rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-0.5"
                  />
                  <span className="text-xs font-mono text-slate-500 dark:text-slate-400">{bgColor}</span>
                </div>
              </div>
            )}

            {/* Quality control slider */}
            {format !== 'image/png' && (
              <div className="space-y-1.5">
                <div className="flex justify-between items-center text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  <span>Quality</span>
                  <span className="text-slate-650 dark:text-slate-350 text-xs">{Math.round(quality * 100)}%</span>
                </div>
                <input aria-label="Quality"
                  type="range" min={0.1} max={1} step={0.01}
                  value={quality}
                  onChange={(e) => { setQuality(parseFloat(e.target.value)); setPreviewSrc(''); }}
                  className="w-full accent-indigo-600"
                />
              </div>
            )}

            <ActionBtn
              onClick={convert}
              disabled={isConverting}
              loading={isConverting}
              size="md"
              icon={<ArrowRight className="h-4 w-4" />}
            >
              {isConverting ? 'Converting…' : 'Convert SVG'}
            </ActionBtn>
          </div>
        </div>
      </div>
    </div>
  );
}
