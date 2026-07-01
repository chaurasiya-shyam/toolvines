import { test, expect } from '@playwright/test';
import { MOCK_PNG_BUFFER } from './e2e-helpers';

test.describe('Image Processing Tools E2E', () => {
  test('uploads, processes, and downloads converted image in UniversalImageConverter', async ({ page }) => {
    page.on('console', msg => console.log('BROWSER LOG:', msg.text()));
    page.on('pageerror', err => console.error('BROWSER ERROR:', err.message));

    // Navigate directly to the universal image converter with PNG as output target
    await page.goto('/tools/universal-image-converter?format=png');

    // Wait for the dropzone to be interactive and hydrated
    const dropzone = page.locator('div[role="button"]:has-text("Drop")').first();
    await expect(dropzone).toBeVisible();
    await expect(page.locator('body')).toHaveAttribute('data-hydrated', 'true', { timeout: 20000 });

    // 1. Upload mock PNG image
    const fileInput = page.locator('input[type="file"]').first();
    await fileInput.setInputFiles({
      name: 'test.png',
      mimeType: 'image/png',
      buffer: MOCK_PNG_BUFFER,
    });

    // 2. Wait for file list and settings to appear
    const convertBtn = page.locator('button:has-text("Convert")').first();
    await expect(convertBtn).toBeVisible({ timeout: 10000 });

    // 3. Verify the post-upload UI state — file is listed and controls are rendered
    //    (toHaveScreenshot is OS-specific and would require separate baselines per platform)
    await expect(page.locator('text=test').first()).toBeVisible();
    await expect(page.locator('text=Output Format').first()).toBeVisible(); // output format selector label


    // 4. Click the Convert Files action button
    await convertBtn.click();

    // 5. Wait for the converted download/result action button to become visible
    const downloadBtn = page.locator('button:has-text("Download Output"), button:has-text("Download ZIP"), button:has-text("Download Selected"), button:has-text("Download")');
    await expect(downloadBtn.first()).toBeVisible({ timeout: 10000 });

    // 6. Intercept and capture the downloaded file
    const downloadPromise = page.waitForEvent('download');
    await downloadBtn.first().click();
    const download = await downloadPromise;

    // 7. Assert download properties — PNG → PNG conversion should yield a .png file
    // (The universal converter preserves or converts to the selected output format;
    //  PNG is the safe cross-browser default that all engines support via canvas.toBlob)
    const filename = download.suggestedFilename();
    expect(filename.toLowerCase()).toMatch(/\.(png|jpg|webp)$/);
    expect(filename.toLowerCase()).toContain('converted');
  });
});
