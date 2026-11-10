import { tools, categories } from '../lib/catalog/data';
import { blogPosts } from '../lib/blog-posts';
import { getPopularIntentRoutes } from '../lib/seo-routes';

export const INDEXNOW_API_ENDPOINT = 'https://api.indexnow.org/indexnow';
export const DEFAULT_INDEXNOW_KEY = '739ffa9e9af344ebb8bd675accc45aa4';
export const DEFAULT_HOST = 'toolvines.com';
export const APEX_HOST = 'toolvines.com';
export const WWW_HOST = 'www.toolvines.com';
export const SUBDOMAIN_HOSTS = [
  'pdf.toolvines.com',
  'image.toolvines.com',
  'developer.toolvines.com',
  'finance.toolvines.com',
  'space.toolvines.com',
  'image-resizer.toolvines.com',
] as const;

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
 * Collects all public, canonical URLs hosted on the target domain.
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

export async function verifyKeyPublished(keyLocation: string, expectedKey: string): Promise<{ ok: boolean; status?: number; error?: string }> {
  try {
    const res = await fetch(keyLocation, {
      headers: {
        'User-Agent': 'ToolVines-IndexNow-Preflight/1.0',
      },
    });

    if (res.status !== 200) {
      return { ok: false, status: res.status, error: `Key location returned HTTP status ${res.status}` };
    }

    const body = (await res.text()).trim();
    if (body !== expectedKey) {
      return {
        ok: false,
        status: 200,
        error: `Content mismatch. Expected key of length ${expectedKey.length}, received body of length ${body.length}`,
      };
    }

    return { ok: true, status: 200 };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return { ok: false, error: `Network error verifying key location: ${message}` };
  }
}

export async function submitToIndexNow(
  urls: string[],
  options: {
    host?: string;
    key?: string;
    keyLocation?: string;
    dryRun?: boolean;
    force?: boolean;
  } = {}
) {
  const host = options.host || DEFAULT_HOST;
  const key = options.key || process.env.INDEXNOW_KEY || DEFAULT_INDEXNOW_KEY;
  const keyLocation = options.keyLocation || process.env.INDEXNOW_KEY_LOCATION || `https://${host}/${key}.txt`;
  const dryRun = Boolean(options.dryRun);
  const force = Boolean(options.force);

  console.log(`[IndexNow] Preparing submission for host: ${host}`);
  console.log(`[IndexNow] Total URLs to submit: ${urls.length}`);
  console.log(`[IndexNow] Key location: ${keyLocation}`);

  if (dryRun) {
    console.log(`[IndexNow] DRY-RUN MODE: No HTTP request will be dispatched.`);
    console.log(`[IndexNow] Sample URLs (first 10):`);
    urls.slice(0, 10).forEach((u, i) => console.log(`  ${i + 1}. ${u}`));
    return { ok: true, submitted: 0, total: urls.length, dryRun: true };
  }

  // Preflight check: verify that the key file is publicly live on the website
  if (!force) {
    console.log(`[IndexNow] Running preflight check on ${keyLocation}...`);
    const preflight = await verifyKeyPublished(keyLocation, key);
    if (!preflight.ok) {
      console.warn(`\n[IndexNow] ⚠️ PREFLIGHT VERIFICATION NOTICE:`);
      console.warn(`[IndexNow] The key file is not yet verified live at: ${keyLocation}`);
      console.warn(`[IndexNow] Details: ${preflight.error}`);
      console.warn(`\nWhy this happens:`);
      console.warn(`  1. The PR to 'main' has not been merged yet, or`);
      console.warn(`  2. Vercel is still in the middle of deploying the production build.`);
      console.warn(`\nWhat to do:`);
      console.warn(`  1. Merge your PR into 'main' and wait ~1-2 minutes for Vercel deployment to finish.`);
      console.warn(`  2. Verify you can view: ${keyLocation} in your browser.`);
      console.warn(`  3. Re-run 'pnpm indexnow' (or add --force to bypass this check).\n`);
      return { ok: false, preflightFailed: true, error: preflight.error };
    }
    console.log(`[IndexNow] Preflight check PASSED! Key file is live and verified.`);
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
  const isForce = args.includes('--force');
  const bothHosts = args.includes('--both-hosts');

  let targetHost = DEFAULT_HOST;
  const hostIndex = args.indexOf('--host');
  if (hostIndex !== -1 && args[hostIndex + 1]) {
    targetHost = args[hostIndex + 1];
  }

  console.log(`========================================`);
  console.log(` ToolVines IndexNow Submitter`);
  console.log(`========================================`);

  if (bothHosts) {
    const hosts = [DEFAULT_HOST, ...SUBDOMAIN_HOSTS];
    for (const h of hosts) {
      console.log(`\n--- Submitting for host: ${h} ---`);
      const urls = SUBDOMAIN_HOSTS.includes(h as (typeof SUBDOMAIN_HOSTS)[number])
        ? [`https://${h}/`]
        : getIndexableUrls(h);
      await submitToIndexNow(urls, { host: h, dryRun: isDryRun, force: isForce });
    }
  } else {
    const urls = getIndexableUrls(targetHost);
    const result = await submitToIndexNow(urls, { host: targetHost, dryRun: isDryRun, force: isForce });
    if (!result.ok && !isDryRun && !result.preflightFailed) {
      process.exitCode = 1;
    }
  }
}

if (require.main === module || (typeof process !== 'undefined' && process.argv[1]?.endsWith('submit-indexnow.ts'))) {
  main().catch((err) => {
    console.error('[IndexNow] Fatal error:', err);
    process.exit(1);
  });
}
