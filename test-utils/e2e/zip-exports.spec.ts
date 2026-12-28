import { test, expect } from '@playwright/test';
import { unzipBuffer } from './e2e-helpers';
import { createRequire } from 'node:module';
import fs from 'fs';

test.describe('ZIP Archive Exports E2E Tests', () => {
  test('converts PDF pages to images and validates ZIP contents', async ({ page }) => {
    await page.goto('/tools/pdf-to-images');

    // Wait for the dropzone to be interactive and hydrated
    const dropzone = page.locator('div[role="button"]:has-text("Drop")').first();
    await expect(dropzone).toBeVisible();
    await expect(page.locator('body')).toHaveAttribute('data-hydrated', 'true', { timeout: 20000 });

    // Use a well-formed two-page PDF with actual font resources and xref.
    const { PDFDocument, StandardFonts } = createRequire(process.cwd() + '/package.json')('./public/libs/pdf/pdf-lib.min.js');
    const inputPdf = await PDFDocument.create();
    const font = await inputPdf.embedFont(StandardFonts.Helvetica);
    for (let i = 0; i < 2; i++) {
      const sheet = inputPdf.addPage([300, 300]);
      sheet.drawText(`Zip test page ${i + 1}`, { x: 12, y: 260, font, size: 12 });
    }
    const pdfBuffer = Buffer.from(await inputPdf.save());

    // Hold the real renderer module while the uploaded file's UI appears.
    // Metadata readiness, rather than browser speed, must control Convert.
    let releaseRenderer = () => {};
    const rendererGate = new Promise<void>(resolve => { releaseRenderer = resolve; });
    await page.route('**/libs/pdfjs-*/pdf.min.mjs', async route => {
      await rendererGate;
      await route.continue();
    });

    // 2. Upload file
    const fileInput = page.locator('input[type="file"]').first();
    await fileInput.setInputFiles({
      name: 'archive-input.pdf',
      mimeType: 'application/pdf',
      buffer: pdfBuffer,
    });

    // 3. The button is visible but must not act with an empty page range.
    const convertBtn = page.getByRole('button', { name: 'Convert to Images', exact: true });
    try {
      await expect(convertBtn).toBeVisible({ timeout: 10000 });
      await expect(convertBtn).toBeDisabled();
      await expect(page.getByRole('button', { name: 'Preview PDF Pages' })).toBeDisabled();
    } finally {
      releaseRenderer();
    }

    // 4. Wait for page metadata and then start processing.
    await expect(page.getByRole('textbox', { name: 'Page Ranges' })).toHaveValue('1-2', { timeout: 15000 });
    await expect(convertBtn).toBeEnabled();
    await convertBtn.click();

    // 5. Locate the manual download button
    const downloadBtn = page.getByRole('button', { name: 'Download ZIP', exact: true });
    await expect(downloadBtn).toBeVisible({ timeout: 10000 });

    // 6. Intercept the download
    const downloadPromise = page.waitForEvent('download');
    await downloadBtn.click();
    const download = await downloadPromise;

    // 5. Read downloaded file path
    const path = await download.path();
    expect(path).not.toBeNull();

    if (path) {
      const outputBuffer = fs.readFileSync(path);

      // Decompress downloaded ZIP using jszip helper
      const files = await unzipBuffer(outputBuffer);
      const fileNames = Object.keys(files);

      // Assert at least 2 image files exist (corresponding to pages 1 and 2)
      expect(fileNames.sort()).toEqual(['page-1.png', 'page-2.png']);

      // Check filenames match expected image extensions
      fileNames.forEach((name) => {
        expect(name.toLowerCase()).toMatch(/\.(png|jpe?g|webp)$/);
        expect(files[name].size).toBeGreaterThan(0);
      });
    }
  });
});
