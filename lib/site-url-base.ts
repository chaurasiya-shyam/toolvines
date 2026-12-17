const DEFAULT_SITE_URL = 'https://toolvines.com';
const PRODUCTION_DOMAIN = 'toolvines.com';

function getPreviewSiteUrl() {
  const gitBranch = process.env.VERCEL_GIT_COMMIT_REF;

  if (gitBranch === 'dev') {
    return process.env.NEXT_PUBLIC_APP_URL || process.env.APP_URL || '';
  }

  return process.env.VERCEL_BRANCH_URL || process.env.VERCEL_URL || '';
}

function withProtocol(value: string) {
  if (!value) {
    return '';
  }

  if (value.startsWith('http://') || value.startsWith('https://')) {
    return value;
  }

  return `https://${value}`;
}

/**
 * Ensures that www.toolvines.com is always normalized to the canonical apex
 * toolvines.com domain (matching Vercel's 308 www -> apex redirect).
 * This prevents canonical/redirect loops between canonical tags, sitemaps, and JSON-LD.
 */
function normalizeApex(origin: string): string {
  try {
    const parsed = new URL(origin);
    if (parsed.hostname === `www.${PRODUCTION_DOMAIN}`) {
      return `${parsed.protocol}//${PRODUCTION_DOMAIN}`;
    }
    return origin;
  } catch {
    return origin;
  }
}

function normalize(value: string) {
  try {
    const parsed = new URL(withProtocol(value));
    if (!parsed.hostname || parsed.origin === 'null') {
      return DEFAULT_SITE_URL;
    }

    return normalizeApex(parsed.origin);
  } catch {
    return DEFAULT_SITE_URL;
  }
}

export function getSiteUrl() {
  if (process.env.NODE_ENV === 'development') {
    return 'http://localhost:3000';
  }

  const appEnv = process.env.APP_ENV || process.env.NEXT_PUBLIC_APP_ENV || process.env.VERCEL_ENV;
  const isPreview = appEnv === 'preview' || appEnv === 'staging';
  const candidate = isPreview
    ? getPreviewSiteUrl()
    : process.env.NEXT_PUBLIC_APP_URL ||
      process.env.APP_URL ||
      process.env.NEXT_PUBLIC_SITE_URL ||
      process.env.SITE_URL ||
      process.env.VERCEL_BRANCH_URL ||
      process.env.VERCEL_URL;

  if (!candidate) {
    return DEFAULT_SITE_URL;
  }

  return normalize(candidate);
}

/**
 * Portable production indexability check that works across AWS, Cloudflare, and Vercel.
 * Returns true on production builds serving https://toolvines.com, and false on preview/staging/dev.
 */
export function isProductionIndexableSite(): boolean {
  if (process.env.NODE_ENV !== 'production') {
    return false;
  }

  const deployEnv = (
    process.env.APP_ENV ||
    process.env.NEXT_PUBLIC_APP_ENV ||
    process.env.VERCEL_ENV ||
    'production'
  ).toLowerCase();

  if (deployEnv !== 'production') {
    return false;
  }

  const resolvedUrl = getSiteUrl();
  return resolvedUrl === DEFAULT_SITE_URL;
}
