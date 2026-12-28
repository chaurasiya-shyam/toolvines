import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test, expect, type Page } from '@playwright/test';

/**
 * Opens every public tool page in a real browser and checks the basics a visitor
 * notices first: the page doesn't crash, no error card shows, and the tool never
 * prints "NaN", "Infinity" or "[object Object]", even after its number fields are emptied or
 * set to 0, after typing in its text boxes and after its Clear / Reset buttons.
 * One test per tool so a failure names the tool.
 */
const tools = JSON.parse(
  readFileSync(join(__dirname, '../../lib/catalog/generated/light-tools.json'), 'utf8'),
) as Array<{ id: string; name: string }>;

const BROKEN_TEXT = /\bNaN\b|\bInfinity\b|\[object Object\]/;

async function brokenText(page: Page) {
  const text = await page.locator('main').first().innerText().catch(() => '');
  const match = text.match(BROKEN_TEXT);
  if (!match) return null;
  const at = match.index ?? 0;
  return text.slice(Math.max(0, at - 60), at + 40).replace(/\s+/g, ' ');
}

test.describe('Every tool page', () => {
  // A sweep of ~300 pages: one browser is enough, and a real failure should not be retried away.
  test.describe.configure({ retries: 0 });
  test.skip(({ browserName }) => browserName !== 'chromium', 'Chromium only');

  // The most visited landing pages that open a tool with a preset.
  const intentPages = [
    '/temperature-converter',
    '/resize-passport-photo',
    '/resize-pan-photo',
    '/resize-ssc-photo',
    '/resize-signature-for-ssc',
    '/compress-signature-to-20kb',
    '/compress-image-to/100kb',
    '/resize-image-to/50kb',
    '/compress-jpg-to/200kb',
  ];
  const pages = [...tools.map((tool) => `/tools/${tool.id}`), ...intentPages];

  for (const path of pages) {
    test(`${path} renders and keeps working with empty or zero numbers`, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));

      const response = await page.goto(path, { waitUntil: 'domcontentloaded' });
      expect(response?.status(), 'page status').toBeLessThan(400);
      await expect(page.locator('h1').first()).toBeVisible();
      await expect(page.locator('body')).toHaveAttribute('data-hydrated', 'true', { timeout: 20000 });
      await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {});

      await expect(page.getByText('Something went wrong'), 'error card').toHaveCount(0);
      expect(await brokenText(page), 'text on first load').toBeNull();

      const numbers = page.locator('main input[type="number"]:visible:not([disabled]):not([readonly])');
      const count = Math.min(await numbers.count(), 12);
      for (const value of ['', '0']) {
        for (let index = 0; index < count; index += 1) {
          await numbers.nth(index).fill(value, { timeout: 2000 }).catch(() => {});
        }
        await page.waitForTimeout(150);
        await expect(page.getByText('Something went wrong'), `error card after numbers set to "${value}"`).toHaveCount(0);
        expect(await brokenText(page), `text after numbers set to "${value}"`).toBeNull();
      }

      // Type into the text boxes, then press the tool's own Clear / Reset / Start over buttons.
      const boxes = page.locator('main textarea:visible:not([disabled]):not([readonly])');
      const boxCount = Math.min(await boxes.count(), 4);
      for (let index = 0; index < boxCount; index += 1) {
        await boxes.nth(index).fill('Hello ToolVines 123\nsecond line', { timeout: 2000 }).catch(() => {});
      }
      await page.waitForTimeout(150);
      expect(await brokenText(page), 'text after typing').toBeNull();
      const resets = page.locator('main button:visible:not([disabled])').filter({ hasText: /^\s*(clear|clear all|reset|start over)\s*$/i });
      const resetCount = Math.min(await resets.count(), 3);
      for (let index = 0; index < resetCount; index += 1) {
        await resets.nth(index).click({ timeout: 2000 }).catch(() => {});
      }
      await page.waitForTimeout(150);
      await expect(page.getByText('Something went wrong'), 'error card after Clear / Reset').toHaveCount(0);
      expect(await brokenText(page), 'text after Clear / Reset').toBeNull();

      expect(errors, 'uncaught page errors').toEqual([]);
    });
  }
});
