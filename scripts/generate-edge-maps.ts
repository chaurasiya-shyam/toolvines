import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { categories, tools } from '../lib/catalog/data';
import retiredTools from '../lib/catalog/retired-tools.json';

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, '..');
const outPath = resolve(repoRoot, 'infra', 'generated', 'kvs-seed.json');

const CATEGORY_SUBDOMAINS: Record<string, string> = {
  image: '/categories/image-tools',
  pdf: '/categories/pdf-tools',
  finance: '/categories/finance-calculators',
  developer: '/categories/developer-tools',
  space: '/categories/space-astronomy-tools',
};

const ALLOWED_TOOL_SUBDOMAINS = new Set(['image-resizer']);

type KvsEntry = { key: string; value: string };
const entries: KvsEntry[] = [];
const seen = new Set<string>();

function put(key: string, value: string) {
  if (seen.has(key)) return;
  seen.add(key);
  entries.push({ key, value });
}

// 1. Subdomain root rewrites: sub:<subdomain> -> /categories/<id> or /tools/<id>
for (const [sub, path] of Object.entries(CATEGORY_SUBDOMAINS)) {
  put(`sub:${sub}`, path);
}
for (const t of tools) {
  if (t.subdomainSlug && ALLOWED_TOOL_SUBDOMAINS.has(t.subdomainSlug)) {
    put(`sub:${t.subdomainSlug}`, `/tools/${t.id}`);
  }
}

// 2. Apex /tools/<id> & /categories/<id> -> canonical subdomain 301s (mirrors proxy.ts)
for (const t of tools) {
  if (t.subdomainSlug && ALLOWED_TOOL_SUBDOMAINS.has(t.subdomainSlug)) {
    put(`subredir:/tools/${t.id}`, t.subdomainSlug);
  }
}
for (const c of categories) {
  if (c.subdomain && c.subdomain in CATEGORY_SUBDOMAINS) {
    put(`subredir:/categories/${c.id}`, c.subdomain);
  }
}

// 3. Static 301 redirects (mirrors next.config.mjs redirects() — target relative to current host)
const STATIC_301_REDIRECTS: Array<[string, string]> = [
  ['/sitemap_index.xml', '/sitemap.xml'],
  ['/sitemap-index.xml', '/sitemap.xml'],
  ['/wp-sitemap.xml', '/sitemap.xml'],
  ['/tools/email-generator', '/tools/ai-email-writer'],
  // Merged or retired tools (shared with next.config.mjs)
  ...Object.entries(retiredTools).flatMap(([id, to]): Array<[string, string]> => [
    [`/tools/${id}`, to],
    [`/${id}`, to],
  ]),
  ['/tools/base64-decoder', '/tools/base64-encoder-decoder'],
  ['/base64-decoder', '/tools/base64-encoder-decoder'],
  ['/tools/pdf-highlighter', '/tools/pdf-signer'],
  ['/tools/pdf-redactor', '/categories/pdf-tools'],
  ['/tools/image-annotator', '/tools/annotate-image'],
  ['/tools/loan-emi-calculator', '/tools/emi-calculator'],
  ['/tools/space-explorations', '/categories/space-astronomy-tools'],
  ['/tools/gravity-simulator', '/categories/earth-simulation-tools'],
  ['/tools/calorie-deficit-calculator', '/tools/calorie-calculator'],
  ['/tools/tdee-calculator', '/tools/bmr-calculator'],
  ['/routes', '/tools'],
  ['/changelog', '/blog'],
  ['/blog/engineering-search-intent-alias-engine', '/blog'],
  ['/blog/raycast-tailwind-search-overlay-ux', '/blog'],
  ['/blog/optimizing-client-side-image-resizing', '/blog/how-to-resize-image-online-free'],
  ['/tools/video-editor', '/tools'],
  ['/tools/biodata-maker', '/tools'],
  ['/tools/resume-builder', '/tools'],
  ['/tools/ai-resume-builder', '/tools'],
  ['/categories/annotation-tools', '/tools/annotation-viewer'],
  ['/annotation-tools', '/tools/annotation-viewer'],
  ['/categories/video-tools', '/categories'],
  ['/categories/design-studio', '/categories'],
  ['/studio', '/tools'],
  ['/free-biodata-maker', '/tools'],
  ['/marriage-biodata-maker-free', '/tools'],
  ['/free-resume-builder', '/tools'],
  ['/trim-video-online-free', '/tools'],
  ['/crop-video-online', '/tools'],
  ['/video-to-mp3', '/tools'],
  ['/extract-audio-from-video', '/tools'],
];

for (const [src, dest] of STATIC_301_REDIRECTS) {
  put(`r301:${src}`, dest);
}

// Also redirect /<tool.id> -> /tools/<tool.id> and /<category.id> -> /categories/<category.id> at the edge
for (const t of tools) {
  if (t.available !== false && t.hidden !== true) {
    put(`r301:/${t.id}`, `/tools/${t.id}`);
  }
}
for (const c of categories) {
  // Straight to the canonical hub: a subdomain hub would otherwise take two hops (/x -> /categories/x -> subdomain).
  const hubSub = c.subdomain && c.subdomain in CATEGORY_SUBDOMAINS ? c.subdomain : '';
  put(`r301:/${c.id}`, hubSub ? `https://${hubSub}.toolvines.com/` : `/categories/${c.id}`);
}

mkdirSync(dirname(outPath), { recursive: true });
writeFileSync(outPath, JSON.stringify({ data: entries }, null, 2));

const bytes = Buffer.byteLength(JSON.stringify({ data: entries }));
console.log(`Generated ${entries.length} CloudFront KVS entries at ${outPath} (${(bytes / 1024).toFixed(1)} KB)`);
