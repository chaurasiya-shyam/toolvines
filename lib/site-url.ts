import { categories } from './catalog/categories';
import shell from './catalog/generated/shell.json';
import { getSiteUrl, isProductionIndexableSite } from './site-url-base';

export { getSiteUrl, isProductionIndexableSite };

function isSubdomainHost(host: string): boolean {
  const hostWithoutPort = host.split(':')[0];
  if (hostWithoutPort.endsWith('.localhost') || hostWithoutPort.endsWith('.127.0.0.1')) {
    return hostWithoutPort !== 'localhost' && hostWithoutPort !== '127.0.0.1';
  }
  const parts = hostWithoutPort.split('.');
  if (parts.length > 2) {
    const sub = parts[0];
    return sub !== 'www' && sub !== 'dev';
  }
  return false;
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
      // If on a dedicated subdomain, return full root URL to escape back to main site
      if (isSubdomainHost(host)) {
        if (isLocal) {
          return `${protocol}//localhost${portPart}${path}`;
        } else {
          if (host.includes('dev.toolvines.com')) {
            return `${protocol}//dev.toolvines.com${path}`;
          }
          return `${protocol}//toolvines.com${path}`;
        }
      }
      // If already on root domain (toolvines.com or localhost), return clean relative path
      return path;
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
  if (isClient) {
    const category = categories.find((c) => c.id === categoryId);
    if (category && category.subdomain) {
      return getAbsoluteUrl('/', category.subdomain, true);
    }
  }
  return `/categories/${categoryId}`;
}

/**
 * The category hub's canonical URL. Hubs with their own subdomain are canonical there, so a link to
 * `/categories/<id>` costs a 301 hop and splits link signals. Deterministic on server and client
 * (it never reads window), so it is safe in server-rendered links and JSON-LD.
 */
export function getCategoryCanonicalUrl(categoryId: string): string {
  const category = categories.find((c) => c.id === categoryId);
  if (category?.subdomain) {
    const url = getAbsoluteUrl('/', category.subdomain);
    // Preview hosts have no subdomains: getAbsoluteUrl then falls back to the site root.
    if (url.includes(`//${category.subdomain}.`)) return url;
  }
  return `/categories/${categoryId}`;
}

/** The subdomain a tool has to itself, if any. */
export function getToolSubdomain(toolId: string): string | undefined {
  return (shell.subdomains as Record<string, string>)[toolId];
}

export function getToolLink(toolId: string, isClient = false): string {
  if (isClient) {
    const subdomain = getToolSubdomain(toolId);
    if (subdomain) {
      return getAbsoluteUrl('/', subdomain, true);
    }
  }
  return `/tools/${toolId}`;
}
