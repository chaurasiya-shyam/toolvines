import { existsSync, readdirSync, readFileSync } from 'node:fs';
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

it('pins the matching version and uses one local renderer with active content disabled', () => {
  const loader = readFileSync(resolve(process.cwd(), 'lib/pdf/loader.ts'), 'utf8');
  const pkg = JSON.parse(readFileSync(resolve(process.cwd(), 'package.json'), 'utf8'));
  expect(loader).toContain(`PDF_JS_VERSION = '${pkg.dependencies['pdfjs-dist']}'`);
  expect(loader).toContain('enableScripting: false');
  expect(loader).toContain('enableXfa: false');
  expect(loader).toContain('pdf.worker.min.mjs');
  expect(existsSync(resolve(process.cwd(), 'public/libs/pdf/pdf.min.js'))).toBe(false);
  expect(existsSync(resolve(process.cwd(), 'public/libs/pdf/pdf.worker.min.js'))).toBe(false);
});
