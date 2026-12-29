import { test, expect } from '@playwright/test';
import { build } from 'esbuild';
import type * as Core from '../../lib/image-processing/browser';

type CoreWindow = Window & { ToolVinesImage: typeof Core };

test.describe('shared local image preparation', () => {
  test('renders valid, exact dimensions and a strict byte limit in a real browser', async ({ page }) => {
    const compiled = await build({ entryPoints: ['lib/image-processing/browser.ts'], bundle: true, format: 'iife', globalName: 'ToolVinesImage', write: false });
    await page.setContent('<!doctype html><title>Local image processing fixture</title>');
    await page.addScriptTag({ content: compiled.outputFiles[0].text });
    const result = await page.evaluate(async () => {
      const core = (window as unknown as CoreWindow).ToolVinesImage;
      const canvas = document.createElement('canvas'); canvas.width = 400; canvas.height = 300;
      const ctx = canvas.getContext('2d')!;
      const pixels = ctx.createImageData(400,300);
      // Deterministic, visually varied RGB data, not a personal image.
      let seed = 123456;
      for (let i=0;i<pixels.data.length;i+=4) {
        seed = (Math.imul(seed,1664525)+1013904223) >>> 0;
        pixels.data[i] = seed & 255; pixels.data[i+1] = (seed >>> 8)&255; pixels.data[i+2] = (seed >>>16)&255; pixels.data[i+3]=255;
      }
      ctx.putImageData(pixels,0,0);
      const input = await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error('Encode failed')), 'image/png'));
      const output = await core.prepareImage(input,{format:'jpeg',width:200,height:230,fit:'cover',maxBytes:30000});
      const decoded = await core.inspectImage(output.blob);
      let impossible = false;
      try { await core.prepareImage(input,{format:'png',width:200,height:230,maxBytes:10}); }
      catch { impossible = true; }
      let spoofRejected = false;
      try { await core.prepareImage(new Blob([await input.arrayBuffer()],{type:'image/jpeg'}),{format:'jpeg'}); }
      catch { spoofRejected = true; }
      return { decoded, bytes: output.bytes, mime: output.blob.type, impossible, spoofRejected };
    });
    expect(result.decoded).toEqual({format:'jpeg',width:200,height:230});
    expect(result.bytes).toBeLessThanOrEqual(30000);
    expect(result.mime).toBe('image/jpeg');
    expect(result.impossible).toBe(true);
    expect(result.spoofRejected).toBe(true);
  });
});

test.describe('ToolVines website strict image preparation', () => {
  test('compressor reports invalid input, preserves dimensions, and rejects impossible target', async ({ page }) => {
    await page.goto('/tools/image-compressor');
    await expect(page.locator('body')).toHaveAttribute('data-hydrated', 'true', {timeout:20_000});
    const input = page.getByRole('region', { name: /Image Compressor workspace/ }).locator('input[type="file"]').first();
    await input.setInputFiles({name:'bad.png',mimeType:'image/png',buffer:Buffer.from('not a PNG')});
    await expect(page.getByText(/Unsupported or invalid JPEG, PNG, or WebP image/).first()).toBeVisible();
    const generated = await page.evaluate(async()=>{ const c=document.createElement('canvas');c.width=120;c.height=90;const x=c.getContext('2d')!;x.fillStyle='navy';x.fillRect(0,0,120,90);x.fillStyle='gold';x.fillRect(20,20,50,40);return c.toDataURL('image/png').split(',')[1]; });
    await input.setInputFiles({name:'valid.png',mimeType:'image/png',buffer:Buffer.from(generated,'base64')});
    const target = page.getByLabel('Maximum file size in KB');
    await expect(target).toBeVisible();
    await page.getByRole('button',{name:'PNG',exact:true}).first().click();
    await target.fill('0.01');
    await page.getByRole('button',{name:'Compress Image',exact:true}).click();
    await expect(page.getByText(/A PNG of this picture cannot be that small/).first()).toBeVisible();
    await target.fill('30');
    await page.getByRole('button',{name:'Compress Image',exact:true}).click();
    await expect(page.getByText('1 image compressed.')).toBeVisible();
    const download = page.waitForEvent('download');
    await page.getByRole('button',{name:'Download',exact:true}).last().click();
    const downloaded=await download;
    const stream=await downloaded.createReadStream();
    const chunks:Buffer[]=[];for await(const chunk of stream)chunks.push(Buffer.from(chunk));
    const bytes=Buffer.concat(chunks);
    expect(bytes.length).toBeLessThanOrEqual(30_000);
    expect(bytes.readUInt32BE(16)).toBe(120);expect(bytes.readUInt32BE(20)).toBe(90);
    await target.fill('20');
    await expect(page.getByRole('button',{name:'Download',exact:true}).last()).toBeDisabled();
  });
});
