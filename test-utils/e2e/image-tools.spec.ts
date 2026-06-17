import { test, expect } from '@playwright/test';
import { MOCK_PNG_BUFFER } from './e2e-helpers';

test.describe('Image Processing Tools E2E', () => {
  test('uploads, processes, and downloads converted image in JpgPngConverter', async ({ page }) => {
    page.on('console', msg => console.log('BROWSER LOG:', msg.text()));
    page.on('pageerror', err => console.error('BROWSER ERROR:', err.message));

    await page.goto('/tools/jpg-png-converter');

    // Wait for the dropzone to be interactive and hydrated
    const dropzone = page.locator('div[role="button"]:has-text("Drop")');
    await expect(dropzone).toBeVisible();
    await expect(page.locator('body')).toHaveAttribute('data-hydrated', 'true', { timeout: 10000 });

    // 1. Upload mock PNG image
    const fileInput = page.locator('input[type="file"]');
    await fileInput.setInputFiles({
      name: 'test.png',
      mimeType: 'image/png',
      buffer: MOCK_PNG_BUFFER,
    });

    // 2. Wait for file list and settings to appear
    const convertBtn = page.locator('button:has-text("Convert Files")');
    await expect(convertBtn).toBeVisible({ timeout: 10000 });

    // 3. Take a screenshot of the upload list for visual regression comparison
    const mainSection = page.getByTestId('main-content');
    await expect(mainSection).toHaveScreenshot('image-upload-state.png', {
      maxDiffPixelRatio: 0.10, // Allow anti-aliasing variations
    });

    // 4. Click the Convert Files action button
    await convertBtn.click();

    // 5. Wait for the converted download/result action button to become visible
    const downloadBtn = page.locator('button:has-text("Download Output"), button:has-text("Download ZIP"), button:has-text("Download Selected")');
    await expect(downloadBtn.first()).toBeVisible({ timeout: 10000 });

    // 6. Intercept and capture the downloaded file
    const downloadPromise = page.waitForEvent('download');
    await downloadBtn.first().click();
    const download = await downloadPromise;

    // 6. Assert download properties
    const filename = download.suggestedFilename();
    expect(filename.toLowerCase()).toContain('.jpg');
  });
});
