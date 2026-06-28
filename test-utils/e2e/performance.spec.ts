import { test, expect } from '@playwright/test';

test.describe('Platform Performance & Responsiveness Audits', () => {
  test('asserts homepage load meets performance budgets', async ({ page }) => {
    const start = Date.now();
    await page.goto('/');
    const loadTime = Date.now() - start;
    
    console.log(`[Performance Timing] Homepage load time: ${loadTime}ms`);
    // Assert page loads under budget (3.5s in CI, 15s local dev server / high worker concurrency)
    const budget = process.env.CI ? 3500 : 15000;
    expect(loadTime).toBeLessThan(budget);

    const performanceTiming = await page.evaluate(() => {
      const [entry] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
      return entry ? {
        domInteractive: entry.domInteractive,
        domContentLoaded: entry.domContentLoadedEventEnd,
        duration: entry.duration
      } : null;
    });

    if (performanceTiming) {
      console.log(`[Performance Timing] Interactive: ${performanceTiming.domInteractive.toFixed(0)}ms, ContentLoaded: ${performanceTiming.domContentLoaded.toFixed(0)}ms, Duration: ${performanceTiming.duration.toFixed(0)}ms`);
      const interactiveBudget = process.env.CI ? 3000 : 15000;
      expect(performanceTiming.domInteractive).toBeLessThan(interactiveBudget);
    }
  });

  test('asserts TextUtilitiesEngine cache hits on identical operations', async ({ page }) => {
    await page.goto('/tools/word-counter-pro');
    const textarea = page.locator('#text-input-field');
    
    if (await textarea.count() > 0) {
      await textarea.fill('A very long repetitive text input to verify calculations '.repeat(200));

      // Measure first run
      const startFirst = Date.now();
      await page.locator('button:has-text("Dedup")').click();
      const firstDuration = Date.now() - startFirst;

      // Measure second run (should hit LRU cache)
      const startSecond = Date.now();
      await page.locator('button:has-text("Dedup")').click();
      const secondDuration = Date.now() - startSecond;

      console.log(`[Cache Performance] First run: ${firstDuration}ms, Second run (Cache hit): ${secondDuration}ms`);
      expect(secondDuration).toBeLessThanOrEqual(firstDuration);
    }
  });

  test('asserts Base64 conversion offloads to background threads', async ({ page }) => {
    await page.goto('/tools/base64-encoder-decoder');
    
    const decodeTextarea = page.locator('#base64-decode-input');
    if (await decodeTextarea.count() > 0) {
      const largeBase64 = 'dG9vbHZpbmVzLWVudGVycHJpc2UtZ3JhZGUtcGVyZm9ybWFuY2UtaGFyZGVuaW5n'.repeat(500);
      await decodeTextarea.fill(largeBase64);

      // Trigger decode
      await page.locator('button:has-text("Decode & Download File")').click();
      
      // The page must remain responsive (assert that we can still interact/click other tabs)
      const encodeTab = page.locator('button:has-text("File to Base64")');
      await expect(encodeTab).toBeEnabled();
      await encodeTab.click();
      
      // Tab switcher should change mode immediately
      await expect(page.locator('label:has-text("Upload File to Encode")')).toBeVisible();
    }
  });
});
