'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import {
  ArrowUpRight, Copy, Crop, Download, EyeOff, Grid3x3, Highlighter, ImagePlus, ListOrdered, MousePointer2, Pencil,
  Redo2, Square, Trash2, Type, Undo2, ZoomIn, ZoomOut, type LucideIcon,
} from 'lucide-react';
import { DropZone } from '@/components/tools/shared/DropZone';
import { ActionBtn } from '@/components/tools/shared/ActionBtn';
import { useToast } from '@/lib/hooks/useToast';
import { fitPixels } from '@/lib/image/fit-pixels';
import { exportOutputFile } from '@/lib/tool-utils';
import { trackDownload, trackError, trackSuccess, trackUpload } from '@/lib/analytics/tool-events';
import type { ToolRendererProps } from '@/components/tools/registry-types';
import {
  boundsOf, clampRect, commit, emptyHistory, hasHandles, markAt, moveMark, putMark, rectOf, redo, render,
  undo, type Mark, type MarkKind, type MarkSize, type Point, type Rect,
} from './annotate/markup';

type ToolMode = 'select' | 'crop' | MarkKind;

const MODES: { id: ToolMode; label: string; key: string; icon: LucideIcon; hint: string }[] = [
  { id: 'select', label: 'Select', key: 'V', icon: MousePointer2, hint: 'Click a mark to move it, drag its ends to resize it, or press Delete to remove it.' },
  { id: 'arrow', label: 'Arrow', key: 'A', icon: ArrowUpRight, hint: 'Drag towards the thing you want to point at.' },
  { id: 'box', label: 'Box', key: 'B', icon: Square, hint: 'Drag around the part that matters.' },
  { id: 'text', label: 'Text', key: 'T', icon: Type, hint: 'Click where the text should start, then type.' },
  { id: 'highlight', label: 'Highlight', key: 'H', icon: Highlighter, hint: 'Drag over the words you want to stand out.' },
  { id: 'pen', label: 'Pen', key: 'P', icon: Pencil, hint: 'Draw freely on the picture.' },
  { id: 'blur', label: 'Blur', key: 'U', icon: Grid3x3, hint: 'Drag over faces or names. For passwords and card numbers use Hide instead.' },
  { id: 'hide', label: 'Hide', key: 'I', icon: EyeOff, hint: 'Drag to cover something with a solid block. Nothing under it is kept in the saved file.' },
  { id: 'step', label: 'Step', key: 'N', icon: ListOrdered, hint: 'Click to place 1, 2, 3… The numbers fix themselves if you delete one.' },
  { id: 'crop', label: 'Crop', key: 'C', icon: Crop, hint: 'Drag around the part you want to keep.' },
];

const COLORS = [
  { value: '#dc2626', label: 'Red' },
  { value: '#f59e0b', label: 'Yellow' },
  { value: '#16a34a', label: 'Green' },
  { value: '#2563eb', label: 'Blue' },
  { value: '#111827', label: 'Black' },
  { value: '#ffffff', label: 'White' },
];
const SIZES = ['Small', 'Medium', 'Large'] as const;
const ZOOMS = [1, 1.5, 2, 3, 4];
const FORMATS = {
  png: { label: 'PNG', mime: 'image/png' },
  jpg: { label: 'JPG', mime: 'image/jpeg' },
} as const;

type Picture = { canvas: HTMLCanvasElement; name: string };
type Drag = { mode: 'draw' | 'move' | 'handle' | 'crop' | 'text'; from: Point; original: Mark | null; handle: number };
type TextEdit = { at: Point; id: string | null; initial: string };

/** Runs once when the editor appears, so the tools and the whole picture are on screen together. */
const showEditor = (node: HTMLElement | null) => node?.scrollIntoView?.({ block: 'start' });

const newId = () => Math.random().toString(36).slice(2);

function drawSample(): Picture {
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 720;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#eef2f7';
    ctx.fillRect(0, 0, 1200, 720);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(120, 70, 960, 580);
    const rows: [string, string][] = [['Name', 'Sample Customer'], ['Email', 'customer@example.com'], ['Card number', '0000 0000 0000 0000'], ['Amount', '₹1,250.00']];
    ctx.fillStyle = '#111827';
    ctx.font = '700 40px system-ui, sans-serif';
    ctx.fillText('Payment details', 170, 150);
    rows.forEach(([label, value], i) => {
      ctx.font = '400 26px system-ui, sans-serif';
      ctx.fillStyle = '#64748b';
      ctx.fillText(label, 170, 235 + i * 80);
      ctx.fillStyle = '#111827';
      ctx.fillText(value, 480, 235 + i * 80);
    });
    ctx.fillStyle = '#4f46e5';
    ctx.fillRect(170, 550, 220, 60);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 26px system-ui, sans-serif';
    ctx.fillText('Pay now', 230, 589);
  }
  return { canvas, name: 'sample' };
}

function loadPicture(file: File): Promise<Picture & { reduced: boolean }> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      const width = image.naturalWidth || 1200;
      const height = image.naturalHeight || 800;
      const size = fitPixels(width, height);
      const canvas = document.createElement('canvas');
      canvas.width = size.width;
      canvas.height = size.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return reject(new Error('Canvas is not available'));
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(image, 0, 0, size.width, size.height);
      resolve({ canvas, name: file.name.replace(/\.[^.]+$/, '') || 'picture', reduced: size.width < width });
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('The picture could not be opened'));
    };
    image.src = url;
  });
}

const toolButton = (active: boolean) =>
  `flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-lg px-2 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 sm:min-w-16 ${
    active ? 'bg-indigo-600 text-white' : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
  }`;
const iconButton =
  'inline-flex h-11 w-11 items-center justify-center rounded-lg text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-40 dark:text-slate-200 dark:hover:bg-slate-800';

export default function AnnotateImage({ tool }: ToolRendererProps) {
  const { success, error: toastError, info } = useToast();
  const [picture, setPicture] = useState<Picture | null>(null);
  const [history, setHistory] = useState(emptyHistory);
  const [mode, setMode] = useState<ToolMode>('arrow');
  const [colors, setColors] = useState<Partial<Record<ToolMode, string>>>({ highlight: COLORS[1].value, hide: COLORS[4].value });
  const [markColor, setMarkColor] = useState(COLORS[0].value);
  const [size, setSize] = useState<MarkSize>(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Mark | null>(null);
  const [cropDraft, setCropDraft] = useState<Rect | null>(null);
  const [textEdit, setTextEdit] = useState<TextEdit | null>(null);
  const [zoom, setZoom] = useState(1);
  const [fitWidth, setFitWidth] = useState(0);
  const [format, setFormat] = useState<keyof typeof FORMATS>('png');
  const [saved, setSaved] = useState(true);
  const [busy, setBusy] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const textRef = useRef<HTMLTextAreaElement | null>(null);
  const dragRef = useRef<Drag | null>(null);
  const editRef = useRef<TextEdit | null>(null);

  const { doc } = history;
  const dims = useMemo(() => ({ w: picture?.canvas.width ?? 1, h: picture?.canvas.height ?? 1 }), [picture]);
  const view = useMemo<Rect>(() => doc.crop ?? { x: 0, y: 0, ...dims }, [doc.crop, dims]);
  const marks = useMemo(() => {
    const shown = draft ? putMark(doc.marks, draft) : doc.marks;
    return textEdit?.id ? shown.filter((mark) => mark.id !== textEdit.id) : shown;
  }, [doc.marks, draft, textEdit]);
  const selected = marks.find((mark) => mark.id === selectedId) ?? null;
  // Highlight and Hide remember their own colour; everything else shares one.
  const modeColor = colors[mode] ?? markColor;
  const color = selected?.color ?? modeColor;
  const activeSize = selected?.size ?? size;

  const measure = useCallback((text: string, font: string) => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return text.length * 10;
    ctx.save();
    ctx.font = font;
    const { width } = ctx.measureText(text);
    ctx.restore();
    return width;
  }, []);

  /** Picture pixels per screen pixel. */
  const pixelRatio = () => {
    const width = canvasRef.current?.getBoundingClientRect().width;
    return width ? view.w / width : 1;
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || !picture) return;
    if (canvas.width !== view.w) canvas.width = view.w;
    if (canvas.height !== view.h) canvas.height = view.h;
    render(ctx, picture.canvas, marks, view);

    const ratio = view.w / (canvas.getBoundingClientRect().width || view.w);
    if (selected) {
      const r = boundsOf(selected, dims, measure);
      ctx.save();
      ctx.strokeStyle = '#4f46e5';
      ctx.fillStyle = '#ffffff';
      ctx.lineWidth = 1.5 * ratio;
      ctx.strokeRect(r.x - 4 * ratio, r.y - 4 * ratio, r.w + 8 * ratio, r.h + 8 * ratio);
      if (hasHandles(selected)) {
        for (const p of selected.points) {
          ctx.beginPath();
          ctx.arc(p.x, p.y, 7 * ratio, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }
      ctx.restore();
    }
    if (cropDraft) {
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
      ctx.beginPath();
      ctx.rect(view.x, view.y, view.w, view.h);
      ctx.rect(cropDraft.x, cropDraft.y, cropDraft.w, cropDraft.h);
      ctx.fill('evenodd');
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2 * ratio;
      ctx.strokeRect(cropDraft.x, cropDraft.y, cropDraft.w, cropDraft.h);
      ctx.restore();
    }
  }, [picture, marks, view, dims, selected, cropDraft, measure, zoom]);

  // Work is only in this tab, so ask before it is lost.
  useEffect(() => {
    if (saved) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [saved]);

  const save = (next: { marks?: Mark[]; crop?: Rect | null }) => {
    setHistory((current) => commit(current, { ...current.doc, ...next }));
    setSaved(false);
  };

  const open = (next: Picture) => {
    setPicture(next);
    setHistory(emptyHistory());
    setSelectedId(null);
    setZoom(1);
    setMode('arrow');
    setSaved(true);
  };

  const handleFiles = async (files: File[]) => {
    const [file] = files;
    if (!file) return;
    trackUpload(tool.id, file.name, file.size);
    try {
      const next = await loadPicture(file);
      open(next);
      setFormat(file.type === 'image/jpeg' ? 'jpg' : 'png');
      if (next.reduced) info(`This picture is very large, so it was opened at ${next.canvas.width} × ${next.canvas.height} pixels.`);
    } catch {
      trackError(tool.id, 'open_failed');
      toastError('This picture could not be opened. Try a JPG, PNG or WebP file.');
    }
  };

  const chooseMode = (next: ToolMode) => {
    finishText();
    setMode(next);
    if (next !== 'select') setSelectedId(null);
  };

  const step = (move: typeof undo) => {
    finishText();
    setSelectedId(null);
    setHistory(move);
    setSaved(false);
  };

  const removeSelected = () => {
    if (!selected) return;
    save({ marks: doc.marks.filter((mark) => mark.id !== selected.id) });
    setSelectedId(null);
  };

  const changeColor = (value: string) => {
    if (selected) save({ marks: putMark(doc.marks, { ...selected, color: value }) });
    else if (colors[mode]) setColors({ ...colors, [mode]: value });
    else setMarkColor(value);
  };

  const changeSize = (value: MarkSize) => {
    if (selected) save({ marks: putMark(doc.marks, { ...selected, size: value }) });
    setSize(value);
  };

  const startText = (edit: TextEdit) => {
    editRef.current = edit;
    setTextEdit(edit);
  };

  /** Runs once per edit, even though a click away and the blur event both ask for it. */
  function finishText(keep = true) {
    const edit = editRef.current;
    if (!edit) return;
    editRef.current = null;
    const text = (textRef.current?.value ?? '').trimEnd();
    setTextEdit(null);
    if (!keep || text === edit.initial) return;
    const before = doc.marks.find((mark) => mark.id === edit.id);
    if (!text.trim()) {
      if (before) save({ marks: doc.marks.filter((mark) => mark.id !== before.id) });
      return;
    }
    save({ marks: putMark(doc.marks, before ? { ...before, text } : { id: newId(), kind: 'text', color: markColor, size, points: [edit.at], text }) });
  }

  const pointFrom = (event: PointerEvent<HTMLCanvasElement>): Point => {
    const rect = event.currentTarget.getBoundingClientRect();
    return {
      x: view.x + ((event.clientX - rect.left) * view.w) / rect.width,
      y: view.y + ((event.clientY - rect.top) * view.h) / rect.height,
    };
  };

  const handlePointerDown = (event: PointerEvent<HTMLCanvasElement>) => {
    if (event.button !== 0 || !event.isPrimary) return;
    if (editRef.current) return finishText();
    const from = pointFrom(event);
    event.currentTarget.setPointerCapture(event.pointerId);

    if (mode === 'select') {
      const slack = 10 * pixelRatio();
      const handle = selected && hasHandles(selected)
        ? selected.points.findIndex((p) => Math.hypot(p.x - from.x, p.y - from.y) <= slack * 1.4)
        : -1;
      if (selected && handle >= 0) {
        dragRef.current = { mode: 'handle', from, original: selected, handle };
        return;
      }
      const hit = markAt(doc.marks, from, dims, slack, measure) ?? null;
      setSelectedId(hit?.id ?? null);
      if (hit) dragRef.current = { mode: 'move', from, original: hit, handle: -1 };
      return;
    }
    if (mode === 'crop' || mode === 'text') {
      dragRef.current = { mode, from, original: null, handle: -1 };
      return;
    }
    const mark: Mark = { id: newId(), kind: mode, color: modeColor, size, points: mode === 'step' || mode === 'pen' ? [from] : [from, from] };
    dragRef.current = { mode: mode === 'step' ? 'move' : 'draw', from, original: mark, handle: 1 };
    setDraft(mark);
  };

  const handlePointerMove = (event: PointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current;
    if (!drag || !event.isPrimary) return;
    const to = pointFrom(event);
    if (drag.mode === 'crop') setCropDraft(clampRect(rectOf([drag.from, to]), view));
    const { original } = drag;
    if (!original) return;
    if (drag.mode === 'move') setDraft(moveMark(original, to.x - drag.from.x, to.y - drag.from.y));
    else if (original.kind === 'pen') {
      setDraft((current) => (current ? { ...current, points: [...current.points, to] } : current));
    } else setDraft({ ...original, points: original.points.map((p, i) => (i === drag.handle ? to : p)) });
  };

  const handlePointerUp = (event: PointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current;
    if (!drag || !event.isPrimary) return;
    dragRef.current = null;
    if (drag.mode === 'text') return startText({ at: drag.from, id: null, initial: '' });
    const small = 5 * pixelRatio();
    if (drag.mode === 'crop') {
      setCropDraft(null);
      if (cropDraft && cropDraft.w > small * 2 && cropDraft.h > small * 2) {
        save({ crop: cropDraft });
        setZoom(1);
      }
      return;
    }
    setDraft(null);
    if (!draft) return;
    const isClick = Math.hypot(pointFrom(event).x - drag.from.x, pointFrom(event).y - drag.from.y) < small;
    // A plain click must not leave an invisible zero-size mark or an undo step that does nothing.
    if (isClick && draft.kind !== 'step' && !(draft.kind === 'pen' && draft.points.length > 2)) return;
    if (isClick && doc.marks.some((mark) => mark.id === draft.id)) return;
    save({ marks: putMark(doc.marks, draft) });
  };

  const cancelDrag = () => {
    dragRef.current = null;
    setDraft(null);
    setCropDraft(null);
  };

  const editSelectedText = () => {
    if (selected?.kind === 'text') startText({ at: selected.points[0], id: selected.id, initial: selected.text ?? '' });
  };

  /** Keyboard route: put the current mark in the middle, ready to move with the arrow keys. */
  const addInMiddle = () => {
    const middle = { x: view.x + view.w / 2, y: view.y + view.h / 2 };
    if (mode === 'select') return editSelectedText();
    if (mode === 'text') return startText({ at: middle, id: null, initial: '' });
    if (mode === 'crop' || mode === 'pen') return;
    const corner = { x: middle.x + view.w / 6, y: middle.y + view.h / 8 };
    const mark: Mark = { id: newId(), kind: mode, color, size, points: mode === 'step' ? [middle] : [middle, corner] };
    save({ marks: putMark(doc.marks, mark) });
    setSelectedId(mark.id);
    setMode('select');
  };

  const handleCanvasKey = (event: KeyboardEvent<HTMLCanvasElement>) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const arrows: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    const direction = arrows[event.key];
    const shortcut = MODES.find((entry) => entry.key === event.key.toUpperCase());
    if (direction && selected) {
      const by = 5 * pixelRatio();
      const [dx, dy] = [direction[0] * by, direction[1] * by];
      const resized = { ...selected, points: selected.points.map((p, i) => (i === 1 ? { x: p.x + dx, y: p.y + dy } : p)) };
      save({ marks: putMark(doc.marks, event.shiftKey && hasHandles(selected) ? resized : moveMark(selected, dx, dy)) });
    } else if (event.key === 'Enter') addInMiddle();
    else if (event.key === 'Escape') {
      cancelDrag();
      setSelectedId(null);
    } else if (shortcut) chooseMode(shortcut.id);
    else return;
    event.preventDefault();
  };

  useEffect(() => {
    if (!picture) return;
    const onKey = (event: globalThis.KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest?.('input, textarea, select, [contenteditable="true"]')) return;
      const key = event.key.toLowerCase();
      if ((event.ctrlKey || event.metaKey) && (key === 'z' || key === 'y')) {
        event.preventDefault();
        step(key === 'y' || event.shiftKey ? redo : undo);
      } else if ((key === 'delete' || key === 'backspace') && selected) {
        event.preventDefault();
        removeSelected();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const makeBlob = (kind: keyof typeof FORMATS) =>
    new Promise<Blob>((resolve, reject) => {
      const canvas = document.createElement('canvas');
      canvas.width = view.w;
      canvas.height = view.h;
      const ctx = canvas.getContext('2d');
      if (!picture || !ctx) return reject(new Error('Nothing to save'));
      render(ctx, picture.canvas, marks, view, kind === 'jpg' ? '#ffffff' : undefined);
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Could not save the picture'))), FORMATS[kind].mime, 0.92);
    });

  const download = async () => {
    if (!picture) return;
    setBusy(true);
    try {
      const blob = await makeBlob(format);
      const filename = `${picture.name}-annotated.${format}`;
      exportOutputFile({ blob, filename, mimeType: FORMATS[format].mime });
      trackDownload(tool.id, filename, blob.size);
      trackSuccess(tool.id);
      setSaved(true);
    } catch {
      trackError(tool.id, 'export_failed');
      toastError('The picture could not be saved. Try a smaller picture.');
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    try {
      // Safari needs the promise itself, created during the click.
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': makeBlob('png') })]);
      setSaved(true);
      success('Copied. Paste it into a chat, email or document.');
    } catch {
      toastError('Your browser did not allow copying a picture. Use Download instead.');
    }
  };

  const changeZoom = (direction: 1 | -1) => {
    const next = ZOOMS[ZOOMS.indexOf(zoom) + direction];
    if (!next) return;
    if (zoom === 1) setFitWidth(canvasRef.current?.getBoundingClientRect().width ?? 0);
    setZoom(next);
  };

  const startOver = () => {
    if (!saved && !window.confirm('Open a new picture? The marks on this one will be lost.')) return;
    setPicture(null);
    setHistory(emptyHistory());
    setSaved(true);
  };

  if (!picture) {
    return (
      <div className="space-y-4">
        <DropZone
          accept="image/*"
          onFiles={(files) => void handleFiles(files)}
          label="Paste, drop or choose a picture"
          sublabel="Screenshots, photos, JPG, PNG or WebP. It stays on your device."
          icon={<ImagePlus className="h-5 w-5" />}
        />
        <div className="flex justify-center">
          <ActionBtn variant="ghost" onClick={() => open(drawSample())}>Try it with a sample picture</ActionBtn>
        </div>
      </div>
    );
  }

  const hint = MODES.find((entry) => entry.id === mode)?.hint;
  const editedMark = textEdit?.id ? doc.marks.find((mark) => mark.id === textEdit.id) : null;
  const textStyle = editedMark ?? { color: markColor, size };

  return (
    <div ref={showEditor} className="scroll-mt-20 space-y-3">
      <div className="rounded-xl border border-slate-200 bg-white p-2 dark:border-slate-700 dark:bg-slate-900">
        <div role="toolbar" aria-label="Drawing tools" className="grid grid-cols-5 gap-1 sm:flex sm:flex-wrap">
          {MODES.map(({ id, label, key, icon: Icon }) => (
            <button key={id} type="button" aria-pressed={mode === id} title={`${label} (${key})`} onClick={() => chooseMode(id)} className={toolButton(mode === id)}>
              <Icon className="h-5 w-5" aria-hidden />
              {label}
            </button>
          ))}
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-slate-200 pt-2 dark:border-slate-700">
          <div role="group" aria-label="Colour" className="flex">
            {COLORS.map(({ value, label }) => (
              <button key={value} type="button" aria-label={label} title={label} aria-pressed={color === value} onClick={() => changeColor(value)} className="flex h-11 w-9 items-center justify-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500">
                <span className={`h-6 w-6 rounded-full border border-slate-400 ${color === value ? 'ring-2 ring-indigo-600 ring-offset-2 dark:ring-indigo-400 dark:ring-offset-slate-900' : ''}`} style={{ backgroundColor: value }} />
              </button>
            ))}
          </div>
          <div role="group" aria-label="Size" className="flex rounded-lg border border-slate-200 p-0.5 dark:border-slate-700">
            {SIZES.map((label, i) => (
              <button key={label} type="button" aria-label={label} aria-pressed={activeSize === i} onClick={() => changeSize(i as MarkSize)} className={`h-10 min-w-10 rounded-md px-2 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${activeSize === i ? 'bg-indigo-600 text-white' : 'text-slate-700 dark:text-slate-200'}`}>
                {label[0]}
              </button>
            ))}
          </div>
          <div className="flex sm:ml-auto">
            <button type="button" className={iconButton} aria-label="Undo" title="Undo (Ctrl+Z)" disabled={!history.past.length} onClick={() => step(undo)}><Undo2 className="h-5 w-5" /></button>
            <button type="button" className={iconButton} aria-label="Redo" title="Redo (Ctrl+Y)" disabled={!history.future.length} onClick={() => step(redo)}><Redo2 className="h-5 w-5" /></button>
            <button type="button" className={iconButton} aria-label="Delete selected mark" title="Delete selected mark (Delete)" disabled={!selected} onClick={removeSelected}><Trash2 className="h-5 w-5" /></button>
            <button type="button" className={iconButton} aria-label="Zoom out" title="Zoom out" disabled={zoom === 1} onClick={() => changeZoom(-1)}><ZoomOut className="h-5 w-5" /></button>
            <button type="button" className={iconButton} aria-label="Zoom in" title="Zoom in" disabled={zoom === ZOOMS.at(-1)} onClick={() => changeZoom(1)}><ZoomIn className="h-5 w-5" /></button>
          </div>
        </div>
      </div>

      <p className="text-sm text-slate-600 dark:text-slate-300" aria-live="polite">{hint}</p>

      <div className="overflow-auto rounded-xl border border-slate-200 bg-slate-100 p-2 dark:border-slate-700 dark:bg-slate-950" style={{ maxHeight: '75vh' }}>
        <div className="relative mx-auto w-fit max-w-none">
          <canvas
            ref={canvasRef}
            tabIndex={0}
            role="img"
            aria-label={`Picture with ${doc.marks.length} ${doc.marks.length === 1 ? 'mark' : 'marks'}. Press Enter to add the chosen mark, arrow keys to move it, Shift and arrow keys to resize it.`}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={cancelDrag}
            onDoubleClick={editSelectedText}
            onKeyDown={handleCanvasKey}
            className={`block bg-white focus-visible:outline-2 focus-visible:outline-indigo-500 ${mode === 'select' ? 'cursor-default' : mode === 'text' ? 'cursor-text' : 'cursor-crosshair'}`}
            style={{
              touchAction: 'pinch-zoom',
              ...(zoom === 1 ? { maxWidth: '100%', maxHeight: 'max(280px, calc(100dvh - 22rem))' } : { width: fitWidth * zoom, maxWidth: 'none' }),
            }}
          />
          {textEdit ? (
            <textarea
              ref={textRef}
              autoFocus
              rows={1}
              aria-label="Text to add"
              placeholder="Type here"
              defaultValue={textEdit.initial}
              onBlur={() => finishText()}
              onKeyDown={(event) => {
                if (event.key === 'Escape') finishText(false);
                else if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                  finishText();
                }
              }}
              className="absolute resize rounded border-2 border-indigo-600 bg-white/95 px-1 font-bold leading-tight outline-none placeholder:font-normal placeholder:text-slate-500"
              style={{
                left: `${Math.min(70, ((textEdit.at.x - view.x) / view.w) * 100)}%`,
                top: `${((textEdit.at.y - view.y) / view.h) * 100}%`,
                width: '30%',
                minWidth: '8rem',
                fontSize: 16,
                color: textStyle.color === '#ffffff' ? '#111827' : textStyle.color,
              }}
            />
          ) : null}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <ActionBtn onClick={() => void download()} loading={busy} icon={<Download className="h-4 w-4" />}>Download</ActionBtn>
        <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
          <span className="sr-only">File type</span>
          <select value={format} onChange={(event) => setFormat(event.target.value as keyof typeof FORMATS)} className="h-11 rounded-xl border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900">
            {Object.entries(FORMATS).map(([id, { label }]) => <option key={id} value={id}>{label}</option>)}
          </select>
        </label>
        <ActionBtn variant="secondary" onClick={() => void copy()} icon={<Copy className="h-4 w-4" />}>Copy picture</ActionBtn>
        {doc.crop ? <ActionBtn variant="ghost" onClick={() => save({ crop: null })}>Undo crop</ActionBtn> : null}
        <ActionBtn variant="ghost" onClick={startOver} icon={<ImagePlus className="h-4 w-4" />}>New picture</ActionBtn>
        <span className="text-sm text-slate-600 dark:text-slate-300 sm:ml-auto">{view.w} × {view.h} px</span>
      </div>
    </div>
  );
}
