import { test, expect } from '@playwright/test';

test.describe('Responsive Layout Viewports', () => {
  const layouts = [
    { name: 'Mobile', width: 375, height: 667 },
    { name: 'Tablet', width: 768, height: 1024 },
    { name: 'Desktop', width: 1280, height: 800 },
  ];

  layouts.forEach(({ name, width, height }) => {
    test(`renders home page cleanly on ${name} (${width}x${height})`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.goto('/');

      // Verify that major landing container is visible and doesn't crash
      const main = page.getByTestId('main-content').first();
      await expect(main).toBeVisible();

      // Check header navbar presence
      const header = page.locator('header, nav');
      await expect(header.first()).toBeVisible();

      // Check footer visibility
      const footer = page.locator('footer');
      await expect(footer).toBeVisible();
    });

    test(`renders tool page layout on ${name} (${width}x${height})`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.goto('/tools/json-formatter');

      // Verify page headings and tool wrappers
      const heading = page.locator('h1').first();
      await expect(heading).toBeVisible();

      // Verify action buttons are responsive/visible
      const actionButton = page.locator('button:has-text("Format"), button:has-text("Minify"), button:has-text("Clear")');
      if (await actionButton.count() > 0) {
        await expect(actionButton.first()).toBeVisible();
      }
    });
  });
});
