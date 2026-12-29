'use client';

import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Download, FlipHorizontal2, Images, RefreshCcw, RotateCw } from 'lucide-react';
import type { Tool } from '@/lib/catalog';
import type { ToolAssistantSuggestion, ToolResultSummary } from '@/lib/tool-types';
import { DropZone } from '@/components/tools/shared/DropZone';
import { ActionBtn } from '@/components/tools/shared/ActionBtn';
import { triggerDownload } from '@/lib/tool-utils';
import { SOCIAL_PLATFORMS, type SocialPreset } from '@/lib/social-presets';
import { usePhotoGestures } from '@/lib/hooks/usePhotoGestures';
import {
  MAX_ZOOM, START_FRAMING, cropFor, dragFraming, drawBlurredBackdrop, drawSharp, loadPhoto, mirror, saveCanvas, turnRight, zoomFraming,
  type Framing, type LoadedPhoto, type PhotoFormat, type PhotoSource,
} from '@/lib/image-processing/frame';
import { Choice, ChoiceRow, ColorChoice, Group, Slider, pixelRatio, useStageSize } from '@/components/tools/shared/Controls';
import { PlatformMark } from './PlatformMark';

type Props = {
  tool: Tool;
  workflowConfig?: ToolAssistantSuggestion | null;
  onResultChange?: (result: ToolResultSummary | null) => void;
};

type Look = { framing: Framing; whole: boolean; background: string };

/** The one place that draws the picture, so the download is exactly what the screen shows. */
function paint(ctx: CanvasRenderingContext2D, photo: PhotoSource, width: number, height: number, look: Look) {
  if (!look.whole) {
    drawSharp(ctx, photo, cropFor(photo.width, photo.height, width, height, look.framing), 0, 0, width, height);
    return;
  }
  if (look.background === 'blur') drawBlurredBackdrop(ctx, photo, width, height);
  else {
    ctx.fillStyle = look.background;
    ctx.fillRect(0, 0, width, height);
  }
  const scale = Math.min(width / photo.width, height / photo.height);
  const w = photo.width * scale;
  const h = photo.height * scale;
  drawSharp(ctx, photo, { sx: 0, sy: 0, sw: photo.width, sh: photo.height }, (width - w) / 2, (height - h) / 2, w, h);
}

const platformFor = (toolId: string) => SOCIAL_PLATFORMS.find((p) => toolId.startsWith(p.id)) ?? SOCIAL_PLATFORMS[0];

export default function SocialMediaResizer({ tool, workflowConfig, onResultChange }: Props) {
  const [file, setFile] = useState<File | null>(null);
  const [photo, setPhoto] = useState<LoadedPhoto | null>(null);
  const [platform, setPlatform] = useState(() => platformFor(tool.id));
  const [preset, setPreset] = useState<SocialPreset>(() => platformFor(tool.id).presets[0]);
  const [framing, setFraming] = useState<Framing>(START_FRAMING);
  const [whole, setWhole] = useState(false);
  const [background, setBackground] = useState('blur');
  const [format, setFormat] = useState<PhotoFormat>('jpeg');
  const [busy, setBusy] = useState<'one' | 'all' | null>(null);
  const [problem, setProblem] = useState('');

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const loadId = useRef(0);
  const stage = useStageSize(stageRef, preset.width, preset.height, Boolean(photo));
  // The tool pages for one network only show that network.
  const onlyOne = tool.id !== 'social-media-resizer';

  const [appliedConfig, setAppliedConfig] = useState<ToolAssistantSuggestion | null | undefined>(null);
  if (workflowConfig !== appliedConfig) {
    setAppliedConfig(workflowConfig);
    const match = workflowConfig?.width
      ? SOCIAL_PLATFORMS.find((p) => p.presets.some((s) => s.width === workflowConfig.width && s.height === workflowConfig.height))
      : undefined;
    if (match) {
      setPlatform(match);
      setPreset(match.presets.find((s) => s.width === workflowConfig!.width && s.height === workflowConfig!.height)!);
    }
  }

  const open = async (files: File[]) => {
    const next = files[0];
    if (!next) return;
    const id = ++loadId.current;
    setProblem('');
    try {
      const loaded = await loadPhoto(next, 4096);
      if (id !== loadId.current) return;
      setFile(next);
      setPhoto(loaded);
      setFraming(START_FRAMING);
      setFormat(next.type === 'image/png' ? 'png' : 'jpeg');
    } catch (error) {
      if (id === loadId.current) setProblem(error instanceof Error ? error.message : 'That photo could not be opened.');
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !photo) return;
    const frame = requestAnimationFrame(() => {
      const ratio = pixelRatio();
      canvas.width = stage.w * ratio;
      canvas.height = stage.h * ratio;
      const ctx = canvas.getContext('2d');
      if (ctx) paint(ctx, photo.preview, canvas.width, canvas.height, { framing, whole, background });
    });
    return () => cancelAnimationFrame(frame);
  }, [photo, framing, whole, background, stage.w, stage.h]);

  const setZoom = (next: (zoom: number) => number) => {
    if (photo) setFraming((f) => zoomFraming(photo.preview.width, photo.preview.height, stage.w, stage.h, f, next(f.zoom)));
  };
  const move = (dx: number, dy: number) => {
    if (photo && !whole) setFraming((f) => dragFraming(photo.preview.width, photo.preview.height, stage.w, stage.h, f, dx, dy));
  };
  const gestures = usePhotoGestures({ onMove: move, onZoom: (factor) => !whole && setZoom((z) => z * factor) });
  const onKeyDown = (event: KeyboardEvent) => {
    const steps: Record<string, [number, number]> = { ArrowLeft: [12, 0], ArrowRight: [-12, 0], ArrowUp: [0, 12], ArrowDown: [0, -12] };
    if (steps[event.key]) {
      event.preventDefault();
      move(...steps[event.key]);
    } else if (event.key === '+' || event.key === '=') setZoom((z) => z * 1.1);
    else if (event.key === '-') setZoom((z) => z / 1.1);
  };

  const edit = (change: (canvas: HTMLCanvasElement) => HTMLCanvasElement, turned: boolean) => {
    setPhoto((p) => p && { ...p, full: change(p.full), preview: change(p.preview), originalWidth: turned ? p.originalHeight : p.originalWidth, originalHeight: turned ? p.originalWidth : p.originalHeight });
    setFraming((f) => (turned ? START_FRAMING : { ...f, x: 1 - f.x }));
  };

  const render = async (target: SocialPreset): Promise<Blob> => {
    const canvas = document.createElement('canvas');
    canvas.width = target.width;
    canvas.height = target.height;
    const ctx = canvas.getContext('2d');
    if (!ctx || !photo) throw new Error('The picture could not be made. Please try again.');
    if (format === 'jpeg') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, target.width, target.height);
    }
    paint(ctx, photo.full, target.width, target.height, { framing, whole, background });
    const blob = await saveCanvas(canvas, format, target.maxBytes);
    canvas.width = canvas.height = 0;
    return blob;
  };
  const nameFor = (target: SocialPreset) =>
    `${(file?.name ?? 'photo').replace(/\.[^.]+$/, '')}-${platform.id}-${target.label.toLowerCase().replace(/\s+/g, '-')}.${format === 'jpeg' ? 'jpg' : format}`;

  const save = async (all: boolean) => {
    if (busy || !file) return;
    setBusy(all ? 'all' : 'one');
    setProblem('');
    try {
      let blob: Blob;
      if (all) {
        const { default: JSZip } = await import('jszip');
        const zip = new JSZip();
        for (const target of platform.presets) zip.file(nameFor(target), await render(target));
        blob = await zip.generateAsync({ type: 'blob' });
        triggerDownload(blob, `${platform.id}-all-sizes.zip`);
      } else {
        blob = await render(preset);
        triggerDownload(blob, nameFor(preset));
      }
      onResultChange?.({
        title: `${tool.name} output`, inputSizeBytes: file.size, outputSizeBytes: blob.size, outputFormat: all ? 'zip' : format,
        targetLabel: `${preset.width}x${preset.height}px`, statusLabel: 'ready', outputCount: all ? platform.presets.length : 1,
      });
    } catch (error) {
      setProblem(error instanceof Error ? error.message : 'The picture could not be saved. Please try again.');
    } finally {
      setBusy(null);
    }
  };

  if (!photo) {
    return <DropZone accept="image/*" onFiles={open} errorMessage={problem || null} inputLabel="Choose a photo" />;
  }

  const crop = cropFor(photo.originalWidth, photo.originalHeight, preset.width, preset.height, framing);
  const soft = whole
    ? Math.min(preset.width / photo.originalWidth, preset.height / photo.originalHeight) > 1.3
    : preset.width / crop.sw > 1.3;

  return (
    <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
      <div className="min-w-0 rounded-2xl border border-slate-200 bg-slate-100 p-3 dark:border-slate-800 dark:bg-slate-950 sm:p-4 lg:sticky lg:top-24">
        <div ref={stageRef} className="flex min-w-0 justify-center">
          <div
            {...gestures}
            role="application"
            tabIndex={0}
            aria-label="Your photo. Drag, or use the arrow keys, to move it. Plus and minus zoom."
            onKeyDown={onKeyDown}
            className={`relative select-none overflow-hidden rounded-md shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 ${whole ? '' : 'cursor-grab touch-none active:cursor-grabbing'}`}
            style={{ width: stage.w, height: stage.h }}
          >
            <canvas ref={canvasRef} className="block h-full w-full" />
            {preset.round ? <div aria-hidden className="pointer-events-none absolute inset-0 rounded-full shadow-[0_0_0_9999px_rgba(0,0,0,0.45)] ring-2 ring-white" /> : null}
            {preset.safe ? (
              <div
                aria-hidden
                className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 border-2 border-dashed border-white shadow-[0_0_0_9999px_rgba(0,0,0,0.35)]"
                style={{ width: `${(preset.safe.width / preset.width) * 100}%`, height: `${(preset.safe.height / preset.height) * 100}%` }}
              />
            ) : null}
          </div>
        </div>
        <p className="mt-2 text-center text-sm text-slate-600 dark:text-slate-300">
          {preset.safe ? 'Phones show only the part inside the dashed box.' : preset.round ? 'Shown as a circle. The file is saved square.' : whole ? 'The whole photo is kept.' : 'Drag the photo to choose what shows.'}
        </p>
        <div className="mt-1 flex items-center gap-2">
          <div className="min-w-0 flex-1">
            {whole ? null : <Slider label="Zoom" min={1} max={MAX_ZOOM} step={0.01} value={framing.zoom} onChange={(z) => setZoom(() => z)} />}
          </div>
          <Choice active={false} label="Turn right" onClick={() => edit(turnRight, true)}><RotateCw className="h-4 w-4" /></Choice>
          <Choice active={false} label="Mirror" onClick={() => edit(mirror, false)}><FlipHorizontal2 className="h-4 w-4" /></Choice>
          <Choice active={false} label="Use another photo" onClick={() => { setPhoto(null); setFile(null); }}><RefreshCcw className="h-4 w-4" /></Choice>
        </div>
      </div>

      <div className="grid min-w-0 gap-5 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        {onlyOne ? null : (
          <Group title="Where will you post it?">
            <ChoiceRow>
              {SOCIAL_PLATFORMS.map((p) => (
                <Choice key={p.id} active={p.id === platform.id} onClick={() => { setPlatform(p); setPreset(p.presets[0]); }}>
                  <PlatformMark id={p.id} />{p.label}
                </Choice>
              ))}
            </ChoiceRow>
          </Group>
        )}

        <Group title={onlyOne ? `What is it for on ${platform.label}?` : 'What is it for?'}>
          <div className="grid grid-cols-2 gap-2">
            {platform.presets.map((p) => {
              const unit = 26 / Math.max(p.width, p.height);
              return (
                <Choice key={p.id} active={p.id === preset.id} onClick={() => setPreset(p)} className="min-h-14 !justify-start text-left">
                  <span aria-hidden className="grid h-7 w-7 shrink-0 place-items-center">
                    <span className={`border-2 border-current ${p.round ? 'rounded-full' : 'rounded-[3px]'}`} style={{ width: Math.max(8, p.width * unit), height: Math.max(8, p.height * unit) }} />
                  </span>
                  <span className="min-w-0 leading-tight">
                    <span className="block">{p.label}</span>
                    <span className="block text-xs font-normal text-slate-500 dark:text-slate-400">{p.width} × {p.height}</span>
                  </span>
                </Choice>
              );
            })}
          </div>
        </Group>

        <Group title="If the shape is different">
          <div className="grid grid-cols-2 gap-2">
            <Choice active={!whole} onClick={() => setWhole(false)}>Fill the space</Choice>
            <Choice active={whole} onClick={() => setWhole(true)}>Keep whole photo</Choice>
          </div>
          {whole ? (
            <div className="mt-3">
              <ColorChoice value={background} onChange={setBackground} before={<Choice active={background === 'blur'} onClick={() => setBackground('blur')} className="!min-h-10">Blurred</Choice>} />
            </div>
          ) : null}
        </Group>

        <Group title="Save as">
          <div className="grid grid-cols-3 gap-2">
            {(['jpeg', 'png', 'webp'] as const).map((f) => (
              <Choice key={f} active={format === f} onClick={() => setFormat(f)}>{f === 'jpeg' ? 'JPG' : f === 'png' ? 'PNG' : 'WebP'}</Choice>
            ))}
          </div>
        </Group>

        {soft ? <p className="text-sm text-amber-700 dark:text-amber-300">Your photo is smaller than this size, so it may look a little soft.</p> : null}
        {problem ? <p role="alert" className="text-sm font-medium text-rose-700 dark:text-rose-300">{problem}</p> : null}

        <ActionBtn size="lg" fullWidth className="tv-main-action" loading={busy === 'one'} disabled={busy !== null} onClick={() => save(false)} icon={<Download className="h-4 w-4" />}>
          Download {preset.label.toLowerCase()}
        </ActionBtn>
        <ActionBtn variant="secondary" fullWidth loading={busy === 'all'} disabled={busy !== null} onClick={() => save(true)} icon={<Images className="h-4 w-4" />}>
          All {platform.presets.length} {platform.label} sizes (ZIP)
        </ActionBtn>
      </div>
    </div>
  );
}
