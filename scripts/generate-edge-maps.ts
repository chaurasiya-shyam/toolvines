import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { categories, tools } from '../lib/catalog/data';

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
  ['/tools/jpg-png-converter', '/tools/universal-image-converter?from=jpg&to=png'],
  ['/tools/jpg-webp-converter', '/tools/universal-image-converter?from=jpg&to=webp'],
  // Merged or retired in 2.0
  ['/tools/demo-minifier', '/tools/code-minifier'],
  ['/demo-minifier', '/tools/code-minifier'],
  ['/tools/demo-formatter', '/tools/code-formatter'],
  ['/demo-formatter', '/tools/code-formatter'],
  ['/tools/pdf-signature-verifier', '/categories/pdf-tools'],
  ['/pdf-signature-verifier', '/categories/pdf-tools'],
  ['/tools/pdf-password-remover', '/tools/pdf-unlocker'],
  ['/pdf-password-remover', '/tools/pdf-unlocker'],
  ['/tools/random-text-generator', '/tools/lorem-ipsum-generator'],
  ['/random-text-generator', '/tools/lorem-ipsum-generator'],
  ['/tools/energy-cost-calculator', '/tools/power-consumption-calculator'],
  ['/energy-cost-calculator', '/tools/power-consumption-calculator'],
  ['/tools/fuel-efficiency-converter', '/tools/fuel-economy-converter'],
  ['/tools/line-counter', '/tools/word-counter-pro'],
  ['/line-counter', '/tools/word-counter-pro'],
  ['/tools/trip-cost-calculator', '/tools/road-trip-planner-calculator'],
  ['/trip-cost-calculator', '/tools/road-trip-planner-calculator'],
  ['/jpg-png-converter', '/tools/universal-image-converter?from=jpg&to=png'],
  ['/jpg-webp-converter', '/tools/universal-image-converter?from=jpg&to=webp'],
  ['/tools/base64-decoder', '/tools/base64-encoder-decoder'],
  ['/base64-decoder', '/tools/base64-encoder-decoder'],
  ['/tools/pdf-highlighter', '/tools/pdf-signer'],
  ['/tools/pdf-redactor', '/categories/pdf-tools'],
  ['/tools/image-annotator', '/tools/annotation-viewer'],
  ['/tools/loan-emi-calculator', '/tools/emi-calculator'],
  ['/tools/space-explorations', '/categories/space-astronomy-tools'],
  ['/tools/gravity-simulator', '/tools/what-if-gravity-doubled'],
  ['/tools/calorie-deficit-calculator', '/tools/calorie-calculator'],
  ['/tools/tdee-calculator', '/tools/bmr-calculator'],
  ['/routes', '/tools'],
  ['/changelog', '/blog'],
  ['/blog/engineering-search-intent-alias-engine', '/blog'],
  ['/tools/video-editor', '/tools'],
  ['/tools/biodata-maker', '/tools'],
  ['/tools/resume-builder', '/tools'],
  ['/tools/ai-resume-builder', '/tools'],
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
  put(`r301:/${c.id}`, `/categories/${c.id}`);
}

mkdirSync(dirname(outPath), { recursive: true });
writeFileSync(outPath, JSON.stringify({ data: entries }, null, 2));

const bytes = Buffer.byteLength(JSON.stringify({ data: entries }));
console.log(`Generated ${entries.length} CloudFront KVS entries at ${outPath} (${(bytes / 1024).toFixed(1)} KB)`);
