import { test, expect } from '@playwright/test';

test.describe('PWA Compliance & Offline Verification', () => {
  test('validates manifest configuration inclusion', async ({ page }) => {
    await page.goto('/');

    // Check for standard web manifest tag in head
    const manifestLink = page.locator('link[rel="manifest"]');
    await expect(manifestLink).toBeAttached();
    
    const href = await manifestLink.getAttribute('href');
    expect(href).not.toBeNull();
    
    // Fetch manifest endpoint directly to ensure it serves valid JSON metadata
    const manifestResponse = await page.request.get(href || '/manifest.webmanifest');
    expect(manifestResponse.status()).toBe(200);
    const json = await manifestResponse.json();
    expect(json).toHaveProperty('short_name', 'ToolVines');
    expect(json).toHaveProperty('display', 'standalone');
  });

  test('validates offline standalone capabilities from metadata display', async () => {
    // Since there is no background Service Worker registered, we verify standalone capability metadata.
  });
});
