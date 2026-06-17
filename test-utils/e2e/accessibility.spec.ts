import { test, expect } from '@playwright/test';

test.describe('Real-Browser Accessibility Validation', () => {
  const routes = ['/', '/categories/developer-tools', '/tools/json-formatter'];

  routes.forEach((route) => {
    test(`verifies accessibility compliance on route: ${route}`, async ({ page }) => {
      await page.goto(route);

      // Perform accessibility evaluations inside the browser context
      const accessibilityReport = await page.evaluate(() => {
        const issues: string[] = [];

        // 1. Verify landmarks exist on page
        const main = document.querySelector('main');
        if (!main) {
          issues.push('Missing <main> content wrapper landmark.');
        }

        // 2. Check all buttons for accessible text or label attributes
        const buttons = Array.from(document.querySelectorAll('button'));
        buttons.forEach((btn, index) => {
          const hasText = btn.textContent?.trim().length;
          const hasAriaLabel = btn.getAttribute('aria-label')?.trim().length;
          const hasTitle = btn.getAttribute('title')?.trim().length;
          if (!hasText && !hasAriaLabel && !hasTitle) {
            issues.push(`Button at index ${index} is missing accessible text or label (aria-label/title).`);
          }
        });

        // 3. Check all text and text-like inputs for descriptive labels nearby
        const inputs = Array.from(document.querySelectorAll('input:not([type="hidden"]), select, textarea'));
        inputs.forEach((input, index) => {
          // Ignore inputs inside Monaco Editor containers (third-party DOM)
          if (input.closest('.monaco-editor')) {
            return;
          }

          // Ignore visually hidden inputs (like dropzone file input or hidden modals)
          const htmlInput = input as HTMLElement;
          if (htmlInput.offsetWidth === 0 && htmlInput.offsetHeight === 0) {
            return;
          }

          const id = input.getAttribute('id');
          let hasLabel = false;
          if (id) {
            const label = document.querySelector(`label[for="${id}"]`);
            if (label && label.textContent?.trim().length) {
              hasLabel = true;
            }
          }
          const parentLabel = input.closest('label');
          if (parentLabel && parentLabel.textContent?.trim().length) {
            hasLabel = true;
          }
          const ariaLabel = input.getAttribute('aria-label')?.trim().length;
          const placeholder = input.getAttribute('placeholder')?.trim().length;

          if (!hasLabel && !ariaLabel && !placeholder) {
            issues.push(
              `Input element (${input.tagName.toLowerCase()}) at index ${index} has no associated label, placeholder, or aria-label.`
            );
          }
        });

        // 4. Verify images have alt text
        const images = Array.from(document.querySelectorAll('img'));
        images.forEach((img, index) => {
          const alt = img.getAttribute('alt');
          if (alt === null) {
            issues.push(`Image at index ${index} (src: "${img.src}") is missing an "alt" attribute.`);
          }
        });

        return issues;
      });

      // Assert that there are zero accessibility failures
      expect(accessibilityReport).toEqual([]);
    });
  });
});
