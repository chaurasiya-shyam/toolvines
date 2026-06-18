import { test, expect } from '@playwright/test';

test.describe('ToolVines Core E2E Tests', () => {
  test('home page loads and displays title', async ({ page }) => {
    await page.goto('/');
    const title = await page.title();
    expect(title).toContain('ToolVines');
  });

  test('navigates to categories page and loads category', async ({ page }) => {
    await page.goto('/categories/image-tools');
    const heading = page.locator('h1').first();
    await expect(heading).toBeVisible();
  });

  test('loads a specific tool page', async ({ page }) => {
    await page.goto('/tools/image-resizer');
    const title = page.locator('h1').first();
    await expect(title).toBeVisible();
  });

  test('responsive viewport checks', async ({ page }) => {
    // Test on mobile layout
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/tools/json-formatter');
    
    // Test on desktop layout
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/tools/json-formatter');
  });
});
