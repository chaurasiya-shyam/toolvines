import { inflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { readRasterHeader } from './browser';
import { encodeIndexedPng, reduceColours, smallerPng } from './png-palette';

function picture(width: number, height: number, at: (x: number, y: number) => number[]) {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) data.set(at(x, y), (y * width + x) * 4);
  return { data, width, height };
}

describe('smaller PNG files', () => {
  it('keeps every pixel when there are few colours', async () => {
    const image = picture(9, 5, (x, y) => (x + y) % 3 === 0 ? [255, 0, 0, 255] : x % 2 ? [0, 0, 0, 0] : [12, 200, 90, 128]);
    const out = await reduceColours(image.data, 9, 5);
    const back = Array.from(out.pixels).flatMap((p) => Array.from(out.palette.subarray(p * 4, p * 4 + 4)));
    expect(back).toEqual(Array.from(image.data));
  });

  it('writes a valid PNG whose packed pixels decode to the same numbers', async () => {
    const image = picture(7, 3, (x) => [x * 30, 0, 0, 255]);
    const indexed = await reduceColours(image.data, 7, 3);
    const file = new Uint8Array(await (await encodeIndexedPng(indexed)).arrayBuffer());
    expect(readRasterHeader(file)).toEqual({ format: 'png', width: 7, height: 3 });
    const at = Buffer.from(file).indexOf('IDAT');
    const size = new DataView(file.buffer).getUint32(at - 4);
    const raw = inflateSync(file.subarray(at + 4, at + 4 + size));
    // Seven colours need four bits each: one filter byte and four data bytes per row.
    expect(raw.length).toBe(3 * 5);
    expect([raw[1] >> 4, raw[1] & 15, raw[2] >> 4]).toEqual(Array.from(indexed.pixels.subarray(0, 3)));
  });

  it('stays close to the original for a photo-like picture and keeps flat white exactly white', async () => {
    const image = picture(200, 120, (x, y) => y < 60 ? [255, 255, 255, 255] : [x, y * 2, (x * y) % 256, 255]);
    const out = await reduceColours(image.data, 200, 120);
    expect(out.palette.length / 4).toBeLessThanOrEqual(256);
    const white = out.pixels[0] * 4;
    expect(Array.from(out.palette.subarray(white, white + 4))).toEqual([255, 255, 255, 255]);
    let error = 0;
    out.pixels.forEach((p, i) => { for (let k = 0; k < 3; k++) error += Math.abs(out.palette[p * 4 + k] - image.data[i * 4 + k]); });
    expect(error / (out.pixels.length * 3)).toBeLessThan(8);
  });

  it('uses fewer colours to reach a size, and says so when it cannot', async () => {
    const image = picture(160, 160, (x, y) => [(x * 7 + y) % 256, (y * 5) % 256, (x * y) % 256, 255]);
    const large = (await smallerPng(image, 256))!;
    const small = (await smallerPng(image, 256, Math.floor(large.size * 0.8)))!;
    expect(small.size).toBeLessThanOrEqual(large.size * 0.8);
    expect(await smallerPng(image, 256, 100)).toBeNull();
  });
});
