/**
 * Makes a PDF smaller without touching its text: only the pictures inside it are shrunk.
 * Text, links, forms and bookmarks stay exactly as they are.
 */

/* eslint-disable @typescript-eslint/no-explicit-any -- pdf-lib is loaded as a script and has no types here */

export type Strength = {
  /** Largest side of a picture, in pixels for each point of the longest page side. 2 is about 144 DPI for a full-page picture. */
  scale: number;
  /** JPEG quality, 0 to 1. */
  quality: number;
};
export type Pixels = { width: number; height: number; channels: 1 | 3; data: Uint8Array };
export type Shrunk = { bytes: Uint8Array; width: number; height: number };
/** Turns a JPEG or raw pixels into a JPEG no larger than `maxSide`. Null means it could not be read safely. */
export type ShrinkImage = (source: { jpeg: Uint8Array; width: number; height: number } | Pixels, maxSide: number, quality: number) => Promise<Shrunk | null>;

export const RECOMMENDED: Strength = { scale: 2.1, quality: 0.75 };
export const SMALLEST: Strength = { scale: 1.4, quality: 0.55 };
/** Tried in order until the file is small enough. */
export const TARGET_STEPS: Strength[] = [RECOMMENDED, { scale: 1.8, quality: 0.65 }, SMALLEST, { scale: 1.1, quality: 0.45 }, { scale: 0.8, quality: 0.35 }];

const SMALL_PICTURE = 12_000;

/** Colour channels of a JPEG, or 0 when this is not a normal JPEG. */
export function jpegChannels(bytes: Uint8Array): number {
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return 0;
  let at = 2;
  while (at + 9 < bytes.length) {
    if (bytes[at] !== 0xff) return 0;
    const marker = bytes[at + 1];
    if (marker === 0xff) { at += 1; continue; }
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) return bytes[at + 9];
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) { at += 2; continue; }
    at += 2 + bytes[at + 2] * 256 + bytes[at + 3];
  }
  return 0;
}

/** Undoes the row filters that PDF writers use before packing raw pixels. */
export function undoPredictor(data: Uint8Array, predictor: number, channels: number, columns: number, rows: number): Uint8Array | null {
  const row = columns * channels;
  if (predictor <= 1) return data.length >= row * rows ? data.subarray(0, row * rows) : null;
  const out = new Uint8Array(row * rows);
  if (predictor === 2) {
    if (data.length < row * rows) return null;
    for (let y = 0; y < rows; y++) for (let x = 0; x < row; x++) out[y * row + x] = data[y * row + x] + (x >= channels ? out[y * row + x - channels] : 0);
    return out;
  }
  if (data.length < (row + 1) * rows) return null;
  for (let y = 0; y < rows; y++) {
    const type = data[y * (row + 1)];
    const from = y * (row + 1) + 1;
    const to = y * row;
    for (let x = 0; x < row; x++) {
      const left = x >= channels ? out[to + x - channels] : 0;
      const up = y > 0 ? out[to + x - row] : 0;
      const corner = y > 0 && x >= channels ? out[to + x - row - channels] : 0;
      let guess = 0;
      if (type === 1) guess = left;
      else if (type === 2) guess = up;
      else if (type === 3) guess = (left + up) >> 1;
      else if (type === 4) {
        const p = left + up - corner;
        const a = Math.abs(p - left), b = Math.abs(p - up), c = Math.abs(p - corner);
        guess = a <= b && a <= c ? left : b <= c ? up : corner;
      } else if (type !== 0) return null;
      out[to + x] = data[from + x] + guess;
    }
  }
  return out;
}

type Lib = Record<string, any>;

function reader(lib: Lib, context: any) {
  const name = (text: string) => lib.PDFName.of(text);
  const get = (dict: any, key: string) => context.lookup(dict.get(name(key)));
  const text = (value: any) => (value instanceof lib.PDFName ? value.toString().slice(1) : '');
  const count = (dict: any, key: string) => { const v = get(dict, key); return v instanceof lib.PDFNumber ? v.asNumber() : undefined; };
  /** Channels of the plain colour spaces that a browser can redraw faithfully; 0 for all others. */
  const channels = (space: any): number => {
    const value = context.lookup(space);
    const simple = text(value);
    if (simple === 'DeviceRGB') return 3;
    if (simple === 'DeviceGray') return 1;
    if (value instanceof lib.PDFArray && value.size() > 1) {
      const kind = text(context.lookup(value.get(0)));
      if (kind === 'CalRGB') return 3;
      if (kind === 'CalGray') return 1;
      if (kind === 'ICCBased') { const n = count(context.lookup(value.get(1))?.dict ?? value.get(1), 'N'); return n === 1 || n === 3 ? n : 0; }
    }
    return 0;
  };
  return { name, get, text, count, channels };
}

/**
 * Shrinks the pictures in `doc` and returns how many changed.
 * Anything unusual (print colours, masks, fax scans) is left alone, because changing it could spoil the page.
 */
export async function shrinkPictures(lib: Lib, doc: any, strength: Strength, shrink: ShrinkImage, onProgress?: (done: number, total: number) => void): Promise<number> {
  const { context } = doc;
  const read = reader(lib, context);
  const pictures: [any, any][] = [];
  const masks = new Set<string>();
  for (const [ref, object] of context.enumerateIndirectObjects()) {
    if (!(object instanceof lib.PDFRawStream) || read.text(read.get(object.dict, 'Subtype')) !== 'Image') continue;
    pictures.push([ref, object]);
    for (const key of ['SMask', 'Mask']) { const m = object.dict.get(read.name(key)); if (m instanceof lib.PDFRef) masks.add(m.toString()); }
  }
  const page = Math.max(842, ...doc.getPages().map((p: any) => Math.min(3000, Math.max(p.getWidth(), p.getHeight()))));
  const maxSide = Math.max(64, Math.round(page * strength.scale));

  let changed = 0;
  for (let i = 0; i < pictures.length; i++) {
    onProgress?.(i + 1, pictures.length);
    const [ref, object] = pictures[i];
    const { dict, contents } = object;
    if (masks.has(ref.toString()) || contents.length < SMALL_PICTURE) continue;
    if (dict.has(read.name('Decode')) || read.get(dict, 'ImageMask')?.toString() === 'true') continue;
    if (read.get(dict, 'Mask') instanceof lib.PDFArray) continue;
    const soft = read.get(dict, 'SMask');
    if (soft?.dict?.has(read.name('Matte'))) continue;
    const width = read.count(dict, 'Width');
    const height = read.count(dict, 'Height');
    const channels = read.channels(dict.get(read.name('ColorSpace')));
    if (!width || !height || !channels || read.count(dict, 'BitsPerComponent') !== 8 || width * height > 120_000_000) continue;

    let filter = read.get(dict, 'Filter');
    let parms = read.get(dict, 'DecodeParms');
    if (filter instanceof lib.PDFArray) {
      if (filter.size() !== 1) continue;
      filter = context.lookup(filter.get(0));
      if (parms instanceof lib.PDFArray) parms = context.lookup(parms.get(0));
    }
    const kind = read.text(filter);

    let made: Shrunk | null = null;
    try {
      if (kind === 'DCTDecode') {
        // The picture must really hold the channels the PDF says, or the colours would change.
        if (jpegChannels(contents) !== channels || (parms instanceof lib.PDFDict && parms.has(read.name('ColorTransform')))) continue;
        made = await shrink({ jpeg: contents, width, height }, maxSide, strength.quality);
      } else if (kind === 'FlateDecode') {
        const packed = lib.PDFRawStream.of(lib.PDFDict.withContext(context), contents);
        packed.dict.set(read.name('Filter'), read.name('FlateDecode'));
        const plain: Uint8Array = lib.decodePDFRawStream(packed).decode();
        const predictor = parms instanceof lib.PDFDict ? (read.count(parms, 'Predictor') ?? 1) : 1;
        const data = undoPredictor(plain, predictor, channels, width, height);
        if (data) made = await shrink({ width, height, channels: channels as 1 | 3, data }, maxSide, strength.quality);
      }
    } catch {
      continue; // One odd picture must not stop the rest.
    }
    if (!made || made.bytes.length > contents.length * 0.92) continue;

    const next = dict.clone(context);
    next.set(read.name('Width'), lib.PDFNumber.of(made.width));
    next.set(read.name('Height'), lib.PDFNumber.of(made.height));
    next.set(read.name('Filter'), read.name('DCTDecode'));
    next.delete(read.name('DecodeParms'));
    next.set(read.name('Length'), lib.PDFNumber.of(made.bytes.length));
    // The new JPEG always has three channels.
    if (channels === 1) next.set(read.name('ColorSpace'), read.name('DeviceRGB'));
    context.assign(ref, lib.PDFRawStream.of(next, made.bytes));
    changed += 1;
  }
  return changed;
}
