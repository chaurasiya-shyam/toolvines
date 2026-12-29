// Reproduce all distributed PDF assets from one lockfile-pinned npm package.
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const pdfRoot = dirname(require.resolve('pdfjs-dist/package.json'));
const version = JSON.parse(readFileSync(resolve(pdfRoot, 'package.json'), 'utf8')).version;
const expectedVersion = '6.5.438';
if (version !== expectedVersion) throw new Error(`Expected PDF.js ${expectedVersion}, found ${version}`);
const destination = resolve(root, 'public', 'libs', `pdfjs-${version}`);
rmSync(destination, { recursive: true, force: true });
mkdirSync(destination, { recursive: true });
for (const file of ['pdf.min.mjs', 'pdf.worker.min.mjs']) {
  cpSync(resolve(pdfRoot, 'legacy', 'build', file), resolve(destination, file));
}
for (const asset of ['LICENSE', 'cmaps', 'iccs', 'standard_fonts', 'wasm']) {
  const source = resolve(pdfRoot, asset);
  if (!existsSync(source)) throw new Error(`PDF resource missing: ${asset}`);
  cpSync(source, resolve(destination, asset), { recursive: true });
}
console.log(`Prepared local PDF.js ${version} renderer, worker, fonts, CMaps, ICC profiles, WASM and license notices.`);
