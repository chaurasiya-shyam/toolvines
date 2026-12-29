import { readFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import sharp from 'sharp';
import { describe, expect, test, vi } from 'vitest';
import { jpegChannels, RECOMMENDED, shrinkPictures, undoPredictor, type ShrinkImage } from './compress';

/* eslint-disable @typescript-eslint/no-explicit-any */
// Run here, not with require(), so it shares this page's Uint8Array.
const lib: any = {};
new Function('exports', 'module', readFileSync('public/libs/pdf/pdf-lib.min.js', 'utf8'))(lib, { exports: lib });
const buffer = (bytes: Uint8Array) => Buffer.from(bytes);
const array = (bytes: ArrayLike<number>) => new Uint8Array(bytes);

/** Uneven picture, so a JPEG of it is not tiny. */
function noise(width: number, height: number, channels: 1 | 3 = 3) {
  const data = new Uint8Array(width * height * channels);
  let seed = 7;
  for (let i = 0; i < data.length; i++) { seed = (seed * 48271) % 2147483647; data[i] = 96 + (seed & 63); }
  return data;
}
const shrink: ShrinkImage = async (source, maxSide, quality) => {
  const image = 'jpeg' in source ? sharp(buffer(source.jpeg)) : sharp(buffer(source.data), { raw: { width: source.width, height: source.height, channels: source.channels } });
  const { data, info } = await image.resize({ width: maxSide, height: maxSide, fit: 'inside', withoutEnlargement: true }).toColourspace('srgb').jpeg({ quality: Math.round(quality * 100) }).toBuffer({ resolveWithObject: true });
  return { bytes: array(data), width: info.width, height: info.height };
};
async function photoPdf(extra?: (doc: any, image: any) => void) {
  const doc = await lib.PDFDocument.create();
  const page = doc.addPage([595, 842]);
  page.drawText('Hello text', { x: 50, y: 800, size: 20 });
  const image = await doc.embedJpg(array(await sharp(buffer(noise(3000, 2000)), { raw: { width: 3000, height: 2000, channels: 3 } }).jpeg({ quality: 95 }).toBuffer()));
  page.drawImage(image, { x: 0, y: 0, width: 595, height: 400 });
  await doc.flush();
  extra?.(doc, image);
  return lib.PDFDocument.load(await doc.save());
}
const pictureOf = (doc: any) => doc.context.enumerateIndirectObjects().map(([, o]: any) => o).find((o: any) => o instanceof lib.PDFRawStream && o.dict.get(lib.PDFName.of('Subtype'))?.toString() === '/Image');

describe('PDF compressor', () => {
  test('shrinks photos and leaves the text drawing alone', async () => {
    const doc = await photoPdf();
    const before = (await doc.save()).length;
    const text = (d: any) => d.context.enumerateIndirectObjects().filter(([, o]: any) => o instanceof lib.PDFRawStream && !o.dict.has(lib.PDFName.of('Subtype'))).map(([, o]: any) => o.contents.length).join();
    const content = text(doc);
    expect(await shrinkPictures(lib, doc, RECOMMENDED, shrink)).toBe(1);
    const saved = await doc.save();
    expect(saved.length).toBeLessThan(before * 0.5);
    expect(text(doc)).toBe(content);
    const picture = pictureOf(await lib.PDFDocument.load(saved));
    expect(picture.dict.get(lib.PDFName.of('Width')).asNumber()).toBe(1768);
    expect((await sharp(buffer(picture.contents)).metadata()).width).toBe(1768);
  });

  test('shrinks unpacked pictures and turns grey ones into valid JPEGs', async () => {
    const doc = await lib.PDFDocument.create();
    doc.addPage([595, 842]);
    const ref = doc.context.register(doc.context.stream(array(deflateSync(buffer(noise(1200, 900, 1)))), { Type: 'XObject', Subtype: 'Image', Width: 1200, Height: 900, BitsPerComponent: 8, ColorSpace: 'DeviceGray', Filter: 'FlateDecode' }));
    expect(await shrinkPictures(lib, doc, { scale: 0.8, quality: 0.5 }, shrink)).toBe(1);
    const next = doc.context.lookup(ref);
    expect(next.dict.get(lib.PDFName.of('ColorSpace')).toString()).toBe('/DeviceRGB');
    expect(jpegChannels(next.contents)).toBe(3);
  });

  test('does not touch print colours, colour keys, masks or odd pictures', async () => {
    const never = vi.fn(shrink);
    const set = (key: string, value: any) => photoPdf((doc, image) => doc.context.lookup(image.ref).dict.set(lib.PDFName.of(key), value(doc.context)));
    for (const doc of [
      await set('ColorSpace', () => lib.PDFName.of('DeviceCMYK')),
      await set('Mask', (c: any) => c.obj([0, 1, 0, 1, 0, 1])),
      await set('Decode', (c: any) => c.obj([1, 0, 1, 0, 1, 0])),
      await set('BitsPerComponent', () => lib.PDFNumber.of(16)),
      await set('ColorSpace', () => lib.PDFName.of('DeviceGray')),
    ]) expect(await shrinkPictures(lib, doc, RECOMMENDED, never)).toBe(0);
    expect(never).not.toHaveBeenCalled();
  });

  test('keeps a picture when the new one is not clearly smaller, or cannot be made', async () => {
    const doc = await photoPdf();
    const old = pictureOf(doc).contents.length;
    expect(await shrinkPictures(lib, doc, RECOMMENDED, async () => ({ bytes: new Uint8Array(old), width: 1, height: 1 }))).toBe(0);
    expect(await shrinkPictures(lib, doc, RECOMMENDED, async () => { throw new Error('bad picture'); })).toBe(0);
    expect(pictureOf(doc).contents.length).toBe(old);
  });

  test('undoes every PNG row filter', () => {
    // Two channels of history are enough to tell the filters apart: 1 grey channel, 3 wide.
    const want = [10, 20, 30, 15, 25, 35, 11, 22, 33, 12, 24, 36, 50, 60, 70];
    const packed = [0, 10, 20, 30, 1, 15, 10, 10, 2, 252, 253, 254, 3, 7, 7, 8, 4, 38, 10, 10];
    expect(Array.from(undoPredictor(Uint8Array.from(packed), 15, 1, 3, 5)!)).toEqual(want);
    expect(undoPredictor(Uint8Array.from([9, 1]), 15, 1, 3, 1)).toBeNull();
    expect(Array.from(undoPredictor(Uint8Array.from([5, 5, 5]), 2, 1, 3, 1)!)).toEqual([5, 10, 15]);
  });
});
