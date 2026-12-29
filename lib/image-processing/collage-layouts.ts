/** Collage layouts. Every layout has exactly one place for every photo, so there are no empty holes. */
export type Cell = { x: number; y: number; w: number; h: number };
export type CollageLayout = { id: string; label: string; cells: Cell[] };

export const MAX_COLLAGE_PHOTOS = 30;

/** counts[i] photos in row i, rows sized by weight. */
function rows(counts: number[], weights: number[] = counts.map(() => 1)): Cell[] {
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  let y = 0;
  return counts.flatMap((count, row) => {
    const h = weights[row] / total;
    const top = y;
    y += h;
    return Array.from({ length: count }, (_, i) => ({ x: i / count, y: top, w: 1 / count, h }));
  });
}
const sideways = (cells: Cell[]): Cell[] => cells.map(({ x, y, w, h }) => ({ x: y, y: x, w: h, h: w }));

/** One large photo with the rest beside it. */
function hero(count: number): Cell[] {
  const rest = count - 1;
  const big = rest > 4 ? 0.5 : 0.64;
  const perRow = rest > 4 ? 2 : 1;
  const lines = Math.ceil(rest / perRow);
  const cells: Cell[] = [{ x: 0, y: 0, w: big, h: 1 }];
  for (let i = 0; i < rest; i++) {
    const line = Math.floor(i / perRow);
    const inLine = Math.min(perRow, rest - line * perRow);
    const w = (1 - big) / inLine;
    cells.push({ x: big + (i % perRow) * w, y: line / lines, w, h: 1 / lines });
  }
  return cells;
}

/** Share photos over rows as evenly as possible; shorter rows come first so they look like headers. */
function spread(count: number, rowCount: number): number[] {
  const base = Math.floor(count / rowCount);
  const extra = count % rowCount;
  return Array.from({ length: rowCount }, (_, i) => base + (i >= rowCount - extra ? 1 : 0));
}

export function layoutsFor(count: number): CollageLayout[] {
  if (count < 1) return [];
  if (count === 1) return [{ id: 'one', label: 'One photo', cells: rows([1]) }];
  const list: CollageLayout[] = [];
  const add = (id: string, label: string, cells: Cell[]) => {
    const key = JSON.stringify(cells.map((c) => [c.x, c.y, c.w, c.h].map((n) => Math.round(n * 1000))));
    if (!list.some((item) => JSON.stringify(item.cells.map((c) => [c.x, c.y, c.w, c.h].map((n) => Math.round(n * 1000)))) === key)) list.push({ id, label, cells });
  };
  const middle = Math.max(1, Math.round(Math.sqrt(count)));
  for (const rowCount of [middle, middle - 1, middle + 1]) {
    if (rowCount < 1 || rowCount > count) continue;
    const counts = spread(count, rowCount);
    add(`rows-${rowCount}`, `${rowCount} ${rowCount === 1 ? 'row' : 'rows'}`, rows(counts));
    add(`columns-${rowCount}`, `${rowCount} ${rowCount === 1 ? 'column' : 'columns'}`, sideways(rows(counts)));
    if (count % rowCount) add(`rows-${rowCount}-flip`, `${rowCount} rows, small photos last`, rows([...counts].reverse()));
  }
  if (count === 2) {
    add('wide-left', 'Larger photo on the left', sideways(rows([1, 1], [2, 1])));
    add('tall-top', 'Larger photo on top', rows([1, 1], [2, 1]));
  }
  if (count >= 3 && count <= 9) {
    const side = hero(count);
    add('hero-left', 'Large photo on the left', side);
    add('hero-right', 'Large photo on the right', side.map((c) => ({ ...c, x: 1 - c.x - c.w })));
    const top = sideways(side);
    add('hero-top', 'Large photo on top', top);
    add('hero-bottom', 'Large photo at the bottom', top.map((c) => ({ ...c, y: 1 - c.y - c.h })));
  }
  return list;
}

/** The layout that cuts the least off these photos. */
export function bestLayout(photoRatios: number[], canvasRatio: number): CollageLayout | undefined {
  let best: CollageLayout | undefined;
  let bestLoss = Infinity;
  for (const layout of layoutsFor(photoRatios.length)) {
    const loss = layout.cells.reduce((sum, cell, i) => sum + Math.abs(Math.log((cell.w * canvasRatio) / cell.h / photoRatios[i])), 0);
    if (loss < bestLoss - 1e-6) {
      best = layout;
      bestLoss = loss;
    }
  }
  return best;
}

/** Whole photos joined one after another, nothing cut. Returns pixel boxes and the canvas size. */
export function stitch(photoRatios: number[], direction: 'down' | 'across', shortSide: number, gap: number, maxLongSide = 12000) {
  const lengths = photoRatios.map((ratio) => (direction === 'down' ? 1 / ratio : ratio));
  const total = lengths.reduce((sum, length) => sum + length, 0);
  const gaps = gap * (photoRatios.length + 1);
  const inner = Math.min(shortSide - gap * 2, (maxLongSide - gaps) / total);
  let at = gap;
  const cells = lengths.map((length) => {
    const size = length * inner;
    const cell = direction === 'down' ? { x: gap, y: at, w: inner, h: size } : { x: at, y: gap, w: size, h: inner };
    at += size + gap;
    return cell;
  });
  const short = Math.round(inner + gap * 2);
  const long = Math.round(at);
  return direction === 'down' ? { width: short, height: long, cells } : { width: long, height: short, cells };
}

/** Turn layout fractions into pixel boxes with an equal gap everywhere, outside edge included. */
export function placeCells(cells: Cell[], width: number, height: number, gap: number): Cell[] {
  const w = width - gap;
  const h = height - gap;
  return cells.map((cell) => ({ x: gap + cell.x * w, y: gap + cell.y * h, w: Math.max(1, cell.w * w - gap), h: Math.max(1, cell.h * h - gap) }));
}
