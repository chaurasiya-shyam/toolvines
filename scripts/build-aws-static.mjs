import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, renameSync, rmSync } from 'node:fs';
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

// 3. Build AWS Lambda Hono API bundle (including live blog SSR stylesheet manifest from out/blog.html)
if (runNode(resolve(repoRoot, 'services', 'api', 'build.mjs')) !== 0) {
  process.exit(1);
}

console.log('AWS static export (out/), Lambda bundle (services/api/dist/index.mjs), and KVS map ready.');
