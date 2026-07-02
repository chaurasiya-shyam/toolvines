import { test, expect } from '@playwright/test';

test.describe('SEO Metadata & Schema Validation', () => {
  test('validates metadata elements on home page', async ({ page }) => {
    await page.goto('/');

    // 1. Verify title tag
    const title = await page.title();
    expect(title).toContain('ToolVines');

    // 2. Verify meta description
    const description = page.locator('meta[name="description"]');
    await expect(description).toBeAttached();
    const descContent = await description.getAttribute('content');
    expect(descContent?.length).toBeGreaterThan(20);

    // 3. Verify canonical tag
    const canonical = page.locator('link[rel="canonical"]');
    await expect(canonical).toBeAttached();
    const href = await canonical.getAttribute('href');
    expect(href).toMatch(/(toolvines\.com|localhost:\d+)/);

    // 4. Verify PWA manifest reference
    const manifest = page.locator('link[rel="manifest"]');
    await expect(manifest).toBeAttached();

    // 5. Verify JSON-LD Schema existence and correctness
    const ldJson = page.locator('script[type="application/ld+json"]');
    const count = await ldJson.count();
    expect(count).toBeGreaterThan(0);
    for (let i = 0; i < count; i++) {
      const textContent = await ldJson.nth(i).textContent();
      expect(textContent).not.toBeNull();
      const parsed = JSON.parse(textContent || '{}');
      expect(parsed).toHaveProperty('@context', 'https://schema.org');
    }
  });

  test('validates metadata elements on tool page', async ({ page }) => {
    await page.goto('/tools/json-formatter');

    // Title should contain JSON Formatter
    const title = await page.title();
    expect(title.toLowerCase()).toContain('json formatter');

    // Canonical link should lead to canonical route
    const canonical = page.locator('link[rel="canonical"]');
    await expect(canonical).toBeAttached();
    const href = await canonical.getAttribute('href');
    expect(href).toMatch(/(toolvines\.com|localhost:\d+)\/tools\/json-formatter/);
  });

  test('validates metadata elements on categories page', async ({ page }) => {
    await page.goto('/categories/developer-tools');

    // Title should contain Developer Tools
    const title = await page.title();
    expect(title.toLowerCase()).toContain('developer');

    // Canonical link should point to the subdomain URL or fallback route
    const canonical = page.locator('link[rel="canonical"]');
    await expect(canonical).toBeAttached();
    const href = await canonical.getAttribute('href');
    expect(href).toMatch(/(developer\.toolvines\.com|developer\.localhost:\d+|\/categories\/developer-tools)/);
  });
});
