/**
 * Makes PNG files much smaller by keeping only the colours a picture really needs (256 at most)
 * and storing one number per pixel. Transparency is kept. Screenshots, logos and drawings with few
 * colours come out identical; photos are dithered so that the change is hard to see.
 */
export type IndexedImage = { width: number; height: number; palette: Uint8Array; pixels: Uint8Array };

const BUCKETS = 1 << 19;
const bucketOf = (r: number, g: number, b: number, a: number) =>
  ((r >> 3) << 14) | ((g >> 3) << 9) | ((b >> 3) << 4) | (a >> 4);

/** Lets the page breathe during long work. */
async function pause() {
  await new Promise<void>((resolve) => setTimeout(resolve, 0));
}

function exactPalette(words: Uint32Array, bytes: Uint8ClampedArray, colours: number) {
  const seen = new Map<number, number>();
  const pixels = new Uint8Array(words.length);
  const palette: number[] = [];
  let last = -1, lastIndex = 0;
  for (let i = 0; i < words.length; i++) {
    const hidden = bytes[i * 4 + 3] === 0;
    const word = hidden ? 0 : words[i];
    if (word !== last) {
      let index = seen.get(word);
      if (index === undefined) {
        index = seen.size;
        if (index >= colours) return null;
        seen.set(word, index);
        if (hidden) palette.push(0, 0, 0, 0);
        else palette.push(bytes[i * 4], bytes[i * 4 + 1], bytes[i * 4 + 2], bytes[i * 4 + 3]);
      }
      last = word;
      lastIndex = index;
    }
    pixels[i] = lastIndex;
  }
  return { palette: new Uint8Array(palette), pixels };
}

type Entry = { c: [number, number, number, number]; n: number; common: number; commonCount: number };

function histogram(bytes: Uint8ClampedArray, words: Uint32Array): Entry[] {
  const count = new Uint32Array(BUCKETS);
  const sums = [0, 1, 2, 3].map(() => new Float64Array(BUCKETS));
  const common = new Uint32Array(BUCKETS);
  const votes = new Int32Array(BUCKETS);
  for (let i = 0, p = 0; i < words.length; i++, p += 4) {
    const a = bytes[p + 3];
    const key = a === 0 ? 0 : bucketOf(bytes[p], bytes[p + 1], bytes[p + 2], a);
    count[key]++;
    if (a) for (let k = 0; k < 4; k++) sums[k][key] += bytes[p + k];
    // Majority vote: remembers the exact colour when one dominates, so flat areas stay flat.
    const word = a === 0 ? 0 : words[i];
    if (votes[key] === 0) { common[key] = word; votes[key] = 1; }
    else votes[key] += common[key] === word ? 1 : -1;
  }
  const entries: Entry[] = [];
  for (let key = 0; key < BUCKETS; key++) {
    const n = count[key];
    if (n) entries.push({ c: [sums[0][key] / n, sums[1][key] / n, sums[2][key] / n, sums[3][key] / n], n, common: common[key], commonCount: votes[key] });
  }
  return entries;
}

/** Green matters most to the eye, blue least. */
const WEIGHT = [0.8, 1.2, 0.6, 1.4];

function choosePalette(entries: Entry[], colours: number): Float64Array {
  type Box = { items: Entry[]; spread: number; axis: number };
  const box = (items: Entry[]): Box => {
    let total = 0;
    const mean = [0, 0, 0, 0], square = [0, 0, 0, 0];
    for (const { c, n } of items) {
      total += n;
      for (let k = 0; k < 4; k++) { mean[k] += c[k] * n; square[k] += c[k] * c[k] * n; }
    }
    let axis = 0, spread = -1;
    for (let k = 0; k < 4; k++) {
      const v = (square[k] - (mean[k] * mean[k]) / total) * WEIGHT[k];
      if (v > spread) { spread = v; axis = k; }
    }
    return { items, axis, spread: items.length > 1 ? spread : -1 };
  };
  const boxes = [box(entries)];
  while (boxes.length < colours) {
    let widest = 0;
    for (let i = 1; i < boxes.length; i++) if (boxes[i].spread > boxes[widest].spread) widest = i;
    const { items, axis, spread } = boxes[widest];
    if (spread <= 0) break;
    let total = 0, sum = 0;
    for (const { c, n } of items) { total += n; sum += c[axis] * n; }
    const mean = sum / total;
    const low = items.filter((e) => e.c[axis] <= mean), high = items.filter((e) => e.c[axis] > mean);
    if (!low.length || !high.length) { boxes[widest].spread = -1; continue; }
    boxes[widest] = box(low);
    boxes.push(box(high));
  }

  const size = boxes.length;
  const palette = new Float64Array(size * 4);
  const owner = new Uint16Array(entries.length);
  const settle = () => {
    palette.fill(0);
    const total = new Float64Array(size);
    entries.forEach(({ c, n }, i) => {
      total[owner[i]] += n;
      for (let k = 0; k < 4; k++) palette[owner[i] * 4 + k] += c[k] * n;
    });
    for (let p = 0; p < size; p++) for (let k = 0; k < 4; k++) palette[p * 4 + k] /= total[p] || 1;
    return total;
  };
  const position = new Map(entries.map((entry, i) => [entry, i]));
  boxes.forEach((b, p) => b.items.forEach((entry) => { owner[position.get(entry)!] = p; }));
  let total = settle();
  // Two rounds of moving colours to their nearest group clean up what splitting got wrong.
  for (let round = 0; round < 2 && entries.length * size < 12_000_000; round++) {
    entries.forEach(({ c }, i) => { owner[i] = nearest(palette, c[0], c[1], c[2], c[3]); });
    total = settle();
  }
  const best = new Array<Entry | undefined>(size);
  entries.forEach((entry, i) => { if (entry.commonCount > (best[owner[i]]?.commonCount ?? 0)) best[owner[i]] = entry; });
  best.forEach((entry, p) => {
    if (entry && entry.commonCount * 2 > total[p]) {
      const word = entry.common;
      for (let k = 0; k < 4; k++) palette[p * 4 + k] = (word >>> (k * 8)) & 255;
    }
  });
  return palette.map(Math.round);
}

function nearest(palette: ArrayLike<number>, r: number, g: number, b: number, a: number): number {
  let index = 0, best = Infinity;
  for (let p = 0; p < palette.length; p += 4) {
    const dr = palette[p] - r, dg = palette[p + 1] - g, db = palette[p + 2] - b, da = palette[p + 3] - a;
    const d = dr * dr * 0.8 + dg * dg * 1.2 + db * db * 0.6 + da * da * 1.4;
    if (d < best) { best = d; index = p >> 2; }
  }
  return index;
}

const clamp = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : v);

export async function reduceColours(bytes: Uint8ClampedArray, width: number, height: number, colours = 256): Promise<IndexedImage> {
  const words = new Uint32Array(bytes.buffer, bytes.byteOffset, width * height);
  const exact = exactPalette(words, bytes, colours);
  if (exact) return { width, height, ...exact };

  const palette = choosePalette(histogram(bytes, words), colours);
  await pause();
  const pixels = new Uint8Array(width * height);
  const found = new Int16Array(1 << 22).fill(-1);
  // Floyd–Steinberg dithering, slightly softened: smooth skies without grain in flat areas.
  let row = new Float32Array((width + 2) * 4), below = new Float32Array((width + 2) * 4);
  let started = performance.now();
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x, p = i * 4, e = (x + 1) * 4;
      const alpha = bytes[p + 3];
      const r = alpha ? clamp(bytes[p] + row[e]) : 0;
      const g = alpha ? clamp(bytes[p + 1] + row[e + 1]) : 0;
      const b = alpha ? clamp(bytes[p + 2] + row[e + 2]) : 0;
      const a = alpha === 0 || alpha === 255 ? alpha : clamp(alpha + row[e + 3]);
      const key = ((r >> 2) << 16) | ((g >> 2) << 10) | ((b >> 2) << 4) | (a >> 4);
      let index = found[key];
      if (index < 0) index = found[key] = nearest(palette, r, g, b, a);
      pixels[i] = index;
      if (!alpha) continue;
      const values = [r, g, b, a];
      for (let k = 0; k < 4; k++) {
        const error = (values[k] - palette[index * 4 + k]) * 0.8;
        if (!error) continue;
        row[e + 4 + k] += error * 0.4375;
        below[e - 4 + k] += error * 0.1875;
        below[e + k] += error * 0.3125;
        below[e + 4 + k] += error * 0.0625;
      }
    }
    [row, below] = [below, row];
    below.fill(0);
    if (performance.now() - started > 40) { await pause(); started = performance.now(); }
  }
  return { width, height, palette: Uint8Array.from(palette), pixels };
}

const CRC = Uint32Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function chunk(name: string, data: Uint8Array): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(data.length + 12);
  const view = new DataView(out.buffer);
  view.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) out[4 + i] = name.charCodeAt(i);
  out.set(data, 8);
  let crc = 0xffffffff;
  for (let i = 4; i < data.length + 8; i++) crc = CRC[(crc ^ out[i]) & 255] ^ (crc >>> 8);
  view.setUint32(data.length + 8, (crc ^ 0xffffffff) >>> 0);
  return out;
}

export async function encodeIndexedPng({ width, height, palette, pixels }: IndexedImage): Promise<Blob> {
  const colours = palette.length / 4;
  const depth = colours <= 2 ? 1 : colours <= 4 ? 2 : colours <= 16 ? 4 : 8;
  const perByte = 8 / depth, stride = Math.ceil(width / perByte) + 1;
  const raw = new Uint8Array(stride * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      raw[y * stride + 1 + Math.floor(x / perByte)] |= pixels[y * width + x] << (8 - depth - (x % perByte) * depth);
    }
  }
  const zlib = new CompressionStream('deflate');
  const packed = new Response(zlib.readable).arrayBuffer();
  const writer = zlib.writable.getWriter();
  await Promise.all([writer.write(raw), writer.close()]);

  const header = new Uint8Array(13);
  const view = new DataView(header.buffer);
  view.setUint32(0, width);
  view.setUint32(4, height);
  header[8] = depth;
  header[9] = 3;
  const colour = new Uint8Array(colours * 3), alpha = new Uint8Array(colours);
  for (let i = 0; i < colours; i++) {
    colour.set(palette.subarray(i * 4, i * 4 + 3), i * 3);
    alpha[i] = palette[i * 4 + 3];
  }
  return new Blob([
    new Uint8Array([0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10]),
    chunk('IHDR', header),
    chunk('PLTE', colour),
    ...(alpha.some((a) => a < 255) ? [chunk('tRNS', alpha)] : []),
    chunk('IDAT', new Uint8Array(await packed)),
    chunk('IEND', new Uint8Array(0)),
  ], { type: 'image/png' });
}

/** Fewer colours step by step until the file fits; without a limit, one pass with `colours`. */
export async function smallerPng(image: { data: Uint8ClampedArray; width: number; height: number }, colours: number, maxBytes?: number): Promise<Blob | null> {
  if (typeof CompressionStream === 'undefined') return null;
  for (let n = colours; n >= 16; n /= 2) {
    const blob = await encodeIndexedPng(await reduceColours(image.data, image.width, image.height, n));
    if (maxBytes === undefined || blob.size <= maxBytes) return blob;
  }
  return null;
}
