/** Drawing model for the Annotate Image tool. Coordinates are pixels of the original picture. */
export type Point = { x: number; y: number };
export type Rect = { x: number; y: number; w: number; h: number };
export type MarkKind = 'arrow' | 'box' | 'text' | 'highlight' | 'pen' | 'blur' | 'hide' | 'step';
export type MarkSize = 0 | 1 | 2;

export type Mark = {
  id: string;
  kind: MarkKind;
  color: string;
  size: MarkSize;
  /** Two corners for boxes and arrows, one anchor for text and steps, many for the pen. */
  points: Point[];
  text?: string;
};

export type MarkupDoc = { marks: Mark[]; crop: Rect | null };
export type MarkupHistory = { past: MarkupDoc[]; doc: MarkupDoc; future: MarkupDoc[] };
export type Measure = (text: string, font: string) => number;

const HISTORY_LIMIT = 100;

export const emptyHistory = (): MarkupHistory => ({ past: [], doc: { marks: [], crop: null }, future: [] });

export function commit(history: MarkupHistory, doc: MarkupDoc): MarkupHistory {
  return { past: [...history.past, history.doc].slice(-HISTORY_LIMIT), doc, future: [] };
}

export function undo(history: MarkupHistory): MarkupHistory {
  const doc = history.past.at(-1);
  if (!doc) return history;
  return { past: history.past.slice(0, -1), doc, future: [history.doc, ...history.future] };
}

export function redo(history: MarkupHistory): MarkupHistory {
  const [doc, ...future] = history.future;
  if (!doc) return history;
  return { past: [...history.past, history.doc], doc, future };
}

/** Replace the mark with the same id, or add it on top. */
export function putMark(marks: Mark[], mark: Mark): Mark[] {
  return marks.some((entry) => entry.id === mark.id)
    ? marks.map((entry) => (entry.id === mark.id ? mark : entry))
    : [...marks, mark];
}

export function rectOf([a, b = a]: Point[]): Rect {
  return { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(a.x - b.x), h: Math.abs(a.y - b.y) };
}

export function clampRect(rect: Rect, bounds: Rect): Rect {
  const x = Math.max(bounds.x, Math.floor(rect.x));
  const y = Math.max(bounds.y, Math.floor(rect.y));
  const right = Math.min(bounds.x + bounds.w, Math.ceil(rect.x + rect.w));
  const bottom = Math.min(bounds.y + bounds.h, Math.ceil(rect.y + rect.h));
  return { x, y, w: Math.max(0, right - x), h: Math.max(0, bottom - y) };
}

/** Lines and letters grow with the picture, so they look the same on a phone shot and a 4K screen. */
export function sizesFor(picture: { w: number; h: number }, size: MarkSize) {
  const unit = Math.max(1, Math.max(picture.w, picture.h) / 400);
  return { stroke: unit * [1, 1.8, 3][size], font: unit * [7, 10, 16][size] };
}

/** Large blocks: at most about three rows for one line of text, so letters cannot be read. */
export function blurBlock(rect: Rect, picture: { w: number; h: number }) {
  return Math.max(8, Math.round(Math.max(picture.w, picture.h) / 90), Math.round(Math.min(rect.w, rect.h) / 3));
}

const fontOf = (size: number) => `700 ${size}px system-ui, -apple-system, "Segoe UI", "Noto Sans Devanagari", sans-serif`;
const isLight = (color: string) => color === '#ffffff' || color === '#f59e0b';

export function boundsOf(mark: Mark, picture: { w: number; h: number }, measure: Measure): Rect {
  const { stroke, font } = sizesFor(picture, mark.size);
  const [anchor] = mark.points;
  if (mark.kind === 'text') {
    const lines = (mark.text ?? '').split('\n');
    return { x: anchor.x, y: anchor.y, w: Math.max(...lines.map((line) => measure(line, fontOf(font)))), h: lines.length * font * 1.25 };
  }
  if (mark.kind === 'step') return { x: anchor.x - font, y: anchor.y - font, w: font * 2, h: font * 2 };
  const xs = mark.points.map((p) => p.x);
  const ys = mark.points.map((p) => p.y);
  const pad = ['arrow', 'pen', 'box'].includes(mark.kind) ? stroke : 0;
  const x = Math.min(...xs) - pad;
  const y = Math.min(...ys) - pad;
  return { x, y, w: Math.max(...xs) + pad - x, h: Math.max(...ys) + pad - y };
}

function distanceToSegment(p: Point, a: Point, b: Point) {
  const length = (b.x - a.x) ** 2 + (b.y - a.y) ** 2;
  const t = length ? Math.max(0, Math.min(1, ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / length)) : 0;
  return Math.hypot(p.x - a.x - t * (b.x - a.x), p.y - a.y - t * (b.y - a.y));
}

/** The mark on top at this point. `slack` widens thin lines so a finger can hit them. */
export function markAt(marks: Mark[], point: Point, picture: { w: number; h: number }, slack: number, measure: Measure) {
  return marks.findLast((mark) => {
    if (mark.kind === 'arrow' || mark.kind === 'pen') {
      const reach = slack + sizesFor(picture, mark.size).stroke;
      return mark.points.some((p, i) => distanceToSegment(point, mark.points[Math.max(0, i - 1)], p) <= reach);
    }
    const r = boundsOf(mark, picture, measure);
    return point.x >= r.x - slack && point.x <= r.x + r.w + slack && point.y >= r.y - slack && point.y <= r.y + r.h + slack;
  });
}

export const moveMark = (mark: Mark, dx: number, dy: number): Mark => ({
  ...mark,
  points: mark.points.map((p) => ({ x: p.x + dx, y: p.y + dy })),
});

/** Only two-point marks can be resized by dragging an end. */
export const hasHandles = (mark: Mark) => ['arrow', 'box', 'highlight', 'blur', 'hide'].includes(mark.kind);

function drawBlur(ctx: CanvasRenderingContext2D, rect: Rect, picture: { w: number; h: number }, view: Rect) {
  const area = clampRect(rect, view);
  if (area.w < 1 || area.h < 1) return;
  const block = blurBlock(area, picture);
  const small = document.createElement('canvas');
  small.width = Math.max(1, Math.round(area.w / block));
  small.height = Math.max(1, Math.round(area.h / block));
  const smallCtx = small.getContext('2d');
  if (!smallCtx) return;
  smallCtx.imageSmoothingQuality = 'high';
  // Sample what is already painted, so a blur also covers marks underneath it.
  smallCtx.drawImage(ctx.canvas, area.x - view.x, area.y - view.y, area.w, area.h, 0, 0, small.width, small.height);
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(small, area.x, area.y, area.w, area.h);
  ctx.restore();
}

function drawArrow(ctx: CanvasRenderingContext2D, from: Point, to: Point, stroke: number) {
  const angle = Math.atan2(to.y - from.y, to.x - from.x);
  const length = Math.hypot(to.x - from.x, to.y - from.y);
  const head = Math.min(length, stroke * 5);
  const neck = { x: to.x - head * 0.8 * Math.cos(angle), y: to.y - head * 0.8 * Math.sin(angle) };
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.lineTo(neck.x, neck.y);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(to.x, to.y);
  for (const side of [-1, 1]) ctx.lineTo(to.x - head * Math.cos(angle + side * 0.5), to.y - head * Math.sin(angle + side * 0.5));
  ctx.closePath();
  ctx.fill();
}

/** Paints the picture and every mark. The same call makes the preview and the saved file. */
export function render(ctx: CanvasRenderingContext2D, picture: HTMLCanvasElement, marks: Mark[], view: Rect, background?: string) {
  const dims = { w: picture.width, h: picture.height };
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, view.w, view.h);
  if (background) {
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, view.w, view.h);
  }
  ctx.translate(-view.x, -view.y);
  ctx.drawImage(picture, 0, 0);

  let step = 0;
  for (const mark of marks) {
    const { stroke, font } = sizesFor(dims, mark.size);
    const [a, b = a] = mark.points;
    const r = rectOf(mark.points);
    ctx.save();
    ctx.strokeStyle = mark.color;
    ctx.fillStyle = mark.color;
    ctx.lineWidth = stroke;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    switch (mark.kind) {
      case 'arrow':
        drawArrow(ctx, a, b, stroke);
        break;
      case 'box':
        ctx.strokeRect(r.x, r.y, r.w, r.h);
        break;
      case 'highlight':
        ctx.globalAlpha = 0.38;
        ctx.fillRect(r.x, r.y, r.w, r.h);
        break;
      case 'hide':
        ctx.fillRect(r.x, r.y, r.w, r.h);
        break;
      case 'blur':
        drawBlur(ctx, r, dims, view);
        break;
      case 'pen':
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        for (const p of mark.points) ctx.lineTo(p.x, p.y);
        ctx.stroke();
        break;
      case 'text':
        ctx.font = fontOf(font);
        ctx.textBaseline = 'top';
        ctx.lineWidth = font * 0.2;
        ctx.strokeStyle = isLight(mark.color) ? '#111827' : '#ffffff';
        (mark.text ?? '').split('\n').forEach((line, i) => {
          ctx.strokeText(line, a.x, a.y + i * font * 1.25);
          ctx.fillText(line, a.x, a.y + i * font * 1.25);
        });
        break;
      case 'step':
        step += 1;
        ctx.beginPath();
        ctx.arc(a.x, a.y, font * 0.92, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = font * 0.12;
        ctx.strokeStyle = isLight(mark.color) ? '#111827' : '#ffffff';
        ctx.stroke();
        ctx.font = fontOf(step > 9 ? font * 0.95 : font * 1.15);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = isLight(mark.color) ? '#111827' : '#ffffff';
        ctx.fillText(String(step), a.x, a.y + font * 0.06);
        break;
    }
    ctx.restore();
  }
}
