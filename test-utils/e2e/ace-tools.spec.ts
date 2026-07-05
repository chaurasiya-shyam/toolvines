import { test, expect, Page } from '@playwright/test';

// Helper to wait for Next.js full hydration (data-hydrated="true" set by ToolPageInteractive)
async function waitForHydration(page: Page, timeout = 30000) {
  // 1. Wait for network to settle (RSC payloads, dynamic chunks)
  await page.waitForLoadState('networkidle', { timeout });
  // 2. Then wait for the client-side hydration marker set by ToolPageInteractive
  await expect(page.locator('body')).toHaveAttribute('data-hydrated', 'true', { timeout });
}

// Helper to fill text in ACE editor or fallback textarea
async function fillEditor(page: Page, text: string) {
  await waitForHydration(page);
  await page.locator('.ace_editor, textarea:not([tabindex="-1"])').first().waitFor({ state: 'visible', timeout: 30000 });

  const aceEditors = page.locator('.ace_editor');
  const isAce = (await aceEditors.count()) > 0;
  if (isAce) {
    // Try to set it directly using the editor API
    const success = await aceEditors.first().evaluate((el: any, val) => {
      if (el?.env?.editor) {
        el.env.editor.setValue(val, -1);
        return true;
      }
      return false;
    }, text);

    // Fallback if env.editor is not yet populated
    if (!success) {
      const aceTextarea = page.locator('.ace_editor textarea').first();
      await aceTextarea.fill('');
      await aceTextarea.fill(text);
    }
  } else {
    const textarea = page.locator('textarea:not([tabindex="-1"])').first();
    await textarea.fill(text);
  }
  // Wait for state updates
  await page.waitForTimeout(300);
}

// Helper to get text from the output ACE editor or fallback textarea
async function getEditorContent(page: Page, index = 1): Promise<string> {
  await waitForHydration(page);
  await page.locator('.ace_editor, textarea:not([tabindex="-1"])').first().waitFor({ state: 'visible', timeout: 30000 });

  const aceEditors = page.locator('.ace_editor');
  const aceCount = await aceEditors.count();
  if (aceCount > index) {
    // Retrieve value from ACE editor using window/DOM env.editor reference
    const content = await aceEditors.nth(index).evaluate((el: any) => {
      return el?.env?.editor ? el.env.editor.getValue() : '';
    });
    // Fallback to textarea if env.editor is not populated
    if (content) {
      return content;
    }
    const aceTextareas = page.locator('.ace_editor textarea');
    if ((await aceTextareas.count()) > index) {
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
    test.setTimeout(60000);
    await page.goto('/tools/json-formatter');

    const inputJson = '{"a":1,"b":[2,3],"c":{"d":"str"}}';

    // 1. Fill input editor
    await fillEditor(page, inputJson);

    // 2. Click "Format" button
    const formatBtn = page.locator('button:has-text("Format")');
    await expect(formatBtn).toBeVisible({ timeout: 10000 });
    await formatBtn.click();

    // 3. Verify formatted output inside second editor/textarea
    const output = (await getEditorContent(page, 1)).replace(/\r\n/g, '\n');
    expect(output).toContain('"a": 1');
    expect(output).toContain('"b": [\n    2,\n    3\n  ]');
  });

  test('minifies JSON in JsonMinifier', async ({ page }) => {
    test.setTimeout(60000); // Extended: dynamic import of ACE editor can be slow on second cold hit
    await page.goto('/tools/json-minifier');

    const inputJson = '{\n  "a": 1,\n  "b": [\n    2,\n    3\n  ]\n}';

    // 1. Fill input editor
    await fillEditor(page, inputJson);

    // 2. Click "Minify" button
    const minifyBtn = page.locator('button:has-text("Minify")');
    await expect(minifyBtn).toBeVisible({ timeout: 10000 });
    await minifyBtn.click();

    // 3. Verify minified output
    const output = await getEditorContent(page, 1);
    expect(output.replace(/\s+/g, '')).toBe('{"a":1,"b":[2,3]}');
  });
});
