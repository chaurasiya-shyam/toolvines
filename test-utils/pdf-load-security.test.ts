import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, it } from 'vitest';

it('loads every PDF.js document with evaluation explicitly disabled', () => {
  let loadCount = 0;
  const scan = (dir: string) => {
    for (const item of readdirSync(dir, { withFileTypes: true })) {
      const path = resolve(dir, item.name);
      if (item.isDirectory()) scan(path);
      else if (/\.tsx?$/.test(item.name) && !item.name.includes('.test.')) {
        const source = readFileSync(path, 'utf8');
        for (const match of source.matchAll(/pdfjs\.getDocument\(([^\n]*)/g)) {
          expect(match[1], path).toMatch(/isEvalSupported:\s*false/);
          loadCount++;
        }
      }
    }
  };
  scan(resolve(process.cwd(), 'components'));
  expect(loadCount).toBeGreaterThanOrEqual(13);
});
