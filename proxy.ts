import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

/**
 * Proxy: Subdomain routing for ToolVines (Next.js 16 convention)
 *
 * Routes category subdomains → /zones/[category] zone layouts
 * Routes famous-tool subdomains → /tools/[id] tool pages
 *
 * Runs at edge — zero cold start, zero latency overhead.
 *
 * Production domains: *.toolvines.com
 * Local testing:
 *   Add to Windows hosts file:
 *   127.0.0.1 bmi-calculator.localhost
 *   127.0.0.1 calculators.localhost
 */

/** Category subdomains → zone layout paths */
const CATEGORY_SUBDOMAINS: Record<string, string> = {
  image:       '/zones/image',
  pdf:         '/zones/pdf',
  calculators: '/zones/calculators',
  finance:     '/zones/finance',
  developer:   '/zones/developer',
  ai:          '/zones/ai',
  land:        '/zones/land',
  space:       '/zones/space',
};

/**
 * Top tool subdomains (10M+/mo search volume each).
 * Only add tools with significant standalone search demand.
 * Most tools should live at /tools/[id], not on subdomains.
 */
const TOOL_SUBDOMAINS: Record<string, string> = {
  'bmi-calculator':      'bmi-calculator',
  'age-calculator':      'age-calculator',
  'emi-calculator':      'emi-calculator',
  'gst-calculator':      'gst-calculator',
  'image-resizer':       'image-resizer',
  'qr-code-generator':   'qr-code-generator',
  'pdf-merger':          'pdf-merger',
  'sip-calculator':      'sip-calculator',
  'json-formatter':      'json-formatter',
  'password-generator':  'password-generator',
};

/** Domains that should pass through without subdomain processing */
const ROOT_DOMAINS = new Set(['toolvines.com', 'www', 'localhost']);

function extractSubdomain(host: string): string {
  // Strip port for local dev (e.g. bmi-calculator.localhost:3000)
  const hostWithoutPort = host.split(':')[0];
  // Strip the root domain
  const parts = hostWithoutPort.split('.');
  if (parts.length < 2) return '';
  // e.g. ['bmi-calculator', 'toolvines', 'com'] → 'bmi-calculator'
  // e.g. ['bmi-calculator', 'localhost'] → 'bmi-calculator'
  const subdomain = parts[0];
  if (ROOT_DOMAINS.has(subdomain)) return '';
  return subdomain;
}

export function proxy(request: NextRequest) {
  const host = request.headers.get('host') ?? '';
  const subdomain = extractSubdomain(host);

  // No subdomain or root domain — pass through
  if (!subdomain) return NextResponse.next();

  const url = request.nextUrl.clone();
  const incomingPath = url.pathname;

  // Famous tool subdomain → rewrite to /tools/[id]
  const toolId = TOOL_SUBDOMAINS[subdomain];
  if (toolId) {
    // /  → /tools/bmi-calculator
    // /some-path → /tools/bmi-calculator/some-path (e.g. future intent pages)
    url.pathname = incomingPath === '/'
      ? `/tools/${toolId}`
      : `/tools/${toolId}${incomingPath}`;
    return NextResponse.rewrite(url);
  }

  // Category subdomain → rewrite to /zones/[category]
  const zonePath = CATEGORY_SUBDOMAINS[subdomain];
  if (zonePath) {
    url.pathname = incomingPath === '/'
      ? zonePath
      : `${zonePath}${incomingPath}`;
    return NextResponse.rewrite(url);
  }

  // Unknown subdomain — pass through (ops subdomains handled by external services)
  return NextResponse.next();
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
    '/((?!_next/static|_next/image|favicon\\.ico|api/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|woff2?|ttf|otf|css|js)).*)',
  ],
};
