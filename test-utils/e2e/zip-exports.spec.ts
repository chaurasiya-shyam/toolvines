import { test, expect } from '@playwright/test';
import { createMockPdf, unzipBuffer } from './e2e-helpers';
import fs from 'fs';

test.describe('ZIP Archive Exports E2E Tests', () => {
  test('converts PDF pages to images and validates ZIP contents', async ({ page }) => {
    await page.addInitScript(() => {
      const mockPage = {
        getViewport: () => ({ width: 100, height: 100 }),
        render: ({ canvasContext }: any) => {
          canvasContext.fillStyle = 'red';
          canvasContext.fillRect(0, 0, 100, 100);
          return { promise: Promise.resolve() };
        }
      };
      const mockDoc = {
        numPages: 2,
        getPage: async () => mockPage
      };
      (window as any).pdfjsLib = {
        GlobalWorkerOptions: { workerSrc: '' },
        getDocument: () => ({
          promise: Promise.resolve(mockDoc)
        })
      };
    });

    await page.goto('/tools/pdf-to-images');

    // Wait for the dropzone to be interactive and hydrated
    const dropzone = page.locator('div[role="button"]:has-text("Drop")').first();
    await expect(dropzone).toBeVisible();
    await expect(page.locator('body')).toHaveAttribute('data-hydrated', 'true', { timeout: 10000 });

    // 1. Generate a valid 2-page mock PDF
    const pdfBuffer = createMockPdf(2, 'ZipTest');

    // 2. Upload file
    const fileInput = page.locator('input[type="file"]').first();
    await fileInput.setInputFiles({
      name: 'archive-input.pdf',
      mimeType: 'application/pdf',
      buffer: pdfBuffer,
    });

    // 3. Wait for preview layout list items
    const convertBtn = page.locator('button:has-text("Convert"), button:has-text("Download")');
    await expect(convertBtn.first()).toBeVisible({ timeout: 10000 });

    // 4. Click action to start processing
    await convertBtn.first().click();

    // 5. Locate the manual download button
    const downloadBtn = page.locator('button:has-text("Download ZIP")');
    await expect(downloadBtn.first()).toBeVisible({ timeout: 10000 });

    // 6. Intercept the download
    const downloadPromise = page.waitForEvent('download');
    await downloadBtn.first().click();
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
      expect(fileNames.length).toBeGreaterThanOrEqual(2);

      // Check filenames match expected image extensions
      fileNames.forEach((name) => {
        expect(name.toLowerCase()).toMatch(/\.(png|jpe?g|webp)$/);
        expect(files[name].size).toBeGreaterThan(0);
      });
    }
  });
});
