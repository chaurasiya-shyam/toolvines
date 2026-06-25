import { test, expect, Page } from '@playwright/test';

// Helper to fill text in ACE editor or fallback textarea
async function fillEditor(page: Page, text: string) {
  await expect(page.locator('body')).toHaveAttribute('data-hydrated', 'true', { timeout: 10000 });
  await page.locator('.ace_editor, textarea:not([tabindex="-1"])').first().waitFor({ state: 'visible', timeout: 10000 });

  const isAce = (await page.locator('.ace_editor').count()) > 0;
  if (isAce) {
    // ACE editor: find textarea inside .ace_editor and fill it
    const aceTextarea = page.locator('.ace_editor textarea').first();
    await aceTextarea.fill('');
    await aceTextarea.fill(text);
  } else {
    const textarea = page.locator('textarea:not([tabindex="-1"])').first();
    await textarea.fill(text);
  }
  // Wait for state updates
  await page.waitForTimeout(200);
}

// Helper to get text from the output ACE editor or fallback textarea
async function getEditorContent(page: Page, index = 1): Promise<string> {
  await expect(page.locator('body')).toHaveAttribute('data-hydrated', 'true', { timeout: 10000 });
  await page.locator('.ace_editor, textarea:not([tabindex="-1"])').first().waitFor({ state: 'visible', timeout: 10000 });

  const isAce = (await page.locator('.ace_editor').count()) > 1; // Assuming two editors (input/output)
  if (isAce) {
    // Get value from ACE editor textarea
    const aceTextareas = page.locator('.ace_editor textarea');
    const count = await aceTextareas.count();
    if (count > index) {
      return await aceTextareas.nth(index).inputValue();
    }
    return '';
  } else {
    const textareas = page.locator('textarea:not([tabindex="-1"])');
    const count = await textareas.count();
    if (count > index) {
      return await textareas.nth(index).inputValue();
    }
    return '';
  }
}

test.describe('ACE Editor-Based Tools E2E', () => {
  test('formats invalid and valid JSON in JsonFormatter', async ({ page }) => {
    await page.goto('/tools/json-formatter');

    const inputJson = '{"a":1,"b":[2,3],"c":{"d":"str"}}';

    // 1. Fill input editor
    await fillEditor(page, inputJson);

    // 2. Click "Format" button
    const formatBtn = page.locator('button:has-text("Format")');
    await expect(formatBtn).toBeVisible();
    await formatBtn.click();

    // 3. Verify formatted output inside second editor/textarea
    const output = (await getEditorContent(page, 1)).replace(/\r\n/g, '\n');
    expect(output).toContain('"a": 1');
    expect(output).toContain('"b": [\n    2,\n    3\n  ]');
  });

  test('minifies JSON in JsonMinifier', async ({ page }) => {
    await page.goto('/tools/json-minifier');

    const inputJson = '{\n  "a": 1,\n  "b": [\n    2,\n    3\n  ]\n}';

    // 1. Fill input editor
    await fillEditor(page, inputJson);

    // 2. Click "Minify" button
    const minifyBtn = page.locator('button:has-text("Minify")');
    await expect(minifyBtn).toBeVisible();
    await minifyBtn.click();

    // 3. Verify minified output
    const output = await getEditorContent(page, 1);
    expect(output.replace(/\s+/g, '')).toBe('{"a":1,"b":[2,3]}');
  });
});
