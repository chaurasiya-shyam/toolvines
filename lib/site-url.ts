import { categories, tools } from './catalog/data';
import { getSiteUrl } from './site-url-base';

export { getSiteUrl };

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
        if (host.includes('dev.toolvines.com')) {
          return `${protocol}//${subdomain}.dev.toolvines.com${path}`;
        }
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
        if (host.includes('dev.toolvines.com')) {
          return `${protocol}//dev.toolvines.com${path}`;
        }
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
        if (url.hostname.includes('dev.toolvines.com')) {
          return `${url.protocol}//${subdomain}.dev.toolvines.com${path}`;
        }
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
        if (url.hostname.includes('dev.toolvines.com')) {
          return `${url.protocol}//dev.toolvines.com${path}`;
        }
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

function isLocalDev(): boolean {
  if (typeof window !== 'undefined') {
    return window.location.host.includes('localhost') || window.location.host.includes('127.0.0.1');
  }
  const siteUrl = getSiteUrl();
  return siteUrl.includes('localhost') || siteUrl.includes('127.0.0.1');
}

export function getCategoryLink(categoryId: string, isClient = false): string {
  const category = categories.find((c) => c.id === categoryId);
  if (!category) return `/categories/${categoryId}`;

  if (isLocalDev()) {
    return `/categories/${categoryId}`;
  }

  if (category.subdomain) {
    return getAbsoluteUrl('/', category.subdomain, isClient);
  }
  return getAbsoluteUrl(`/categories/${categoryId}`, undefined, isClient);
}

export function getToolLink(toolId: string, isClient = false): string {
  const tool = tools.find((t) => t.id === toolId);
  if (!tool) return `/tools/${toolId}`;

  if (isLocalDev()) {
    return `/tools/${toolId}`;
  }

  if (tool.subdomainSlug) {
    return getAbsoluteUrl('/', tool.subdomainSlug, isClient);
  }
  return getAbsoluteUrl(`/tools/${toolId}`, undefined, isClient);
}

export function getStudioEditorLink(toolId: string, isClient = false): string {
  // design.toolvines.com/[toolId] (mapped to design.toolvines.com/biodata-maker etc.)
  const targetId = toolId === 'marriage-biodata-maker' ? 'biodata-maker' : toolId;
  return getAbsoluteUrl(`/${targetId}`, 'design', isClient);
}
