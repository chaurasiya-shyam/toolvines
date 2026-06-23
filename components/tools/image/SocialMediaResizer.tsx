'use client';

import { useState, useEffect } from 'react';
import { Download, FileImage, RefreshCcw, Sparkles, Zap } from 'lucide-react';
import type { Tool } from '@/lib/catalog';
import { DropZone } from '@/components/tools/shared/DropZone';
import { PreviewPanel } from '@/components/tools/shared/PreviewPanel';
import { StatRow } from '@/components/tools/shared/StatRow';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';
import { useImageProcessor } from '@/lib/hooks/useImageProcessor';
import { formatBytes, formatPercentChange, triggerDownload } from '@/lib/tool-utils';
import type { ToolAssistantSuggestion, ToolResultSummary } from '@/lib/tool-types';
import { errorStatus, type UiStatus } from '@/lib/ui-status';
import { SOCIAL_PLATFORMS, type SocialPreset } from '@/lib/social-presets';
import { sanitizeDownloadFilename } from '@/lib/validation';

type Props = {
  tool: Tool;
  workflowConfig?: ToolAssistantSuggestion | null;
  onResultChange?: (result: ToolResultSummary | null) => void;
};

export default function SocialMediaResizer({ tool, workflowConfig, onResultChange }: Props) {
  const { readFile, processImage, loading, error: processorError, clearError } = useImageProcessor();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState(''); // current source
  const [origW, setOrigW] = useState(0);
  const [origH, setOrigH] = useState(0);
  const defaultPlatformId = (() => {
    if (tool.id.startsWith('instagram')) return 'instagram';
    if (tool.id.startsWith('facebook')) return 'facebook';
    if (tool.id.startsWith('youtube')) return 'youtube';
    if (tool.id.startsWith('linkedin')) return 'linkedin';
    if (tool.id.startsWith('twitter') || tool.id.startsWith('x-')) return 'twitter';
    return SOCIAL_PLATFORMS[0].id;
  })();
  const defaultPlatform = SOCIAL_PLATFORMS.find(p => p.id === defaultPlatformId) || SOCIAL_PLATFORMS[0];

  const [platformId, setPlatformId] = useState(defaultPlatform.id);
  const [preset, setPreset] = useState<SocialPreset>(defaultPlatform.presets[0]);
  const [output, setOutput] = useState('');
  const [outputBlob, setOutputBlob] = useState<Blob | null>(null);
  const [status, setStatus] = useState<UiStatus>(null);
  const [prevToolId, setPrevToolId] = useState(tool.id);
  const [prevWorkflowConfig, setPrevWorkflowConfig] = useState<any>(null);

  if (workflowConfig !== prevWorkflowConfig) {
    setPrevWorkflowConfig(workflowConfig);
    if (workflowConfig) {
      const { width, height } = workflowConfig;
      if (width && height) {
        for (const p of SOCIAL_PLATFORMS) {
          const matchedPreset = p.presets.find(pr => pr.width === width && pr.height === height);
          if (matchedPreset) {
            setPlatformId(p.id);
            setPreset(matchedPreset);
            setOutput('');
            setOutputBlob(null);
            break;
          }
        }
      }
    }
  }

  if (tool.id !== prevToolId) {
    setPrevToolId(tool.id);
    const nextPlatformId = (() => {
      if (tool.id.startsWith('instagram')) return 'instagram';
      if (tool.id.startsWith('facebook')) return 'facebook';
      if (tool.id.startsWith('youtube')) return 'youtube';
      if (tool.id.startsWith('linkedin')) return 'linkedin';
      if (tool.id.startsWith('twitter') || tool.id.startsWith('x-')) return 'twitter';
      return SOCIAL_PLATFORMS[0].id;
    })();
    const nextPlatform = SOCIAL_PLATFORMS.find(p => p.id === nextPlatformId) || SOCIAL_PLATFORMS[0];
    setPlatformId(nextPlatform.id);
    setPreset(nextPlatform.presets[0]);
    setOutput('');
    setOutputBlob(null);
  }

  const platform = SOCIAL_PLATFORMS.find(p => p.id === platformId)!;

  async function onFiles(files: File[]) {
    const next = files[0];
    if (!next) return;
    try {
      clearError(); setStatus(null);
      const img = await readFile(next);
      setFile(next);
      setPreview(img.src);
      setOrigW(img.width);
      setOrigH(img.height);
      setOutput(''); setOutputBlob(null);
    } catch (e) {
      setStatus(errorStatus(e instanceof Error ? e.message : 'Could not read this image file.'));
      setFile(null); setPreview(''); setOutput(''); setOutputBlob(null);
      setOrigW(0); setOrigH(0);
    }
  }

  // Crop is forced to the active preset's aspect ratio.
  function onCrop(blob: Blob, dataUrl: string) {
    const croppedFile = new File([blob], file!.name, { type: blob.type });
    setFile(croppedFile);
    setPreview(dataUrl); // PreviewPanel shows the cropped frame
    setOutput(''); setOutputBlob(null);
    const img = new Image();
    img.onload = () => {
      setOrigW(img.width);
      setOrigH(img.height);
    };
    img.src = dataUrl;
  }

  async function generate() {
    if (!preview) return;
    setStatus(null);
    // Standard compact format: JPEG at 80% quality to prevent size bumping
    const mimeType = 'image/jpeg';
    try {
      const result = await processImage({
        src: preview,
        width: preset.width,
        height: preset.height,
        mimeType,
        quality: 80,
      });
      setOutput(result.dataUrl);
      setOutputBlob(result.blob);
    } catch (e) {
      setStatus(errorStatus(e instanceof Error ? e.message : 'Resize failed.'));
    }
  }

  function reset() {
    clearError(); setStatus(null);
    setFile(null); setPreview(''); setOutput(''); setOutputBlob(null);
    setOrigW(0); setOrigH(0);
    onResultChange?.(null);
  }

  const outputSize = outputBlob?.size ?? 0;
  const inputSize = file?.size ?? 0;

  useEffect(() => {
    if (!onResultChange || !file || !outputBlob) return;
    onResultChange({
      title: `${tool.name} output ready`,
      inputSizeBytes: file.size,
      outputSizeBytes: outputBlob.size,
      inputDimensions: `${origW}x${origH}`,
      outputDimensions: `${preset.width}x${preset.height}`,
      percentSaved: file.size > outputBlob.size ? ((file.size - outputBlob.size) / file.size) * 100 : 0,
      outputFormat: 'jpeg',
      modeLabel: 'Social Resize',
      targetLabel: `${preset.width}x${preset.height}px`,
      statusLabel: 'Output ready',
      outputCount: 1,
    });
  }, [file, outputBlob, onResultChange, origH, origW, preset, platform.id, tool.name]);

  if (!file) {
    return (
      <div className="min-w-0 w-full max-w-full">
        <DropZone
          accept="image/png,image/jpeg,image/webp"
          onFiles={onFiles}
          label="Drop a photo or logo to resize for social"
          sublabel="Instagram · Facebook · YouTube · LinkedIn · X (Twitter) · Logo — 100% in your browser"
          icon={<FileImage className="h-5 w-5" />}
        />
      </div>
    );
  }

  return (
    <div className="min-w-0 w-full max-w-full">
      <div className="grid min-w-0 gap-5 lg:grid-cols-[1fr_340px]">
        {/* LEFT: crop + preview panels */}
        <div className="min-w-0 space-y-4 order-2 lg:order-1">
          <div className="grid grid-cols-2 gap-3">
            {/* SOURCE PANEL */}
            <div className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="flex items-center justify-between px-3 py-2 border-b border-slate-100">
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                  Source Image
                </span>
                <span className="text-xs font-bold text-slate-700 tabular-nums">
                  {formatBytes(inputSize)}
                </span>
              </div>
              <PreviewPanel
                title={`Crop for ${preset.label}`}
                src={preview}
                alt="Source"
                emptyLabel="Source"
                // Pass desired aspect ratio through so the crop handles snap to it
                cropAspectRatio={preset.width / preset.height}
                onCrop={onCrop}
              />
              <div className="px-3 py-2.5 space-y-1 border-t border-slate-50">
                <StatRow label="Dimensions" value={`${origW} × ${origH}px`} />
                <StatRow label="Format" value={file.type.replace('image/', '').toUpperCase()} />
              </div>
            </div>

            {/* OUTPUT PREVIEW PANEL */}
            <div className={`min-w-0 overflow-hidden rounded-2xl border shadow-sm transition-all ${
              outputBlob ? 'border-indigo-200 bg-indigo-50/30' : 'border-slate-200 bg-white'
            }`}>
              <div className="flex items-center justify-between px-3 py-2 border-b border-slate-100">
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                  Resized Output
                </span>
                {outputSize > 0 ? (
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-indigo-700 tabular-nums">{formatBytes(outputSize)}</span>
                    <span className="text-[10px] font-black text-indigo-600 bg-indigo-100 px-1.5 py-0.5 rounded-full">
                      {formatPercentChange(outputSize, inputSize)}
                    </span>
                  </div>
                ) : (
                  <span className="text-[10px] text-slate-400 italic">not yet</span>
                )}
              </div>
              {output ? (
                <>
                  <PreviewPanel title="Resized" src={output} alt="Resized" emptyLabel="" />
                  <div className="px-3 py-2.5 space-y-1 border-t border-slate-50">
                    <StatRow label="Target Preset" value={`${preset.width} × ${preset.height}px`} highlight />
                    <StatRow label="Format" value="JPG" />
                  </div>
                </>
              ) : (
                <div className="flex flex-col items-center justify-center py-10 text-center px-4">
                  {loading ? (
                    <>
                      <div className="h-8 w-8 rounded-full border-[3px] border-indigo-200 border-t-indigo-600 animate-spin mb-3" />
                      <p className="text-xs font-semibold text-indigo-600">Generating…</p>
                    </>
                  ) : (
                    <>
                      <div className="h-12 w-12 rounded-full bg-slate-100 flex items-center justify-center mb-3">
                        <Zap className="h-5 w-5 text-slate-300" />
                      </div>
                      <p className="text-xs font-semibold text-slate-400">Press <span className="text-indigo-600">Generate</span> to preview</p>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Download bar */}
          {outputBlob && (
            <div className="rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-50 to-violet-50 p-4 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-6 flex-wrap">
                  <div className="text-center">
                    <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide mb-0.5">Original</p>
                    <p className="text-lg font-black text-slate-700 tabular-nums leading-none">{origW} × {origH}px</p>
                  </div>
                  <div className="text-slate-300 font-light text-xl">→</div>
                  <div className="text-center">
                    <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide mb-0.5">Resized</p>
                    <p className="text-lg font-black text-indigo-600 tabular-nums leading-none">{preset.width} × {preset.height}px</p>
                  </div>
                  <div className="text-center">
                    <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide mb-0.5">File size</p>
                    <p className="text-lg font-black text-indigo-600 leading-none">{formatBytes(outputSize)}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => triggerDownload(outputBlob, sanitizeDownloadFilename(`${tool.id}-${preset.id}.jpg`, 'social.jpg'))}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white shadow-md shadow-indigo-200 hover:bg-indigo-700 active:scale-95 transition-all"
                >
                  <Download className="h-4 w-4" /> Download
                </button>
              </div>
            </div>
          )}

          {status && <StatusBadge type={status.type}>{status.message}</StatusBadge>}
          {processorError && !status && <StatusBadge type="error">{processorError}</StatusBadge>}
        </div>

        {/* RIGHT: platform → preset picker sidebar */}
        <div className="order-1 lg:order-2 lg:sticky lg:top-6 lg:self-start space-y-3">
          {/* Platform Picker */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-2.5">
              Platform
            </label>
            <div className="grid grid-cols-3 gap-2">
              {SOCIAL_PLATFORMS.map(p => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setPlatformId(p.id);
                    setPreset(p.presets[0]);
                    setOutput('');
                    setOutputBlob(null);
                  }}
                  className={`rounded-xl py-2 text-[11px] font-bold transition-all ${
                    platformId === p.id
                      ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-200'
                      : 'border border-slate-200 bg-slate-50 text-slate-600 hover:border-indigo-200 hover:text-indigo-600'
                  }`}
                >
                  {p.label.split(' ')[0]} {/* Shorten label for layout grid */}
                </button>
              ))}
            </div>
          </div>

          {/* Size / Preset Picker */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-2">
            <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-1">
              Dimensions / Preset
            </label>
            <div className="space-y-1.5 max-h-[220px] overflow-y-auto pr-1">
              {platform.presets.map(p => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setPreset(p);
                    setOutput('');
                    setOutputBlob(null);
                  }}
                  className={`w-full flex justify-between items-center rounded-xl px-3 py-2.5 text-xs font-bold transition-all ${
                    preset.id === p.id
                      ? 'border-2 border-indigo-600 bg-indigo-50/50 text-indigo-700'
                      : 'border border-slate-200 text-slate-600 hover:border-indigo-200 hover:text-indigo-600 bg-white'
                  }`}
                >
                  <span>{p.label}</span>
                  <span className="tabular-nums text-slate-400">{p.width} × {p.height}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Primary Action Button */}
          <button
            type="button"
            onClick={generate}
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-br from-indigo-500 to-indigo-700 px-6 py-4 text-sm font-black text-white shadow-lg shadow-indigo-200 hover:from-indigo-400 hover:to-indigo-600 hover:shadow-xl active:scale-[0.97] transition-all disabled:opacity-60"
          >
            {loading ? (
              <>
                <div className="h-4 w-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
                Generating…
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                Generate Output
              </>
            )}
          </button>

          {/* Reset Button */}
          <button
            type="button"
            onClick={reset}
            className="w-full flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-500 hover:text-rose-600 hover:border-rose-200 active:scale-95 transition-all shadow-sm"
          >
            <RefreshCcw className="h-3.5 w-3.5" /> Reset
          </button>
        </div>
      </div>
    </div>
  );
}
