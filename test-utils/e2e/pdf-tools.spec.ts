import { test, expect } from '@playwright/test';
import { createMockPdf, getPdfPageCount, extractPdfText, getPdfMetadata } from './e2e-helpers';
import fs from 'fs';

test.describe('PDF Utilities E2E Tests', () => {
  test('extracts specific pages from PDF and validates metadata', async ({ page }) => {
    page.on('console', msg => console.log('BROWSER LOG:', msg.text()));
    page.on('pageerror', err => console.error('BROWSER ERROR:', err.message));

    await page.addInitScript(() => {
      (window as any).PDFLib = {
        PDFDocument: {
          create: async () => {
            let copiedIndices: number[] = [];
            return {
              copyPages: async (inputDoc: any, indices: number[]) => {
                copiedIndices = indices;
                return indices.map(() => ({}));
              },
              addPage: () => ({}),
              save: async () => {
                let pdf = `%PDF-1.4\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n`;
                let kids = ''; let pageObjs = '';
                for (let i = 0; i < copiedIndices.length; i++) {
                  kids += `${3 + i * 2} 0 R `;
                  pageObjs += `${3 + i * 2} 0 obj\n<< /Type /Page /Parent 2 0 R /Contents ${4 + i * 2} 0 R >>\nendobj\n`;
                  const stream = `BT /F1 12 Tf 50 700 Td (E2EDoc Page ${copiedIndices[i] + 1}) Tj ET`;
                  pageObjs += `${4 + i * 2} 0 obj\n<< /Length ${stream.length} >>\nstream\n${stream}\nendstream\nendobj\n`;
                }
                pdf += `2 0 obj\n<< /Type /Pages /Kids [ ${kids} ] /Count ${copiedIndices.length} >>\nendobj\n`;
                pdf += pageObjs;
                pdf += `xref\n0 ${3 + copiedIndices.length * 2}\ntrailer\n<< /Size ${3 + copiedIndices.length * 2} /Root 1 0 R /Info 99 0 R >>\n`;
                pdf += `99 0 obj\n<< /Title (Test Document) /Creator (ToolVines E2E Mock) /Producer (ToolVines) >>\nendobj\n%%EOF`;
                return new TextEncoder().encode(pdf);
              }
            };
          },
          load: async (bytes: any) => {
            return {
              getPageCount: () => 3,
              copyPages: async (doc: any, indices: number[]) => indices.map(() => ({})),
              addPage: () => ({}),
              save: async () => new Uint8Array([37, 80, 68, 70, 45, 49, 46, 52])
            };
          }
        }
      };
    });

    await page.goto('/tools/pdf-page-extractor');

    // Wait for the dropzone to be interactive and hydrated
    const dropzone = page.locator('div[role="button"]:has-text("Upload")').first();
    await expect(dropzone).toBeVisible();
    await expect(page.locator('body')).toHaveAttribute('data-hydrated', 'true', { timeout: 20000 });

    // 1. Generate a valid 3-page mock PDF containing searchable strings
    const pdfBuffer = createMockPdf(3, 'E2EDoc');

    // 2. Upload file to page input
    const fileInput = page.locator('input[type="file"]').first();
    await fileInput.setInputFiles({
      name: 'input.pdf',
      mimeType: 'application/pdf',
      buffer: pdfBuffer,
    });

    // 3. Wait for preview elements or inputs to resolve
    const rangeInput = page.locator('input[placeholder*="range"], input[placeholder*="1-"], textarea[placeholder*="1-"], input[id*="range"], input[id*="selection"]');
    await expect(rangeInput.first()).toBeVisible({ timeout: 10000 });

    // 4. Enter pages 1 and 3 in the range selector
    await rangeInput.first().fill('1,3');

    // 5. Locate the action button (e.g. "Extract Pages")
    const extractBtn = page.locator('button:has-text("Extract"), button:has-text("Download")');
    await expect(extractBtn.first()).toBeVisible();

    // 6. Click action to start processing
    await extractBtn.first().click();

    // 7. Locate the manual download button
    const downloadBtn = page.locator('button:has-text("Download PDF")');
    await expect(downloadBtn.first()).toBeVisible({ timeout: 10000 });

    // 8. Intercept download
    const downloadPromise = page.waitForEvent('download');
    await downloadBtn.first().click();
    const download = await downloadPromise;

    // 7. Save down the file and assert details
    const path = await download.path();
    expect(path).not.toBeNull();

    if (path) {
      // Read file into Buffer
      const outputBuffer = fs.readFileSync(path);

      // Verify page count is exactly 2 (pages 1 and 3 extracted)
      const pageCount = getPdfPageCount(outputBuffer);
      expect(pageCount).toBe(2);

      // Verify metadata creator is correct
      const meta = getPdfMetadata(outputBuffer);
      expect(meta.Creator).toContain('ToolVines');

      // Verify textual contents are present
      const text = extractPdfText(outputBuffer);
      const joinedText = text.join(' ');
      expect(joinedText).toContain('E2EDoc Page 1');
      expect(joinedText).toContain('E2EDoc Page 3');
      expect(joinedText).not.toContain('E2EDoc Page 2');
    }
  });
});
