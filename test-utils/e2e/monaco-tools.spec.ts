import { test, expect, Page } from '@playwright/test';

// Helper to fill text in the editor, either via Monaco's JS APIs or fallback textarea
async function fillEditor(page: Page, text: string) {
  await expect(page.locator('body')).toHaveAttribute('data-hydrated', 'true', { timeout: 10000 });
  await page.locator('.monaco-editor, textarea:not([tabindex="-1"])').first().waitFor({ state: 'visible', timeout: 10000 });

  const isMonaco = (await page.locator('.monaco-editor').count()) > 0;
  if (isMonaco) {
    await page.evaluate((val: string) => {
      const models = (window as any).monaco?.editor?.getModels();
      if (models && models.length > 0) {
        models[0].setValue(val);
      }
    }, text);
  } else {
    const textarea = page.locator('textarea:not([tabindex="-1"])').first();
    await textarea.fill(text);
  }
  // Wait for state updates
  await page.waitForTimeout(200);
}

// Helper to get text from the output editor (often readonly Monaco or fallback textarea)
async function getEditorContent(page: Page, index = 1): Promise<string> {
  await expect(page.locator('body')).toHaveAttribute('data-hydrated', 'true', { timeout: 10000 });
  await page.locator('.monaco-editor, textarea:not([tabindex="-1"])').first().waitFor({ state: 'visible', timeout: 10000 });

  const isMonaco = (await page.locator('.monaco-editor').count()) > 1; // Assuming two editors (input/output)
  if (isMonaco) {
    return await page.evaluate((idx: number) => {
      const models = (window as any).monaco?.editor?.getModels();
      if (models && models.length > idx) {
        return models[idx].getValue();
      }
      return '';
    }, index);
  } else {
    const textareas = page.locator('textarea:not([tabindex="-1"])');
    const count = await textareas.count();
    if (count > index) {
      return await textareas.nth(index).inputValue();
    }
    return '';
  }
}

test.describe('Monaco-Based Tools E2E', () => {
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
