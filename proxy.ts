import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getSiteUrl } from './lib/site-url-base';
import { tools, categories } from './lib/catalog/data';

function getValidBaseHost(host: string): string {
  const hostWithoutPort = host.split(':')[0].toLowerCase();
  if (hostWithoutPort.includes('localhost') || hostWithoutPort.includes('127.0.0.1')) {
    const port = host.split(':')[1] ? `:${host.split(':')[1]}` : '';
    return `localhost${port}`;
  }
  if (hostWithoutPort.endsWith('dev.toolvines.com')) {
    return 'dev.toolvines.com';
  }
  if (hostWithoutPort.endsWith('toolvines.com')) {
    return 'toolvines.com';
  }
  return 'toolvines.com';
}

function getSubdomainRedirectUrl(request: NextRequest, subdomain: string, path: string = '/'): URL {
  const host = request.headers.get('host') ?? '';
  const protocol = request.nextUrl.protocol;
  const isLocal = host.includes('localhost') || host.includes('127.0.0.1');
  const portPart = host.split(':')[1] ? `:${host.split(':')[1]}` : '';

  let newHost = host;
  if (isLocal) {
    newHost = `${subdomain}.localhost${portPart}`;
  } else {
    const hostWithoutPort = host.split(':')[0];
    if (hostWithoutPort.includes('dev.toolvines.com')) {
      newHost = `${subdomain}.dev.toolvines.com`;
    } else {
      const parts = hostWithoutPort.split('.');
      const baseHost = parts.slice(-2).join('.');
      if (baseHost === 'toolvines.com') {
        newHost = `${subdomain}.toolvines.com`;
      }
    }
  }
  return new URL(path + request.nextUrl.search, `${protocol}//${newHost}`);
}

/** Category subdomains → category route paths (Active Vercel Subdomains Only) */
const CATEGORY_SUBDOMAINS: Record<string, string> = {
  image:     '/categories/image-tools',
  pdf:       '/categories/pdf-tools',
  finance:   '/categories/finance-calculators',
  developer: '/categories/developer-tools',
  space:     '/categories/space-astronomy-tools',
};

/** Allowed Tool subdomains active on Vercel */
const ALLOWED_TOOL_SUBDOMAINS = new Set(['image-resizer']);

/** Domains that should pass through without subdomain processing */
const ROOT_DOMAINS = new Set(['toolvines.com', 'www', 'localhost', 'dev']);

/** Currency defaults by country (from geo-IP header set by Vercel) */
const COUNTRY_CURRENCY_MAP: Record<string, { symbol: string; code: string }> = {
  IN: { symbol: '₹', code: 'INR' },
  US: { symbol: '$', code: 'USD' },
  GB: { symbol: '£', code: 'GBP' },
  JP: { symbol: '¥', code: 'JPY' },
  CN: { symbol: '¥', code: 'CNY' },
  KR: { symbol: '₩', code: 'KRW' },
  // Eurozone
  FR: { symbol: '€', code: 'EUR' },
  DE: { symbol: '€', code: 'EUR' },
  ES: { symbol: '€', code: 'EUR' },
  IT: { symbol: '€', code: 'EUR' },
  NL: { symbol: '€', code: 'EUR' },
  BE: { symbol: '€', code: 'EUR' },
  AT: { symbol: '€', code: 'EUR' },
  FI: { symbol: '€', code: 'EUR' },
  GR: { symbol: '€', code: 'EUR' },
  IE: { symbol: '€', code: 'EUR' },
  PT: { symbol: '€', code: 'EUR' },
  // Default fallbacks
  CA: { symbol: '$', code: 'CAD' },
  AU: { symbol: '$', code: 'AUD' },
};

/** Attach a currency cookie to a response if the user has no preference yet and CDN geo header is available */
function withCurrencyCookie(request: NextRequest, response: NextResponse): NextResponse {
  if (request.cookies.has('tv_currency')) return response;
  const country =
    request.headers.get('cloudfront-viewer-country') ||
    request.headers.get('cf-ipcountry') ||
    request.headers.get('x-vercel-ip-country');
  if (!country) return response;
  const currencyInfo = COUNTRY_CURRENCY_MAP[country.toUpperCase()] ?? { symbol: '$', code: 'USD' };
  response.cookies.set('tv_currency', JSON.stringify(currencyInfo), {
    path: '/',
    maxAge: 31536000, // 365 days
    sameSite: 'lax',
    secure: request.nextUrl.protocol === 'https:',
  });
  return response;
}

const TOP_LEVEL_TOOL_REDIRECT_MAP = new Map<string, (typeof tools)[number]>(
  tools
    .filter((t) => t.available !== false && t.hidden !== true)
    .map((t) => [t.id, t]),
);

const TOP_LEVEL_CATEGORY_REDIRECT_MAP = new Map<string, (typeof categories)[number]>(
  categories.map((c) => [c.id, c]),
);

function isPreviewOrOriginHost(hostWithoutPort: string): boolean {
  return (
    hostWithoutPort.endsWith('.vercel.app') ||
    hostWithoutPort.endsWith('.cloudfront.net') ||
    hostWithoutPort.endsWith('.amazonaws.com') ||
    hostWithoutPort.includes('dev.toolvines.com')
  );
}

function extractSubdomain(host: string): string {
  // Strip port for local dev (e.g. bmi-calculator.localhost:3000)
  const hostWithoutPort = host.split(':')[0];

  // Do not process subdomains for preview or raw cloud origin domains
  if (
    hostWithoutPort.endsWith('.vercel.app') ||
    hostWithoutPort.endsWith('.cloudfront.net') ||
    hostWithoutPort.endsWith('.amazonaws.com')
  ) {
    return '';
  }

  // Strip the root domain
  const parts = hostWithoutPort.split('.');
  
  // If the host is an IPv4 address, it has no subdomain
  const isIp = parts.every((part) => /^\d+$/.test(part));
  if (isIp && parts.length === 4) {
    return '';
  }

  // If host is just root domain (e.g., toolvines.com, localhost)
  const isLocal = hostWithoutPort.endsWith('localhost') || hostWithoutPort.endsWith('127.0.0.1');
  const rootPartsCount = isLocal ? 1 : 2;
  if (parts.length <= rootPartsCount) {
    return '';
  }

  // e.g. ['bmi-calculator', 'toolvines', 'com'] → 'bmi-calculator'
  // e.g. ['bmi-calculator', 'localhost'] → 'bmi-calculator'
  const subdomain = parts[0];
  if (ROOT_DOMAINS.has(subdomain)) return '';
  return subdomain;
}

const CORS_ALLOW_HEADERS = '*, rsc, next-router-state-tree, next-router-prefetch, next-router-segment-prefetch, next-url, next-action, x-nextjs-data, x-vercel-sc-headers, x-middleware-prefetch, content-type, accept, x-requested-with, sentry-trace, baggage, authorization, cache-control, pragma';

function isRscRequest(request: NextRequest): boolean {
  return (
    request.headers.get('rsc') === '1' ||
    request.headers.has('next-router-prefetch') ||
    request.headers.has('next-router-segment-prefetch') ||
    request.headers.has('next-router-state-tree') ||
    request.headers.has('next-url') ||
    request.headers.has('x-nextjs-data') ||
    request.headers.has('x-middleware-prefetch') ||
    request.nextUrl.searchParams.has('_rsc')
  );
}

function withCorsAndCurrency(request: NextRequest, response: NextResponse): NextResponse {
  response.headers.set('Access-Control-Allow-Origin', '*');
  response.headers.set('Access-Control-Allow-Methods', 'GET, OPTIONS, HEAD, POST, PUT, DELETE, PATCH');
  response.headers.set('Access-Control-Allow-Headers', CORS_ALLOW_HEADERS);
  const host = (request.headers.get('host') ?? '').split(':')[0].toLowerCase();
  if (isPreviewOrOriginHost(host)) {
    response.headers.set('X-Robots-Tag', 'noindex, nofollow');
  }
  return withCurrencyCookie(request, response);
}

export function proxy(request: NextRequest) {
  // Respond immediately to CORS preflight OPTIONS requests with full allowances
  if (request.method === 'OPTIONS') {
    return new NextResponse(null, {
      status: 204,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, OPTIONS, HEAD, POST, PUT, DELETE, PATCH',
        'Access-Control-Allow-Headers': CORS_ALLOW_HEADERS,
        'Access-Control-Max-Age': '86400',
      },
    });
  }

  const host = request.headers.get('host') ?? '';
  const subdomain = extractSubdomain(host);

  // No subdomain or root domain — handle redirects if the path has a dedicated subdomain in production
  if (!subdomain) {
    const path = request.nextUrl.pathname;
    const isLocal = host.includes('localhost') || host.includes('127.0.0.1');
    const isRsc = isRscRequest(request);

    // Redirect /tools/[id] to [subdomainSlug].toolvines.com in production ONLY for allowed tool subdomains (full document navigation)
    if (!isLocal && !isRsc && path.startsWith('/tools/')) {
      const toolId = path.split('/')[2];
      if (toolId) {
        const tool = tools.find((t) => t.id === toolId);
        if (tool && tool.subdomainSlug && ALLOWED_TOOL_SUBDOMAINS.has(tool.subdomainSlug)) {
          const redirectUrl = getSubdomainRedirectUrl(request, tool.subdomainSlug, '/');
          return withCorsAndCurrency(request, NextResponse.redirect(redirectUrl, { status: 301 }));
        }
      }
    }

    // Redirect /categories/[id] to [subdomain].toolvines.com in production ONLY for allowed category subdomains (full document navigation)
    if (!isLocal && !isRsc && path.startsWith('/categories/')) {
      const categoryId = path.split('/')[2];
      if (categoryId) {
        const category = categories.find((c) => c.id === categoryId);
        if (category && category.subdomain && category.subdomain in CATEGORY_SUBDOMAINS) {
          const redirectUrl = getSubdomainRedirectUrl(request, category.subdomain, '/');
          return withCorsAndCurrency(request, NextResponse.redirect(redirectUrl, { status: 301 }));
        }
      }
    }

    // Redirect top-level /<tool-id> or /<category-id> cleanly via HTTP 301 instead of serving a duplicate 200 HTML shell
    if (!isRsc && path.length > 1) {
      const segments = path.slice(1).split('/');
      if (segments.length === 1) {
        const slug = segments[0];
        const topTool = TOP_LEVEL_TOOL_REDIRECT_MAP.get(slug);
        if (topTool) {
          if (!isLocal && topTool.subdomainSlug && ALLOWED_TOOL_SUBDOMAINS.has(topTool.subdomainSlug)) {
            const redirectUrl = getSubdomainRedirectUrl(request, topTool.subdomainSlug, '/');
            return withCorsAndCurrency(request, NextResponse.redirect(redirectUrl, { status: 301 }));
          }
          const target = new URL(`/tools/${topTool.id}${request.nextUrl.search}`, request.url);
          return withCorsAndCurrency(request, NextResponse.redirect(target, { status: 301 }));
        }
        const topCategory = TOP_LEVEL_CATEGORY_REDIRECT_MAP.get(slug);
        if (topCategory) {
          if (!isLocal && topCategory.subdomain && topCategory.subdomain in CATEGORY_SUBDOMAINS) {
            const redirectUrl = getSubdomainRedirectUrl(request, topCategory.subdomain, '/');
            return withCorsAndCurrency(request, NextResponse.redirect(redirectUrl, { status: 301 }));
          }
          const target = new URL(`/categories/${topCategory.id}${request.nextUrl.search}`, request.url);
          return withCorsAndCurrency(request, NextResponse.redirect(target, { status: 301 }));
        }
      }
    }

    return withCorsAndCurrency(request, NextResponse.next());
  }

  const url = request.nextUrl.clone();
  const incomingPath = url.pathname;

  // Tool subdomain → rewrite to /tools/[id] if allowed
  const matchedTool = tools.find((t) => t.subdomainSlug === subdomain && ALLOWED_TOOL_SUBDOMAINS.has(subdomain));
  if (matchedTool) {
    const targetPath = `/tools/${matchedTool.id}`;
    if (incomingPath === targetPath) {
      return withCorsAndCurrency(request, NextResponse.next());
    }
    if (incomingPath !== '/') {
      const currentHost = request.headers.get('host') ?? '';
      const newHost = getValidBaseHost(currentHost);
      const redirectUrl = new URL(incomingPath + url.search, `${request.nextUrl.protocol}//${newHost}`);
      return withCorsAndCurrency(request, NextResponse.redirect(redirectUrl));
    }
    url.pathname = targetPath;
    return withCorsAndCurrency(request, NextResponse.rewrite(url));
  }

  // Category subdomain → rewrite to /categories/[id] if allowed
  const categoryPath = CATEGORY_SUBDOMAINS[subdomain];
  if (categoryPath) {
    if (incomingPath === categoryPath) {
      return withCorsAndCurrency(request, NextResponse.next());
    }
    if (incomingPath !== '/') {
      const currentHost = request.headers.get('host') ?? '';
      const newHost = getValidBaseHost(currentHost);
      const redirectUrl = new URL(incomingPath + url.search, `${request.nextUrl.protocol}//${newHost}`);
      return withCorsAndCurrency(request, NextResponse.redirect(redirectUrl));
    }
    url.pathname = categoryPath;
    return withCorsAndCurrency(request, NextResponse.rewrite(url));
  }

  // Check if incoming request is on an unconfigured subdomain (e.g. age-calculator.toolvines.com)
  // Cleanly redirect to main site (e.g. toolvines.com/tools/age-calculator)
  const unconfiguredTool = tools.find((t) => t.id === subdomain);
  if (unconfiguredTool) {
    const protocol = request.nextUrl.protocol;
    const hostParts = host.split(':')[0].split('.');
    const baseHost = hostParts.length >= 3 ? hostParts.slice(-2).join('.') : 'toolvines.com';
    const mainHost = baseHost === 'toolvines.com' ? 'toolvines.com' : baseHost;
    const pathSuffix = incomingPath === '/' ? '' : incomingPath;
    const redirectUrl = new URL(`/tools/${unconfiguredTool.id}${pathSuffix}${url.search}`, `${protocol}//${mainHost}`);
    return withCorsAndCurrency(request, NextResponse.redirect(redirectUrl, { status: 301 }));
  }

  // Unknown subdomain — rewrite to a non-existent path to trigger a true branded 404 Not Found response
  url.pathname = '/_unknown_subdomain_404';
  return withCorsAndCurrency(request, NextResponse.rewrite(url));
}

export default proxy;

export const config = {
  matcher: [
    /*
     * Match all paths EXCEPT:
     * - _next/static (static files)
     * - _next/image (image optimization)
     * - favicon.ico
     * - api routes (handled separately)
     * - public assets
     */
    '/((?!_next/static|_next/image|favicon\\.ico|api/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|woff2?|ttf|otf|css|js|webmanifest|xml|txt)).*)',
  ],
};
