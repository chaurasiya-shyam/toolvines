import { categories, tools } from './catalog/data';

const DEFAULT_SITE_URL = 'https://toolvines.com';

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

export function getAbsoluteUrl(path: string, subdomain?: string, isClient = false) {
  if (isClient && typeof window !== 'undefined') {
    const protocol = window.location.protocol;
    const host = window.location.host;
    const isLocal = host.includes('localhost') || host.includes('127.0.0.1');
    const portPart = host.split(':')[1] ? `:${host.split(':')[1]}` : '';

    if (subdomain) {
      if (isLocal) {
        return `${protocol}//${subdomain}.localhost${portPart}${path}`;
      } else {
        const baseHost = host.split('.').slice(-2).join('.');
        if (baseHost === 'toolvines.com') {
          return `${protocol}//${subdomain}.toolvines.com${path}`;
        }
        return `${protocol}//${host}${path}`;
      }
    } else {
      if (isLocal) {
        return `${protocol}//localhost${portPart}${path}`;
      } else {
        const baseHost = host.split('.').slice(-2).join('.');
        if (baseHost === 'toolvines.com') {
          return `${protocol}//toolvines.com${path}`;
        }
        return `${protocol}//${host}${path}`;
      }
    }
  }

  const siteUrl = getSiteUrl();
  try {
    const url = new URL(siteUrl);
    const isLocal = url.hostname.includes('localhost') || url.hostname.includes('127.0.0.1');
    const portPart = url.port ? `:${url.port}` : '';

    if (subdomain) {
      if (isLocal) {
        return `${url.protocol}//${subdomain}.localhost${portPart}${path}`;
      } else {
        const hostParts = url.hostname.split('.');
        const baseHost = hostParts.slice(-2).join('.');
        if (baseHost === 'toolvines.com') {
          return `${url.protocol}//${subdomain}.toolvines.com${path}`;
        }
        return `${url.protocol}//${url.host}${path}`;
      }
    } else {
      if (isLocal) {
        return `${url.protocol}//localhost${portPart}${path}`;
      } else {
        const hostParts = url.hostname.split('.');
        const baseHost = hostParts.slice(-2).join('.');
        if (baseHost === 'toolvines.com') {
          return `${url.protocol}//toolvines.com${path}`;
        }
        return `${url.protocol}//${url.host}${path}`;
      }
    }
  } catch {
    if (subdomain) {
      return `https://${subdomain}.toolvines.com${path}`;
    }
    return `https://toolvines.com${path}`;
  }
}

export function getCategoryLink(categoryId: string, isClient = false): string {
  const category = categories.find((c) => c.id === categoryId);
  if (!category) return `/categories/${categoryId}`;

  if (category.subdomain) {
    return getAbsoluteUrl('/', category.subdomain, isClient);
  }
  return getAbsoluteUrl(`/categories/${categoryId}`, undefined, isClient);
}

export function getToolLink(toolId: string, isClient = false): string {
  const tool = tools.find((t) => t.id === toolId);
  if (!tool) return `/tools/${toolId}`;

  if (tool.subdomainSlug) {
    return getAbsoluteUrl('/', tool.subdomainSlug, isClient);
  }
  return getAbsoluteUrl(`/tools/${toolId}`, undefined, isClient);
}
