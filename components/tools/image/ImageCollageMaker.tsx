'use client';

import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { ArrowLeft, ArrowRight, Download, Plus, RotateCw, Shuffle, Trash2, X } from 'lucide-react';
import type { Tool } from '@/lib/catalog';
import type { ToolAssistantSuggestion, ToolResultSummary } from '@/lib/tool-types';
import { DropZone } from '@/components/tools/shared/DropZone';
import { ActionBtn } from '@/components/tools/shared/ActionBtn';
import { triggerDownload } from '@/lib/tool-utils';
import { usePhotoGestures } from '@/lib/hooks/usePhotoGestures';
import {
  MAX_ZOOM, START_FRAMING, cropFor, dragFraming, drawSharp, loadPhoto, saveCanvas, turnRight, zoomFraming,
  type Framing, type LoadedPhoto, type PhotoFormat,
} from '@/lib/image-processing/frame';
import { MAX_COLLAGE_PHOTOS, bestLayout, layoutsFor, placeCells, stitch, type Cell } from '@/lib/image-processing/collage-layouts';
import { Choice, ChoiceRow, ColorChoice, Group, Slider, pixelRatio, useStageSize } from '@/components/tools/shared/Controls';

type Props = {
  tool: Tool;
  workflowConfig?: ToolAssistantSuggestion | null;
  onResultChange?: (result: ToolResultSummary | null) => void;
};

type Photo = LoadedPhoto & { id: number; name: string; bytes: number; framing: Framing };

const SHAPES = [
  { id: 'square', label: 'Square', w: 1, h: 1 },
  { id: 'portrait', label: 'Portrait', w: 4, h: 5 },
  { id: 'story', label: 'Story', w: 9, h: 16 },
  { id: 'wide', label: 'Wide', w: 16, h: 9 },
  { id: 'print', label: 'Print 4 × 6', w: 2, h: 3 },
  { id: 'a4', label: 'A4 page', w: 210, h: 297 },
] as const;
const STITCH = [
  { id: 'down', label: 'One below another' },
  { id: 'across', label: 'Side by side' },
] as const;

const SIZES = [
  { id: 2000, label: 'Normal' },
  { id: 4000, label: 'Large' },
] as const;

const ratioOf = (photo: Photo) => photo.full.width / photo.full.height;
const isDark = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000 < 140;
};

type Look = { gap: number; corners: number; color: string; title: string };
type Board = { width: number; height: number; cells: Cell[]; titleBox: number };

/** Where everything goes, in pixels, for a picture whose long side is `size`. */
function planBoard(photos: Photo[], shapeId: string, layoutCells: Cell[] | undefined, look: Look, size: number): Board {
  const gap = (look.gap / 1000) * size;
  if (shapeId === 'down' || shapeId === 'across') {
    const strip = stitch(photos.map(ratioOf), shapeId, size * 0.6, gap, size === 4000 ? 12000 : size * 4);
    const titleBox = look.title ? strip.width * 0.09 : 0;
    return { ...strip, height: Math.round(strip.height + titleBox), titleBox };
  }
  const shape = SHAPES.find((s) => s.id === shapeId) ?? SHAPES[0];
  const scale = size / Math.max(shape.w, shape.h);
  const width = Math.round(shape.w * scale);
  const height = Math.round(shape.h * scale);
  const titleBox = look.title ? Math.round(Math.min(width, height) * 0.12) : 0;
  return { width, height, titleBox, cells: placeCells(layoutCells ?? [], width, height - titleBox, gap) };
}

/** The one place that draws the collage, so the download is exactly what the screen shows. */
function paint(ctx: CanvasRenderingContext2D, board: Board, photos: Photo[], look: Look, scale: number, source: 'full' | 'preview') {
  ctx.fillStyle = look.color;
  ctx.fillRect(0, 0, board.width * scale, board.height * scale);
  board.cells.forEach((cell, i) => {
    const photo = photos[i];
    if (!photo) return;
    const image = photo[source];
    const [x, y, w, h] = [cell.x, cell.y, cell.w, cell.h].map((n) => n * scale);
    ctx.save();
    if (look.corners > 0) {
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, (Math.min(w, h) / 2) * (look.corners / 100));
      ctx.clip();
    }
    drawSharp(ctx, image, cropFor(image.width, image.height, w, h, photo.framing), x, y, w, h);
    ctx.restore();
  });
  if (board.titleBox && look.title) {
    const boxH = board.titleBox * scale;
    const maxW = board.width * scale * 0.92;
    let fontSize = boxH * 0.5;
    ctx.fillStyle = isDark(look.color) ? '#ffffff' : '#111827';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const font = (px: number) => `600 ${px}px "Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif`;
    ctx.font = font(fontSize);
    const measured = ctx.measureText(look.title).width;
    if (measured > maxW) {
      fontSize *= maxW / measured;
      ctx.font = font(fontSize);
    }
    ctx.fillText(look.title, (board.width * scale) / 2, board.height * scale - boxH / 2);
  }
}

export default function ImageCollageMaker({ tool, onResultChange }: Props) {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [shape, setShape] = useState<string>('square');
  /** null = the layout that cuts the least off the photos. */
  const [picked, setPicked] = useState<string | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [target, setTarget] = useState<number | null>(null);
  const [look, setLook] = useState<Look>({ gap: 12, corners: 0, color: '#ffffff', title: '' });
  const [format, setFormat] = useState<PhotoFormat>('jpeg');
  const [size, setSize] = useState<number>(2000);
  const [busy, setBusy] = useState<'open' | 'save' | null>(null);
  const [problem, setProblem] = useState('');

  const nextId = useRef(1);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const addRef = useRef<HTMLInputElement>(null);

  const stitched = shape === 'down' || shape === 'across';
  const layouts = useMemo(() => layoutsFor(photos.length), [photos.length]);
  const shapeInfo = SHAPES.find((s) => s.id === shape) ?? SHAPES[0];
  const layout = layouts.find((l) => l.id === picked) ?? bestLayout(photos.map(ratioOf), shapeInfo.w / shapeInfo.h);
  const board = useMemo(() => planBoard(photos, shape, layout?.cells, look, size), [photos, shape, layout, look, size]);
  const stage = useStageSize(stageRef, board.width, board.height, photos.length > 0);
  const scale = stage.w / board.width;

  const add = async (files: File[]) => {
    const pictures = files.filter((file) => file.type.startsWith('image/'));
    const room = MAX_COLLAGE_PHOTOS - photos.length;
    setProblem(pictures.length > room ? `A collage can hold ${MAX_COLLAGE_PHOTOS} photos. The first ${room} were added.` : '');
    if (!pictures.length || room <= 0) return;
    setBusy('open');
    const failed: string[] = [];
    // One at a time, so a phone never holds many full-size photos at once.
    for (const file of pictures.slice(0, room)) {
      try {
        const loaded = await loadPhoto(file, pictures.length + photos.length > 9 ? 1600 : 2600);
        const photo: Photo = { ...loaded, id: nextId.current++, name: file.name, bytes: file.size, framing: START_FRAMING };
        setPhotos((list) => [...list, photo]);
      } catch {
        failed.push(file.name);
      }
    }
    if (failed.length) setProblem(`Could not open ${failed.join(', ')}. Try JPG, PNG or WebP photos.`);
    setBusy(null);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || photos.length === 0) return;
    const frame = requestAnimationFrame(() => {
      const ratio = pixelRatio();
      canvas.width = stage.w * ratio;
      canvas.height = stage.h * ratio;
      const ctx = canvas.getContext('2d');
      if (ctx) paint(ctx, board, photos, look, canvas.width / board.width, 'preview');
    });
    return () => cancelAnimationFrame(frame);
  }, [photos, board, look, stage.w, stage.h]);

  const reframe = (index: number, change: (framing: Framing, photo: Photo, cell: Cell) => Framing) =>
    setPhotos((list) => list.map((photo, i) => (i === index && board.cells[i] ? { ...photo, framing: change(photo.framing, photo, board.cells[i]) } : photo)));
  const swap = (a: number, b: number) => {
    setPhotos((list) => {
      if (!list[a] || !list[b]) return list;
      const next = [...list];
      [next[a], next[b]] = [{ ...list[b], framing: START_FRAMING }, { ...list[a], framing: START_FRAMING }];
      return next;
    });
    setSelected(b);
  };
  const moveBy = (index: number, dx: number, dy: number) =>
    reframe(index, (f, p, c) => dragFraming(p.full.width, p.full.height, c.w * scale, c.h * scale, f, dx, dy));
  const zoomTo = (index: number, next: (zoom: number) => number) =>
    reframe(index, (f, p, c) => zoomFraming(p.full.width, p.full.height, c.w, c.h, f, next(f.zoom)));

  const cellAt = (event: ReactPointerEvent) => {
    const box = boardRef.current?.getBoundingClientRect();
    if (!box) return -1;
    const x = (event.clientX - box.left) / scale;
    const y = (event.clientY - box.top) / scale;
    return board.cells.findIndex((c) => x >= c.x && x <= c.x + c.w && y >= c.y && y <= c.y + c.h);
  };

  const remove = (index: number) => {
    setPhotos((list) => list.filter((_, i) => i !== index));
    setSelected(null);
  };
  const shuffle = () => {
    setSelected(null);
    setPhotos((list) => {
      const next = list.map((photo) => ({ ...photo, framing: START_FRAMING }));
      for (let i = next.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [next[i], next[j]] = [next[j], next[i]];
      }
      return next;
    });
  };

  const save = async () => {
    if (busy) return;
    setBusy('save');
    setProblem('');
    try {
      const canvas = document.createElement('canvas');
      canvas.width = board.width;
      canvas.height = board.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('The collage could not be made. Try the normal size.');
      paint(ctx, board, photos, look, 1, 'full');
      const blob = await saveCanvas(canvas, format);
      canvas.width = canvas.height = 0;
      triggerDownload(blob, `collage-${photos.length}-photos.${format === 'jpeg' ? 'jpg' : format}`);
      onResultChange?.({
        title: `${tool.name} output`, inputSizeBytes: photos.reduce((sum, p) => sum + p.bytes, 0), outputSizeBytes: blob.size,
        outputDimensions: `${board.width}x${board.height}`, outputFormat: format, statusLabel: 'ready', outputCount: 1,
      });
    } catch (error) {
      setProblem(error instanceof Error ? error.message : 'The collage could not be saved. Please try again.');
    } finally {
      setBusy(null);
    }
  };

  if (photos.length === 0) {
    return <DropZone accept="image/*" multiple onFiles={add} errorMessage={problem || null} inputLabel="Choose photos" />;
  }

  const active = selected !== null ? photos[selected] : undefined;

  return (
    <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
      <div className="min-w-0 rounded-2xl border border-slate-200 bg-slate-100 p-3 dark:border-slate-800 dark:bg-slate-950 sm:p-4 lg:sticky lg:top-24">
        <div ref={stageRef} className="flex min-w-0 justify-center">
          <div ref={boardRef} className="relative select-none shadow-md" style={{ width: stage.w, height: stage.h }}>
            <canvas ref={canvasRef} className="block h-full w-full" />
            {board.cells.map((cell, i) =>
              photos[i] ? (
                <PhotoButton
                  key={photos[i].id}
                  label={`Photo ${i + 1} of ${photos.length}, ${photos[i].name}`}
                  style={{ left: cell.x * scale, top: cell.y * scale, width: cell.w * scale, height: cell.h * scale }}
                  selected={selected === i}
                  highlighted={target === i}
                  onSelect={() => setSelected((old) => (old === i ? null : i))}
                  onDrag={(dx, dy, event) => {
                    const over = cellAt(event);
                    setTarget(over >= 0 && over !== i ? over : null);
                    if (!stitched) moveBy(i, dx, dy);
                    if (selected !== i) setSelected(i);
                  }}
                  onDrop={() => {
                    if (target !== null) swap(i, target);
                    setTarget(null);
                  }}
                  onZoom={(factor) => !stitched && zoomTo(i, (z) => z * factor)}
                  onArrow={(dx, dy) => moveBy(i, dx, dy)}
                />
              ) : null,
            )}
          </div>
        </div>

        {active && selected !== null ? (
          <div className="mt-3 rounded-xl border border-slate-200 bg-white p-2 dark:border-slate-700 dark:bg-slate-900" role="group" aria-label="Selected photo">
            {stitched ? null : <Slider label="Zoom photo" min={1} max={MAX_ZOOM} step={0.01} value={active.framing.zoom} onChange={(z) => zoomTo(selected, () => z)} />}
            <div className="mt-1 grid grid-cols-5 gap-1.5">
              <Choice active={false} label="Move earlier" onClick={() => selected > 0 && swap(selected, selected - 1)}><ArrowLeft className="h-4 w-4" /></Choice>
              <Choice active={false} label="Move later" onClick={() => selected < photos.length - 1 && swap(selected, selected + 1)}><ArrowRight className="h-4 w-4" /></Choice>
              <Choice active={false} label="Turn right" onClick={() => setPhotos((list) => list.map((p, i) => (i === selected ? { ...p, full: turnRight(p.full), preview: turnRight(p.preview), framing: START_FRAMING } : p)))}><RotateCw className="h-4 w-4" /></Choice>
              <Choice active={false} label="Remove photo" onClick={() => remove(selected)}><Trash2 className="h-4 w-4" /></Choice>
              <Choice active={false} label="Done" onClick={() => setSelected(null)}><X className="h-4 w-4" /></Choice>
            </div>
          </div>
        ) : (
          <p className="mt-2 text-center text-sm text-slate-600 dark:text-slate-300">
            {photos.length === 1 ? 'Add more photos to build your collage.' : stitched ? 'Drag a photo onto another to swap them.' : 'Tap a photo to zoom or turn it. Drag it onto another to swap.'}
          </p>
        )}

        <div className="mt-3 grid grid-cols-2 gap-2">
          <Choice active={false} onClick={() => addRef.current?.click()}><Plus className="h-4 w-4" />{busy === 'open' ? 'Adding…' : 'Add photos'}</Choice>
          <Choice active={false} onClick={shuffle}><Shuffle className="h-4 w-4" />Shuffle</Choice>
        </div>
        <input ref={addRef} type="file" accept="image/*" multiple hidden aria-label="Add more photos" onChange={(e) => { void add([...(e.target.files ?? [])]); e.target.value = ''; }} />
      </div>

      <div className="grid min-w-0 gap-5 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        {!stitched && layouts.length > 1 ? (
          <Group title="Layout">
            <ChoiceRow>
              {layouts.map((l) => (
                <button
                  key={l.id}
                  type="button"
                  aria-label={l.label}
                  title={l.label}
                  aria-pressed={layout?.id === l.id}
                  onClick={() => setPicked(l.id)}
                  className={`relative h-14 w-14 shrink-0 rounded-lg border-2 transition-colors ${layout?.id === l.id ? 'border-indigo-600 bg-indigo-50 text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-300' : 'border-slate-200 bg-white text-slate-400 hover:border-slate-400 dark:border-slate-700 dark:bg-slate-900'}`}
                >
                  {placeCells(l.cells, 100, 100, 7).map((c, i) => (
                    <span key={i} aria-hidden className="absolute rounded-[2px] bg-current" style={{ left: `${c.x}%`, top: `${c.y}%`, width: `${c.w}%`, height: `${c.h}%` }} />
                  ))}
                </button>
              ))}
            </ChoiceRow>
          </Group>
        ) : null}

        <Group title="Shape">
          <div className="grid grid-cols-3 gap-2">
            {SHAPES.map((s) => (
              <Choice key={s.id} active={shape === s.id} onClick={() => setShape(s.id)} className="min-h-16 flex-col !gap-1.5 !px-1 text-center">
                <span aria-hidden className="rounded-[2px] border-2 border-current" style={{ width: (s.w / Math.max(s.w, s.h)) * 20, height: (s.h / Math.max(s.w, s.h)) * 20 }} />
                {s.label}
              </Choice>
            ))}
          </div>
          <p className="mb-2 mt-3 text-sm text-slate-600 dark:text-slate-300">Or join whole photos, nothing cut off:</p>
          <div className="grid grid-cols-2 gap-2">
            {STITCH.map((s) => (
              <Choice key={s.id} active={shape === s.id} onClick={() => setShape(s.id)} className="!px-1">{s.label}</Choice>
            ))}
          </div>
        </Group>

        <Group title="Style">
          <Slider label="Space" min={0} max={50} step={1} value={look.gap} onChange={(gap) => setLook((l) => ({ ...l, gap }))} />
          <Slider label="Round corners" min={0} max={60} step={1} value={look.corners} onChange={(corners) => setLook((l) => ({ ...l, corners }))} />
          <div className="mt-2"><ColorChoice value={look.color} onChange={(color) => setLook((l) => ({ ...l, color }))} /></div>
          <input
            type="text"
            maxLength={60}
            value={look.title}
            onChange={(e) => setLook((l) => ({ ...l, title: e.target.value }))}
            aria-label="Words under the photos"
            placeholder="Add words, e.g. Goa 2026"
            className="mt-3 h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-base text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
        </Group>

        <Group title="Save as">
          <div className="grid grid-cols-4 gap-2">
            {(['jpeg', 'png'] as const).map((f) => <Choice key={f} active={format === f} onClick={() => setFormat(f)} className="!px-1">{f === 'jpeg' ? 'JPG' : 'PNG'}</Choice>)}
            {SIZES.map((s) => <Choice key={s.id} active={size === s.id} onClick={() => setSize(s.id)} className="!px-1">{s.label}</Choice>)}
          </div>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">{board.width} × {board.height} pixels</p>
        </Group>

        {problem ? <p role="alert" className="text-sm font-medium text-rose-700 dark:text-rose-300">{problem}</p> : null}
        <ActionBtn size="lg" fullWidth className="tv-main-action" loading={busy === 'save'} disabled={busy !== null} onClick={save} icon={<Download className="h-4 w-4" />}>
          Download collage
        </ActionBtn>
      </div>
    </div>
  );
}

function PhotoButton({ label, style, selected, highlighted, onSelect, onDrag, onDrop, onZoom, onArrow }: {
  label: string;
  style: React.CSSProperties;
  selected: boolean;
  highlighted: boolean;
  onSelect: () => void;
  onDrag: (dx: number, dy: number, event: ReactPointerEvent<HTMLElement>) => void;
  onDrop: () => void;
  onZoom: (factor: number) => void;
  onArrow: (dx: number, dy: number) => void;
}) {
  const gestures = usePhotoGestures({ onMove: onDrag, onZoom, onEnd: (_, moved) => (moved ? onDrop() : onSelect()) });
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={selected}
      {...gestures}
      onKeyDown={(event) => {
        const steps: Record<string, [number, number]> = { ArrowLeft: [12, 0], ArrowRight: [-12, 0], ArrowUp: [0, 12], ArrowDown: [0, -12] };
        if (steps[event.key]) {
          event.preventDefault();
          onArrow(...steps[event.key]);
        } else if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onSelect();
        }
      }}
      style={style}
      // The page still scrolls when a finger starts on a photo that is not selected.
      className={`absolute cursor-grab active:cursor-grabbing ${selected ? 'touch-none ring-4 ring-inset ring-indigo-600' : 'touch-pan-y hover:ring-2 hover:ring-inset hover:ring-white/80'} ${highlighted ? 'bg-indigo-600/40 ring-4 ring-inset ring-white' : ''}`}
    />
  );
}
