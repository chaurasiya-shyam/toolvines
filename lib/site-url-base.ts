const DEFAULT_SITE_URL = 'https://www.toolvines.com';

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

function normalize(value: string) {
  try {
    const parsed = new URL(withProtocol(value));
    if (!parsed.hostname || parsed.origin === 'null') {
      return DEFAULT_SITE_URL;
    }

    return parsed.origin;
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
