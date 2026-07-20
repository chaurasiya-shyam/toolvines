import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getSiteUrl } from './lib/site-url-base';
import { tools, categories } from './lib/catalog/data';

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

/** Category subdomains → category route paths */
const CATEGORY_SUBDOMAINS: Record<string, string> = {
  image:       '/categories/image-tools',
  pdf:         '/categories/pdf-tools',
  video:       '/categories/video-tools',
  finance:     '/categories/finance-calculators',
  developer:   '/categories/developer-tools',
  space:       '/categories/space-astronomy-tools',
  property:    '/categories/land-measurement-tools',
  ai:          '/categories/ai-tools',
  calculators: '/categories/calculators',
  annotation:  '/categories/annotation-tools',
};

/** Tool subdomains → tool route paths */
const TOOL_SUBDOMAINS: Record<string, string> = {
  'image-resizer': 'image-resizer',
  'pdf-merger': 'pdf-merger',
  'qr-code-generator': 'qr-code-generator',
  'biodata': 'biodata-maker',
  'annotation-tool': 'annotation-viewer',
  'video-editor': 'video-editor',
};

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

/** Attach a currency cookie to a response if the user has no preference yet */
function withCurrencyCookie(request: NextRequest, response: NextResponse): NextResponse {
  if (request.cookies.has('tv_currency')) return response;
  const country = request.headers.get('x-vercel-ip-country') || 'US';
  const currencyInfo = COUNTRY_CURRENCY_MAP[country.toUpperCase()] ?? { symbol: '$', code: 'USD' };
  response.cookies.set('tv_currency', JSON.stringify(currencyInfo), {
    path: '/',
    maxAge: 31536000, // 365 days
    sameSite: 'lax',
  });
  return response;
}

function extractSubdomain(host: string): string {
  // Strip port for local dev (e.g. bmi-calculator.localhost:3000)
  const hostWithoutPort = host.split(':')[0];

  // Do not process subdomains for Vercel preview deployments
  if (hostWithoutPort.endsWith('.vercel.app')) {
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

export function proxy(request: NextRequest) {
  const host = request.headers.get('host') ?? '';
  const subdomain = extractSubdomain(host);

  // No subdomain or root domain — handle redirects if the path has a dedicated subdomain
  if (!subdomain) {
    const path = request.nextUrl.pathname;
    
    // Redirect /tools/[id] to [subdomainSlug].toolvines.com
    if (path.startsWith('/tools/')) {
      const toolId = path.split('/')[2];
      if (toolId) {
        const tool = tools.find((t) => t.id === toolId);
        if (tool && tool.subdomainSlug) {
          const redirectUrl = getSubdomainRedirectUrl(request, tool.subdomainSlug, '/');
          return withCurrencyCookie(request, NextResponse.redirect(redirectUrl, { status: 301 }));
        }
      }
    }
    
    // Redirect /categories/[id] to [subdomain].toolvines.com
    if (path.startsWith('/categories/')) {
      const categoryId = path.split('/')[2];
      if (categoryId) {
        const category = categories.find((c) => c.id === categoryId);
        if (category && category.subdomain) {
          const redirectUrl = getSubdomainRedirectUrl(request, category.subdomain, '/');
          return withCurrencyCookie(request, NextResponse.redirect(redirectUrl, { status: 301 }));
        }
      }
    }

    return withCurrencyCookie(request, NextResponse.next());
  }

  const url = request.nextUrl.clone();
  const incomingPath = url.pathname;

  // Handle design studio subdomain redirects
  if (subdomain === 'design') {
    const cleanPath = incomingPath.replace(/^\//, '');
    if (cleanPath === 'biodata-maker' || cleanPath === 'resume-builder') {
      url.pathname = `/studio/${cleanPath}`;
      return withCurrencyCookie(request, NextResponse.rewrite(url));
    }
    
    // Otherwise, rewrite design.toolvines.com/ to /categories/design-studio
    if (incomingPath === '/' || incomingPath === '/categories/design-studio') {
      url.pathname = '/categories/design-studio';
      return withCurrencyCookie(request, NextResponse.rewrite(url));
    }

    if (incomingPath !== '/') {
      const currentHost = request.headers.get('host') ?? '';
      const hostParts = currentHost.split('.');
      const newHost = hostParts.slice(1).join('.');
      const redirectUrl = new URL(incomingPath + url.search, `${request.nextUrl.protocol}//${newHost}`);
      return withCurrencyCookie(request, NextResponse.redirect(redirectUrl));
    }
  }

  // Famous tool subdomain → rewrite to /tools/[id]
  const toolId = TOOL_SUBDOMAINS[subdomain];
  if (toolId) {
    const targetPath = `/tools/${toolId}`;
    if (incomingPath === targetPath) {
      return withCurrencyCookie(request, NextResponse.next());
    }
    if (incomingPath !== '/') {
      const currentHost = request.headers.get('host') ?? '';
      const hostParts = currentHost.split('.');
      const newHost = hostParts.slice(1).join('.');
      const redirectUrl = new URL(incomingPath + url.search, `${request.nextUrl.protocol}//${newHost}`);
      return withCurrencyCookie(request, NextResponse.redirect(redirectUrl));
    }
    url.pathname = targetPath;
    return withCurrencyCookie(request, NextResponse.rewrite(url));
  }

  // Category subdomain → rewrite to /categories/[id]
  const categoryPath = CATEGORY_SUBDOMAINS[subdomain];
  if (categoryPath) {
    if (incomingPath === categoryPath) {
      return withCurrencyCookie(request, NextResponse.next());
    }
    if (incomingPath !== '/') {
      const currentHost = request.headers.get('host') ?? '';
      const hostParts = currentHost.split('.');
      const newHost = hostParts.slice(1).join('.');
      const redirectUrl = new URL(incomingPath + url.search, `${request.nextUrl.protocol}//${newHost}`);
      return withCurrencyCookie(request, NextResponse.redirect(redirectUrl));
    }
    url.pathname = categoryPath;
    return withCurrencyCookie(request, NextResponse.rewrite(url));
  }

  // Unknown subdomain — rewrite to a non-existent path to trigger a true branded 404 Not Found response
  url.pathname = '/_unknown_subdomain_404';
  return withCurrencyCookie(request, NextResponse.rewrite(url));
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
