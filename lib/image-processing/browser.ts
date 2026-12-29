/** Strict, local raster preparation shared by browser product integrations.
 * No network or storage calls. The output is a fresh raster, not a modified ID or PDF.
 * All crop coordinates refer to the decoded (EXIF-oriented) source.
 */
import { drawSharp } from './frame';
import { smallerPng } from './png-palette';

export const IMAGE_PREPARATION_LIMITS = Object.freeze({
  inputBytes: 20 * 1024 * 1024,
  outputBytes: 20 * 1024 * 1024,
  maxDimension: 8192,
  inputPixels: 52_000_000,
  outputPixels: 16_000_000,
});
export type RasterFormat = 'jpeg' | 'png' | 'webp';
export type ImageFit = 'stretch' | 'contain' | 'cover';
export type PixelCrop = { x: number; y: number; width: number; height: number };
export type PrepareImageOptions = {
  format: RasterFormat;
  width?: number;
  height?: number;
  crop?: PixelCrop;
  fit?: ImageFit;
  maxBytes?: number;
  /** Maximum encoder quality, 0.05–1. */
  quality?: number;
  /** PNG only: keep at most 256 colours when quality is below 0.9. A PNG over `maxBytes` always may. */
  fewerColours?: boolean;
  signal?: AbortSignal;
};
export type ImageInfo = { width: number; height: number; format: RasterFormat };
export type PreparedImage = ImageInfo & { blob: Blob; bytes: number; quality: number | null };
const L = IMAGE_PREPARATION_LIMITS;
const MIME: Record<RasterFormat, string> = { jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };

function integer(value: unknown, min: number, max: number, name: string): asserts value is number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < min || value > max) {
    throw new Error(`${name} must be an integer between ${min} and ${max}.`);
  }
}
function bounds(width: number, height: number, pixels: number) {
  integer(width, 1, L.maxDimension, 'Width');
  integer(height, 1, L.maxDimension, 'Height');
  if (width * height > pixels) throw new Error(`Image exceeds the ${pixels / 1_000_000} megapixel limit.`);
}
function abort(signal?: AbortSignal) {
  if (signal?.aborted) throw new DOMException('Image preparation cancelled.', 'AbortError');
}
function ascii(b: Uint8Array, i: number, s: string) {
  return i >= 0 && i + s.length <= b.length && Array.from(s).every((c, j) => b[i + j] === c.charCodeAt(0));
}
function malformed(): never { throw new Error('Unsupported or invalid JPEG, PNG, or WebP image.'); }

/** Inspect the encoded header before decoding; reject animated/multipage images. */
export function readRasterHeader(bytes: Uint8Array): ImageInfo {
  const n = bytes.byteLength;
  integer(n, 1, L.inputBytes, 'Encoded image size');
  const d = new DataView(bytes.buffer, bytes.byteOffset, n);
  let width = 0, height = 0, format: RasterFormat;
  if (n > 32 && bytes[0] === 0x89 && ascii(bytes, 1, 'PNG') && bytes[4] === 13 && bytes[5] === 10 && bytes[6] === 26 && bytes[7] === 10) {
    if (d.getUint32(8) !== 13 || !ascii(bytes, 12, 'IHDR')) malformed();
    width = d.getUint32(16); height = d.getUint32(20); format = 'png';
    let i = 8, ended = false, idat = false;
    while (i + 12 <= n) {
      const len = d.getUint32(i);
      if (len > n - i - 12) malformed();
      if (ascii(bytes, i + 4, 'acTL') || ascii(bytes, i + 4, 'fcTL') || ascii(bytes, i + 4, 'fdAT')) throw new Error('Animated PNG is not supported.');
      if (ascii(bytes, i + 4, 'IDAT')) idat = true;
      if (ascii(bytes, i + 4, 'IEND')) { ended = len === 0 && i + 12 === n; break; }
      i += len + 12;
    }
    if (!ended || !idat) malformed();
  } else if (n >= 14 && bytes[0] === 0xff && bytes[1] === 0xd8) {
    format = 'jpeg';
    let i = 2;
    while (i < n) {
      if (bytes[i++] !== 0xff) malformed();
      while (bytes[i] === 0xff && i < n) i++;
      if (i >= n) malformed();
      const marker = bytes[i++];
      if (marker === 0xda || marker === 0xd9) break;
      if (marker === 0x00 || marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) malformed();
      if (i + 2 > n) malformed();
      const len = d.getUint16(i);
      if (len < 2 || i + len > n) malformed();
      if (marker === 0xe2 && len >= 6 && ascii(bytes, i + 2, 'MPF\0')) throw new Error('Multi-picture JPEG is not supported.');
      if ([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf].includes(marker)) {
        if (len < 8 || width !== 0) malformed();
        height = d.getUint16(i + 3); width = d.getUint16(i + 5);
      }
      i += len;
    }
    if (!width || !height || bytes[n - 2] !== 0xff || bytes[n - 1] !== 0xd9) malformed();
  } else if (n >= 20 && ascii(bytes, 0, 'RIFF') && ascii(bytes, 8, 'WEBP')) {
    format = 'webp';
    if (d.getUint32(4, true) + 8 !== n) malformed();
    let i = 12, canvasW = 0, canvasH = 0, imageChunks = 0;
    while (i + 8 <= n) {
      const len = d.getUint32(i + 4, true), p = i + 8;
      if (len > n - p || p + len + (len & 1) > n) malformed();
      if (ascii(bytes, i, 'ANIM') || ascii(bytes, i, 'ANMF')) throw new Error('Animated WebP is not supported.');
      if (ascii(bytes, i, 'VP8X')) {
        if (len !== 10 || canvasW || bytes[p] & 2) throw new Error('Unsupported animated or invalid WebP.');
        canvasW = 1 + bytes[p+4] + (bytes[p+5] << 8) + (bytes[p+6] << 16);
        canvasH = 1 + bytes[p+7] + (bytes[p+8] << 8) + (bytes[p+9] << 16);
      } else if (ascii(bytes, i, 'VP8L')) {
        if (len < 5 || bytes[p] !== 0x2f) malformed();
        const bits = d.getUint32(p + 1, true);
        width = (bits & 0x3fff) + 1; height = ((bits >>> 14) & 0x3fff) + 1; imageChunks++;
      } else if (ascii(bytes, i, 'VP8 ')) {
        if (len < 10 || (bytes[p] & 1) !== 0 || bytes[p+3] !== 0x9d || bytes[p+4] !== 1 || bytes[p+5] !== 0x2a) malformed();
        width = d.getUint16(p + 6, true) & 0x3fff; height = d.getUint16(p + 8, true) & 0x3fff; imageChunks++;
      }
      i = p + len + (len & 1);
    }
    if (i !== n || imageChunks !== 1 || (canvasW && (canvasW !== width || canvasH !== height))) malformed();
  } else {
    malformed();
  }
  bounds(width, height, L.inputPixels);
  return { width, height, format };
}

async function decode(file: Blob, signal?: AbortSignal) {
  abort(signal);
  if (!(file instanceof Blob)) throw new Error('Select a local image file.');
  integer(file.size, 1, L.inputBytes, 'Input file size');
  const header = readRasterHeader(new Uint8Array(await file.arrayBuffer()));
  if (file.type && file.type !== 'application/octet-stream' && file.type.toLowerCase() !== MIME[header.format]) {
    throw new Error('File type does not match its contents.');
  }
  abort(signal);
  // Use actual content type, not a misleading filename; browser decoder validates image data.
  if (typeof createImageBitmap !== 'function') throw new Error('This browser does not support local image decoding.');
  let bitmap: ImageBitmap;
  try { bitmap = await createImageBitmap(file.slice(0, file.size, MIME[header.format]), { imageOrientation: 'from-image' }); }
  catch { throw new Error('The browser could not decode this image.'); }
  try {
    abort(signal);
    bounds(bitmap.width, bitmap.height, L.inputPixels);
    if (!(bitmap.width === header.width && bitmap.height === header.height) &&
        !(bitmap.width === header.height && bitmap.height === header.width)) throw new Error('Decoded image dimensions do not match its header.');
    return { bitmap, format: header.format };
  } catch (error) { bitmap.close(); throw error; }
}
export async function inspectImage(file: Blob): Promise<ImageInfo> {
  const { bitmap, format } = await decode(file);
  try { return { width: bitmap.width, height: bitmap.height, format }; }
  finally { bitmap.close(); }
}

export function validatePreparationOptions(options: PrepareImageOptions) {
  if (!options || !Object.prototype.hasOwnProperty.call(MIME, options.format)) throw new Error('Choose JPEG, PNG, or WebP output.');
  if ((options.width === undefined) !== (options.height === undefined)) throw new Error('Provide both output width and height, or neither.');
  if (options.width !== undefined && options.height !== undefined) bounds(options.width, options.height, L.outputPixels);
  if (options.maxBytes !== undefined) integer(options.maxBytes, 1, L.outputBytes, 'Maximum bytes');
  if (options.quality !== undefined && (typeof options.quality !== 'number' || !Number.isFinite(options.quality) || options.quality < .05 || options.quality > 1)) throw new Error('Quality must be between 0.05 and 1.');
  if (options.fit !== undefined && !['stretch', 'contain', 'cover'].includes(options.fit)) throw new Error('Invalid fit mode.');
  if (options.crop !== undefined) {
    if (!options.crop || typeof options.crop !== 'object') throw new Error('Invalid crop.');
    integer(options.crop.x, 0, L.maxDimension - 1, 'Crop x'); integer(options.crop.y, 0, L.maxDimension - 1, 'Crop y');
    integer(options.crop.width, 1, L.maxDimension, 'Crop width'); integer(options.crop.height, 1, L.maxDimension, 'Crop height');
  }
}

/**
 * Largest size with the same aspect ratio that fits the output pixel limit
 * (and an optional longest side). Callers that keep "original size" use this
 * explicitly and show the resulting dimensions, so nothing changes silently.
 */
export function fitWithinOutputLimit(width: number, height: number, maxLongSide: number = L.maxDimension): { width: number; height: number; scaled: boolean } {
  integer(width, 1, L.maxDimension, 'Width');
  integer(height, 1, L.maxDimension, 'Height');
  integer(maxLongSide, 1, L.maxDimension, 'Longest side');
  let scale = Math.min(1, maxLongSide / Math.max(width, height), Math.sqrt(L.outputPixels / (width * height)));
  let w = Math.max(1, Math.floor(width * scale)), h = Math.max(1, Math.floor(height * scale));
  while (w * h > L.outputPixels) { scale *= 0.999; w = Math.max(1, Math.floor(width * scale)); h = Math.max(1, Math.floor(height * scale)); }
  return { width: w, height: h, scaled: w !== width || h !== height };
}

export function drawingGeometry(sourceWidth: number, sourceHeight: number, options: PrepareImageOptions) {
  validatePreparationOptions(options);
  bounds(sourceWidth, sourceHeight, L.inputPixels);
  const crop = options.crop ?? { x: 0, y: 0, width: sourceWidth, height: sourceHeight };
  if (crop.x + crop.width > sourceWidth || crop.y + crop.height > sourceHeight) throw new Error('Crop extends outside the source image.');
  const width = options.width ?? crop.width, height = options.height ?? crop.height;
  if (options.width === undefined && options.height === undefined && width * height > L.outputPixels) {
    throw new Error(`Output would exceed the ${L.outputPixels / 1_000_000} megapixel limit. Choose a smaller width and height or crop the image.`);
  }
  bounds(width, height, L.outputPixels);
  const fit = options.fit ?? 'contain';
  const ratio = fit === 'cover' ? Math.max(width / crop.width, height / crop.height) : Math.min(width / crop.width, height / crop.height);
  const dw = fit === 'stretch' ? width : crop.width * ratio;
  const dh = fit === 'stretch' ? height : crop.height * ratio;
  return { crop, width, height, dx: (width - dw) / 2, dy: (height - dh) / 2, dw, dh };
}

/** Bounded quality search. Never return an over-limit blob or secretly change dimensions. */
export async function encodeWithinLimit(encode: (quality: number) => Promise<Blob>, options: PrepareImageOptions): Promise<{blob: Blob; quality: number | null}> {
  validatePreparationOptions(options);
  const limit = options.maxBytes ?? L.outputBytes, cap = options.quality ?? .9;
  const trial = async (q: number) => {
    abort(options.signal);
    const blob = await encode(q);
    abort(options.signal);
    if (!(blob instanceof Blob) || !blob.size || blob.type !== MIME[options.format]) throw new Error('The requested output format is not supported by this browser.');
    return blob;
  };
  const first = await trial(cap);
  if (first.size <= limit) return { blob: first, quality: options.format === 'png' ? null : cap };
  if (options.format === 'png') throw new Error('A PNG of this picture cannot be that small. Save it as JPG or WebP, or make its width and height smaller.');
  const min = .05;
  let low = min, high = cap, best = await trial(min), bestQ = min;
  if (best.size > limit) throw new Error('This picture cannot be that small at its current width and height. Make it smaller, or allow a bigger file.');
  for (let i = 0; i < 8 && high - low > .003; i++) {
    const mid = (high + low) / 2;
    const b = await trial(mid);
    if (b.size <= limit) { best = b; bestQ = mid; low = mid; } else { high = mid; }
  }
  return { blob: best, quality: bestQ };
}

export async function prepareImage(file: Blob, options: PrepareImageOptions): Promise<PreparedImage> {
  validatePreparationOptions(options);
  const { bitmap } = await decode(file, options.signal);
  try {
    const g = drawingGeometry(bitmap.width, bitmap.height, options);
    // A normal HTML canvas is widely supported inside extension panels and embedded widgets.
    const canvas = document.createElement('canvas'); canvas.width = g.width; canvas.height = g.height;
    try {
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Unable to allocate the requested image canvas.');
      if (options.format === 'jpeg') { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, g.width, g.height); }
      const c = g.crop;
      drawSharp(ctx, bitmap, { sx: c.x, sy: c.y, sw: c.width, sh: c.height }, g.dx, g.dy, g.dw, g.dh);
      let result: { blob: Blob; quality: number | null } | undefined;
      const encode = (quality: number) => new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error('Unable to encode image.')), MIME[options.format], quality);
      });
      if (options.format === 'png') {
        const full = await encode(1), quality = options.quality ?? 1;
        abort(options.signal);
        const tooBig = full.size > (options.maxBytes ?? L.outputBytes);
        if (tooBig || (options.fewerColours && options.maxBytes === undefined && quality < .9)) {
          const colours = tooBig || quality >= .7 ? 256 : quality >= .4 ? 128 : 64;
          const small = await smallerPng(ctx.getImageData(0, 0, g.width, g.height), colours, options.maxBytes);
          abort(options.signal);
          if (small && small.size < full.size) result = { blob: small, quality: null };
        }
      }
      result ??= await encodeWithinLimit(encode, options);
      const output = readRasterHeader(new Uint8Array(await result.blob.arrayBuffer()));
      abort(options.signal);
      if (output.format !== options.format || output.width !== g.width || output.height !== g.height) throw new Error('Output verification failed.');
      return { ...output, ...result, bytes: result.blob.size };
    } finally { canvas.width = 0; canvas.height = 0; }
  } finally { bitmap.close(); }
}
