import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, '..');
const parkDir = resolve(repoRoot, '.aws-build-parked');
const apiDir = resolve(repoRoot, 'app', 'api');
const parkedApiDir = resolve(parkDir, 'api');
const proxyFile = resolve(repoRoot, 'proxy.ts');
const parkedProxyFile = resolve(parkDir, 'proxy.ts');

const tscBin = resolve(repoRoot, 'node_modules', 'typescript', 'bin', 'tsc');
const tsxBin = resolve(repoRoot, 'node_modules', 'tsx', 'dist', 'cli.mjs');
const nextBin = resolve(repoRoot, 'node_modules', 'next', 'dist', 'bin', 'next');

function runNode(scriptPath, args = [], extraEnv = {}) {
  const result = spawnSync(process.execPath, [scriptPath, ...args], {
    cwd: repoRoot,
    stdio: 'inherit',
    shell: false,
    env: { ...process.env, ...extraEnv },
  });
  return result.status ?? 1;
}

function parkServerOnlyFiles() {
  mkdirSync(parkDir, { recursive: true });
  if (existsSync(apiDir) && !existsSync(parkedApiDir)) {
    renameSync(apiDir, parkedApiDir);
  }
  if (existsSync(proxyFile) && !existsSync(parkedProxyFile)) {
    renameSync(proxyFile, parkedProxyFile);
  }
}

function restoreServerOnlyFiles() {
  if (existsSync(parkedApiDir) && !existsSync(apiDir)) {
    renameSync(parkedApiDir, apiDir);
  }
  if (existsSync(parkedProxyFile) && !existsSync(proxyFile)) {
    renameSync(parkedProxyFile, proxyFile);
  }
  if (existsSync(parkDir)) {
    try {
      rmSync(parkDir, { recursive: true, force: true });
    } catch {
      // Leave cleanup if empty failed
    }
  }
}

// Prepare the same lockfile-pinned local PDF engine used by the Next build.
if (runNode(resolve(repoRoot, 'scripts', 'prepare-pdfjs.mjs')) !== 0) process.exit(1);

// 0. Strict TypeScript check with full repo (including app/api and proxy.ts) before static export
if (runNode(tscBin, ['--noEmit']) !== 0) {
  process.exit(1);
}

// 1. Refresh the small catalogue used by the browser, then the CloudFront KeyValueStore seed map
if (runNode(tsxBin, ['scripts/generate-catalog-index.ts']) !== 0) {
  process.exit(1);
}
if (runNode(tsxBin, ['scripts/generate-edge-maps.ts']) !== 0) {
  process.exit(1);
}

// 2. Export static site FIRST so services/api/build.mjs can embed current Tailwind CSS hashes into Lambda SSR blog renderer
let exportStatus = 1;
parkServerOnlyFiles();
try {
  exportStatus = runNode(nextBin, ['build', '--webpack'], {
    NEXT_OUTPUT_EXPORT: 'true',
  });
  // Retry once automatically if Next.js security advisory lookup triggers SecurityFatalError
  if (exportStatus !== 0) {
    console.warn('Retrying static next build once...');
    exportStatus = runNode(nextBin, ['build', '--webpack'], {
      NEXT_OUTPUT_EXPORT: 'true',
    });
  }
} finally {
  restoreServerOnlyFiles();
}

if (exportStatus !== 0) {
  process.exit(exportStatus);
}

// Static export must include the exact package-built assets, not a stale renderer.
for (const file of ['pdf.min.mjs', 'pdf.worker.min.mjs', 'LICENSE']) {
  const relative = `libs/pdfjs-6.5.438/${file}`;
  const from = resolve(repoRoot, 'public', relative);
  const to = resolve(repoRoot, 'out', relative);
  if (!existsSync(to) || !readFileSync(from).equals(readFileSync(to))) {
    console.error(`Static export PDF.js asset missing or changed: ${relative}`);
    process.exit(1);
  }
}

// One root layout serves both languages, so the exported Hindi page still says lang="en". Crawlers and
// screen readers read that before any script runs.
{
  const hindiPage = resolve(repoRoot, 'out', 'hi.html');
  const html = readFileSync(hindiPage, 'utf8');
  const fixed = html.replace(/<html lang="en"/, '<html lang="hi"');
  if (fixed === html) {
    console.error('Static export: could not set the page language of hi.html.');
    process.exit(1);
  }
  writeFileSync(hindiPage, fixed);
}

// ads.txt: write the real authorized-seller line once the AdSense publisher ID is configured
// (GitHub variable NEXT_PUBLIC_ADSENSE_CLIENT_ID = ca-pub-...). Until then the placeholder stays.
{
  const clientId = (process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID || '').trim();
  const match = clientId.match(/^ca-(pub-\d{10,20})$/);
  if (match) {
    writeFileSync(
      resolve(repoRoot, 'out', 'ads.txt'),
      `# ToolVines ads.txt - Authorized Digital Sellers\ngoogle.com, ${match[1]}, DIRECT, f08c47fec0942fa0\n`,
    );
    console.log(`ads.txt written for ${match[1]}.`);
  } else if (clientId) {
    console.warn('::warning::NEXT_PUBLIC_ADSENSE_CLIENT_ID is not a ca-pub-... ID; ads.txt keeps the placeholder.');
  }
}

// 3. Build AWS Lambda Hono API bundle (including live blog SSR stylesheet manifest from out/blog.html)
if (runNode(resolve(repoRoot, 'services', 'api', 'build.mjs')) !== 0) {
  process.exit(1);
}

console.log('AWS static export (out/), Lambda bundle (services/api/dist/index.mjs), and KVS map ready.');
