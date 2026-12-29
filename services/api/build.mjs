import { build } from 'esbuild';
import { existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, '..', '..');
const outfile = resolve(here, 'dist', 'index.mjs');

function extractBuiltBlogStylesheets() {
  const blogHtmlPath = resolve(repoRoot, 'out', 'blog.html');
  if (!existsSync(blogHtmlPath)) {
    return { stylesheets: [] };
  }
  const html = readFileSync(blogHtmlPath, 'utf8');
  const stylesheets = [];
  const regex = /<link[^>]+rel=["']stylesheet["'][^>]+href=["'](\/_next\/static\/css\/[^"']+\.css)["']/gi;
  let match;
  while ((match = regex.exec(html)) !== null) {
    if (match[1] && !stylesheets.includes(match[1])) {
      stylesheets.push(match[1]);
    }
  }
  return { stylesheets };
}

const blogAssets = extractBuiltBlogStylesheets();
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
    '__TV_BLOG_ASSETS__': JSON.stringify(blogAssets),
  },
});

const sizeKb = (statSync(outfile).size / 1024).toFixed(1);
console.log(
  `Built AWS Lambda API bundle: ${outfile} (${sizeKb} KB, blogStylesheets=${blogAssets.stylesheets.length})`,
);
