import { describe, expect, it, vi } from 'vitest';
import { drawingGeometry, encodeWithinLimit, fitWithinOutputLimit, IMAGE_PREPARATION_LIMITS, readRasterHeader, validatePreparationOptions } from './browser';

const png = new Uint8Array(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+p6d8AAAAASUVORK5CYII=', 'base64'));
function jpeg(width: number, height: number) {
  return new Uint8Array([0xff,0xd8,0xff,0xc0,0,11,8,height>>8,height&255,width>>8,width&255,1,1,0x11,0,0xff,0xda,0,2,0xff,0xd9]);
}
function webp(width:number,height:number) {
  const payload = new Uint8Array(26);
  payload.set(Buffer.from('RIFF'), 0); new DataView(payload.buffer).setUint32(4,18,true);
  payload.set(Buffer.from('WEBPVP8L'),8); new DataView(payload.buffer).setUint32(16,5,true);
  payload[20] = 0x2f; new DataView(payload.buffer).setUint32(21,(width-1) | ((height-1)<<14),true);
  return payload;
}

describe('encoded raster header preflight', () => {
  it('accepts real static PNG and recognizes JPEG and WebP dimensions', () => {
    expect(readRasterHeader(png)).toEqual({format:'png',width:1,height:1});
    expect(readRasterHeader(jpeg(1280,720))).toEqual({format:'jpeg',width:1280,height:720});
    expect(readRasterHeader(webp(200,230))).toEqual({format:'webp',width:200,height:230});
  });
  it('rejects arbitrary content, truncated files and pixel bombs', () => {
    expect(() => readRasterHeader(new TextEncoder().encode('<svg/>'))).toThrow();
    expect(() => readRasterHeader(png.slice(0,-3))).toThrow();
    const copy = png.slice(); new DataView(copy.buffer).setUint32(16,8193); expect(() => readRasterHeader(copy)).toThrow(/Width/);
    expect(() => readRasterHeader(jpeg(8000,7000))).toThrow(/megapixel/);
    expect(() => readRasterHeader(new Uint8Array(IMAGE_PREPARATION_LIMITS.inputBytes+1))).toThrow(/size/);
  });
  it('rejects animated file headers', () => {
    const copy = png.slice(); copy.set(Buffer.from('acTL'), 37); expect(() => readRasterHeader(copy)).toThrow(/Animated/);
    const animated = webp(200,230); animated.set(Buffer.from('ANIM'),12); expect(() => readRasterHeader(animated)).toThrow(/Animated/);
  });
});

describe('exact output geometry', () => {
  it('does not distort default fit; cover and explicit stretch differ', () => {
    expect(drawingGeometry(400,200,{format:'jpeg',width:200,height:200})).toMatchObject({width:200,height:200,dx:0,dy:50,dw:200,dh:100});
    expect(drawingGeometry(400,200,{format:'jpeg',width:200,height:200,fit:'cover'})).toMatchObject({dx:-100,dy:0,dw:400,dh:200});
    expect(drawingGeometry(400,200,{format:'jpeg',width:200,height:200,fit:'stretch'})).toMatchObject({dx:0,dy:0,dw:200,dh:200});
    expect(drawingGeometry(400,200,{format:'png',crop:{x:100,y:20,width:100,height:100}})).toMatchObject({width:100,height:100,dx:0,dy:0});
  });
  it('rejects invalid dimensions, coordinates, quality and limit', () => {
    expect(() => drawingGeometry(400,200,{format:'png',crop:{x:350,y:0,width:100,height:100}})).toThrow(/outside/);
    expect(() => validatePreparationOptions({format:'jpeg',width:300})).toThrow(/both/);
    expect(() => validatePreparationOptions({format:'webp',width:4096,height:4096})).toThrow(/megapixel/);
    expect(() => validatePreparationOptions({format:'jpeg',quality:NaN})).toThrow(/Quality/);
    expect(() => validatePreparationOptions({format:'jpeg',maxBytes:Infinity})).toThrow(/Maximum bytes/);
  });
});

describe('strict byte budget', () => {
  function encoder(q:number, mime='image/jpeg') { return Promise.resolve(new Blob([new Uint8Array(Math.ceil(100 + 1000*q))],{type:mime})); }
  it('finds an under-limit result using bounded calls', async () => {
    const encode=vi.fn((q:number)=>encoder(q));
    const r=await encodeWithinLimit(encode,{format:'jpeg',maxBytes:300,quality:.8});
    expect(r.blob.size).toBeLessThanOrEqual(300);
    expect(r.quality).toBeGreaterThan(.1); expect(encode.mock.calls.length).toBeLessThanOrEqual(10);
  });
  it('errors on impossible budget, PNG, and wrong encoder MIME', async () => {
    await expect(encodeWithinLimit(encoder,{format:'jpeg',maxBytes:10})).rejects.toThrow(/cannot be that small/);
    await expect(encodeWithinLimit(q=>encoder(q,'image/png'),{format:'png',maxBytes:10})).rejects.toThrow(/PNG of this picture cannot be that small/);
    await expect(encodeWithinLimit(q=>encoder(q,'image/png'),{format:'webp'})).rejects.toThrow(/format/);
  });
  it('does not encode after cancellation', async () => {
    const c=new AbortController(); c.abort(); const encode=vi.fn(encoder);
    await expect(encodeWithinLimit(encode,{format:'jpeg',signal:c.signal})).rejects.toMatchObject({name:'AbortError'});
    expect(encode).not.toHaveBeenCalled();
  });
});

describe('large photo output sizing', () => {
  it('asks for an explicit size instead of failing late on a 24 MP photo kept at original size', () => {
    expect(() => drawingGeometry(6000, 4000, { format: 'jpeg' })).toThrow(/smaller width and height or crop/);
    expect(drawingGeometry(6000, 4000, { format: 'jpeg', crop: { x: 0, y: 0, width: 600, height: 800 } }).width).toBe(600);
  });
  it('fits the output limit and an optional long side while keeping the aspect ratio', () => {
    const fitted = fitWithinOutputLimit(6000, 4000);
    expect(fitted.scaled).toBe(true);
    expect(fitted.width * fitted.height).toBeLessThanOrEqual(IMAGE_PREPARATION_LIMITS.outputPixels);
    expect(Math.abs(fitted.width / fitted.height - 1.5)).toBeLessThan(0.01);
    expect(drawingGeometry(6000, 4000, { format: 'jpeg', width: fitted.width, height: fitted.height }).width).toBe(fitted.width);
    expect(fitWithinOutputLimit(4000, 3000, 3508)).toEqual({ width: 3508, height: 2631, scaled: true });
    expect(fitWithinOutputLimit(1200, 1600)).toEqual({ width: 1200, height: 1600, scaled: false });
  });
});
