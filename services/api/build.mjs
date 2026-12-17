import { build } from 'esbuild';
import { statSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, '..', '..');
const outfile = resolve(here, 'dist', 'index.mjs');

mkdirSync(dirname(outfile), { recursive: true });

await build({
  entryPoints: [resolve(here, 'src', 'lambda.ts')],
  outfile,
  bundle: true,
  minify: true,
  sourcemap: false,
  platform: 'node',
  target: 'node22',
  format: 'esm',
  mainFields: ['module', 'main'],
  banner: {
    js: "import { createRequire as __tvCreateRequire } from 'node:module'; const require = __tvCreateRequire(import.meta.url);",
  },
  alias: {
    '@': repoRoot,
  },
  define: {
    'process.env.NODE_ENV': '"production"',
  },
});

const sizeKb = (statSync(outfile).size / 1024).toFixed(1);
console.log(`Built AWS Lambda API bundle: ${outfile} (${sizeKb} KB)`);
