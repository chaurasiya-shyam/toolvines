// Real Chromium smoke test for the same PDF entry point/assets used by the tools.
// Run after pnpm install with 'pnpm test:pdf-renderer'; optional executable override.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { transform } from 'esbuild';
import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';

const root = process.cwd();
const assets = resolve(root, 'public');
const files = {
  '/loader.mjs': (await transform(await readFile(resolve(root, 'lib/pdf/loader.ts'), 'utf8'), { loader: 'ts', format: 'esm' })).code,
  '/ocr.mjs': (await transform(await readFile(resolve(root, 'components/tools/pdf/pdfOcr.ts'), 'utf8'), { loader: 'ts', format: 'esm' })).code,
};
const server = createServer(async (req, res) => {
  try {
    const pathname = new URL(req.url, 'http://127.0.0.1').pathname;
    if (pathname === '/') {
      res.setHeader('Content-Type', 'text/html');
      res.end('<!doctype html><script src="/libs/pdf/pdf-lib.min.js"></script>'); return;
    }
    if (Object.hasOwn(files, pathname)) {
      res.setHeader('Content-Type', 'application/javascript'); res.end(files[pathname]); return;
    }
    const target = resolve(assets, '.' + pathname);
    if (!target.startsWith(assets + sep)) { res.writeHead(403).end(); return; }
    const mime = { '.mjs': 'application/javascript', '.js': 'application/javascript', '.wasm': 'application/wasm' }[extname(target)] || 'application/octet-stream';
    res.setHeader('Content-Type', mime);
    res.end(await readFile(target));
  } catch { res.writeHead(404).end(); }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
let browser;
try {
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });
  const page = await browser.newPage();
  const errors = [], requests = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => requests.push(request.url()));
  const base = `http://127.0.0.1:${server.address().port}`;
  await page.goto(base);
  const result = await page.evaluate(async () => {
    const { loadPdfJs } = await import('/loader.mjs');
    const { extractPdfText } = await import('/ocr.mjs');
    const { PDFDocument, StandardFonts, rgb } = window.PDFLib;
    const make = async (label, count) => {
      const d = await PDFDocument.create(), font = await d.embedFont(StandardFonts.Helvetica);
      for (let i=1; i<=count; i++) {
        const p = d.addPage([300,300]); p.drawText(`${label} page ${i} example searchable text`, { x: 15, y: 260, size: 13, font });
        p.drawRectangle({ x: 10, y: 10, width: 40, height: 40, color: rgb(1,0,0) });
      }
      return d;
    };
    const a = await make('First', 2), b = await make('Second', 1);
    const merged = await PDFDocument.create();
    for (const input of [a,b]) {
      for (const p of await merged.copyPages(input,input.getPageIndices())) merged.addPage(p);
    }
    const engine = await loadPdfJs();
    const source = await engine.getDocument({ data: await merged.save() }).promise;
    const pg = await source.getPage(1), viewport = pg.getViewport({ scale: 1 });
    const canvas = document.createElement('canvas'); canvas.width = viewport.width; canvas.height = viewport.height;
    const ctx = canvas.getContext('2d');
    await pg.render({ canvas: null, canvasContext: ctx, viewport }).promise;
    const pixel = Array.from(ctx.getImageData(20,280,1,1).data);
    const embedded = await extractPdfText(source, { language: 'eng' });
    let bitmapRendered = false;
    const forced = await extractPdfText(source, { language:'eng', forceOcr:true, createOcrWorker: async () => ({
      recognize: async image => { bitmapRendered ||= image.width > 100 && image.height > 100; return { data: { text: 'synthetic OCR callback' } }; },
      terminate: async () => {},
    }) });
    const extracted = await PDFDocument.create();
    extracted.addPage((await extracted.copyPages(merged,[2]))[0]);
    const extractedDoc = await engine.getDocument({ data: await extracted.save() }).promise;
    let corruptRejected = false;
    try { await engine.getDocument({ data: new Uint8Array([1,2,3]) }).promise; } catch { corruptRejected = true; }
    let remoteRejected = false;
    try { engine.getDocument({ url:'https://example.invalid/test.pdf' }); } catch { remoteRejected = true; }
    const response = { mergedPages:source.numPages, extractedPages:extractedDoc.numPages, embeddedText:embedded.text, forcedOcrPages:forced.ocrPages, bitmapRendered,pixel,corruptRejected,remoteRejected };
    await source.loadingTask.destroy(); await extractedDoc.loadingTask.destroy();
    return response;
  });
  assert.equal(result.mergedPages,3); assert.equal(result.extractedPages,1);
  assert.match(result.embeddedText,/First page 1 example searchable text/);
  assert.match(result.embeddedText,/Second page 1 example searchable text/);
  assert.equal(result.forcedOcrPages,3); assert.equal(result.bitmapRendered,true);
  assert.deepEqual(result.pixel,[255,0,0,255]); assert.equal(result.corruptRejected,true);
  assert.equal(result.remoteRejected,true);
  assert.ok(requests.some(r=>r.endsWith('/pdf.worker.min.mjs')), 'The actual worker was fetched');
  assert.ok(requests.every(r=>r.startsWith(base)), 'No foreign asset requests');
  assert.deepEqual(errors,[]);
  console.log('Real browser PDF render, worker, merge/extract, embedded text, OCR bitmap path, malformed input and URL guards PASS.');
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
}
