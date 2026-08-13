const DEFAULT_SITE_URL = 'https://www.toolvines.com';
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
 * Ensures that the bare toolvines.com domain (without www) is always
 * rewritten to www.toolvines.com. This prevents www/non-www mismatches
 * between canonical tags and JSON-LD / sitemap URLs.
 */
function forceWww(origin: string): string {
  try {
    const parsed = new URL(origin);
    // Only normalize the exact production domain (not preview/dev subdomains)
    if (parsed.hostname === PRODUCTION_DOMAIN) {
      return `${parsed.protocol}//www.${PRODUCTION_DOMAIN}`;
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

    return forceWww(parsed.origin);
  } catch {
    return DEFAULT_SITE_URL;
  }
}

export function getSiteUrl() {
  if (process.env.NODE_ENV === 'development') {
    return 'http://localhost:3000';
  }

  const isPreview = process.env.VERCEL_ENV === 'preview';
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
