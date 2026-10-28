import { tools, categories } from '../lib/catalog';
import { blogPosts } from '../lib/blog-posts';
import { getPopularIntentRoutes } from '../lib/seo-routes';

export const INDEXNOW_API_ENDPOINT = 'https://api.indexnow.org/indexnow';
export const DEFAULT_INDEXNOW_KEY = 'b845ab0089c3413cb5af7261a36c0897';
export const DEFAULT_HOST = 'www.toolvines.com';
export const DEFAULT_KEY_LOCATION = `https://${DEFAULT_HOST}/${DEFAULT_INDEXNOW_KEY}.txt`;

const EDITORIAL_ROUTES = [
  '/',
  '/tools',
  '/categories',
  '/about',
  '/faq',
  '/blog',
  '/contact',
  '/changelog',
  '/disclaimer',
  '/privacy',
  '/terms',
  '/cookie-policy',
  '/ai-usage-policy',
  '/editorial-policy',
];

/**
 * Collects all public, canonical URLs hosted on the primary domain (www.toolvines.com).
 * Subdomains (e.g. image-resizer.toolvines.com) are excluded because the IndexNow specification
 * requires all URLs in the urlList to match the submitted host.
 */
export function getIndexableUrls(host = DEFAULT_HOST): string[] {
  const base = `https://${host}`;
  const urls = new Set<string>();

  // 1. Core editorial and static routes
  for (const route of EDITORIAL_ROUTES) {
    urls.add(route === '/' ? base : `${base}${route}`);
  }

  // 2. Blog posts
  for (const post of blogPosts) {
    if (post.slug) {
      urls.add(`${base}/blog/${post.slug}`);
    }
  }

  // 3. Categories (only those hosted on primary domain)
  for (const cat of categories) {
    if (!cat.subdomain) {
      urls.add(`${base}/categories/${cat.id}`);
    }
  }

  // 4. Accessible tools (only those hosted on primary domain)
  for (const tool of tools) {
    if (tool.available !== false && tool.hidden !== true && !tool.subdomainSlug) {
      urls.add(`${base}/tools/${tool.id}`);
    }
  }

  // 5. Programmatic SEO and search intent routes
  const intentRoutes = getPopularIntentRoutes();
  for (const route of intentRoutes) {
    urls.add(`${base}${route}`);
  }

  return Array.from(urls).sort();
}

export interface IndexNowPayload {
  host: string;
  key: string;
  keyLocation: string;
  urlList: string[];
}

export async function submitToIndexNow(
  urls: string[],
  options: {
    host?: string;
    key?: string;
    keyLocation?: string;
    dryRun?: boolean;
  } = {}
) {
  const host = options.host || DEFAULT_HOST;
  const key = options.key || process.env.INDEXNOW_KEY || DEFAULT_INDEXNOW_KEY;
  const keyLocation = options.keyLocation || process.env.INDEXNOW_KEY_LOCATION || `https://${host}/${key}.txt`;
  const dryRun = Boolean(options.dryRun);

  console.log(`[IndexNow] Preparing submission for host: ${host}`);
  console.log(`[IndexNow] Total URLs identified: ${urls.length}`);
  console.log(`[IndexNow] Key location: ${keyLocation}`);

  if (dryRun) {
    console.log(`[IndexNow] DRY-RUN MODE: No HTTP request will be dispatched.`);
    console.log(`[IndexNow] Sample URLs (first 10):`);
    urls.slice(0, 10).forEach((u, i) => console.log(`  ${i + 1}. ${u}`));
    return { ok: true, submitted: 0, total: urls.length, dryRun: true };
  }

  const payload: IndexNowPayload = {
    host,
    key,
    keyLocation,
    urlList: urls,
  };

  console.log(`[IndexNow] Submitting payload to ${INDEXNOW_API_ENDPOINT}...`);

  try {
    const response = await fetch(INDEXNOW_API_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
      },
      body: JSON.stringify(payload),
    });

    const bodyText = await response.text();
    console.log(`[IndexNow] HTTP Status: ${response.status} ${response.statusText}`);

    if (response.status === 200 || response.status === 202) {
      console.log(`[IndexNow] Submission SUCCESSFUL! Search engines notified.`);
      console.log(`[IndexNow] Engines notified: Bing, Yandex, Naver, Seznam.cz, Yep, Amazon.`);
      return { ok: true, status: response.status, count: urls.length, body: bodyText };
    } else {
      console.error(`[IndexNow] API returned unexpected status code ${response.status}: ${bodyText}`);
      return { ok: false, status: response.status, count: urls.length, body: bodyText };
    }
  } catch (error) {
    console.error(`[IndexNow] Network error connecting to IndexNow endpoint:`, error);
    throw error;
  }
}

async function main() {
  const args = process.argv.slice(2);
  const isDryRun = args.includes('--dry-run');
  const urls = getIndexableUrls();

  console.log(`========================================`);
  console.log(` ToolVines IndexNow Submitter`);
  console.log(`========================================`);

  const result = await submitToIndexNow(urls, { dryRun: isDryRun });
  if (!result.ok && !isDryRun) {
    process.exitCode = 1;
  }
}

if (require.main === module || (typeof process !== 'undefined' && process.argv[1]?.endsWith('submit-indexnow.ts'))) {
  main().catch((err) => {
    console.error('[IndexNow] Fatal error:', err);
    process.exit(1);
  });
}

