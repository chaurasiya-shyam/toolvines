import { describe, it, expect } from 'vitest';
import { NextRequest } from 'next/server';
import { proxy } from '../proxy';
import { getCategoryLink, getToolLink } from '../lib/site-url';

describe('Proxy & CORS Routing Contract', () => {
  it('returns 204 No Content with CORS headers for OPTIONS preflight requests', () => {
    const req = new NextRequest('https://toolvines.com/categories/developer-tools', {
      method: 'OPTIONS',
      headers: {
        'Origin': 'https://toolvines.com',
        'Access-Control-Request-Method': 'GET',
        'Access-Control-Request-Headers': 'rsc, next-router-state-tree, next-router-prefetch',
      },
    });

    const res = proxy(req);
    expect(res.status).toBe(204);
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe('*');
    expect(res.headers.get('Access-Control-Allow-Methods')).toContain('OPTIONS');
    expect(res.headers.get('Access-Control-Allow-Headers')).toContain('rsc');
  });

  it('does not redirect internal Next.js RSC prefetch requests across subdomains on toolvines.com', () => {
    const req = new NextRequest('https://toolvines.com/categories/developer-tools?_rsc=abc123xyz', {
      headers: {
        host: 'toolvines.com',
        rsc: '1',
      },
    });

    const res = proxy(req);
    // Should proceed with NextResponse.next() (status 200) instead of 301 redirect
    expect(res.status).toBe(200);
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe('*');
  });

  it('handles Next.js 16 next-router-segment-prefetch requests without redirecting', () => {
    const req = new NextRequest('https://toolvines.com/categories/developer-tools?_rsc=sz3D4VP6vsMIDDqG', {
      headers: {
        host: 'toolvines.com',
        'next-router-segment-prefetch': '1',
      },
    });

    const res = proxy(req);
    expect(res.status).toBe(200);
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe('*');
    expect(res.headers.get('Access-Control-Allow-Headers')).toContain('next-router-segment-prefetch');
  });

  it('redirects full-page browser document navigation to dedicated subdomain in production', () => {
    const req = new NextRequest('https://toolvines.com/categories/developer-tools', {
      headers: {
        host: 'toolvines.com',
      },
    });

    const res = proxy(req);
    expect(res.status).toBe(301);
    expect(res.headers.get('Location')).toBe('https://developer.toolvines.com/');
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe('*');
  });

  it('redirects allowed tool paths to tool subdomain for full document requests', () => {
    const req = new NextRequest('https://toolvines.com/tools/image-resizer', {
      headers: {
        host: 'toolvines.com',
      },
    });

    const res = proxy(req);
    expect(res.status).toBe(301);
    expect(res.headers.get('Location')).toBe('https://image-resizer.toolvines.com/');
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe('*');
  });

  it('rewrites category subdomain root to internal category path with CORS', () => {
    const req = new NextRequest('https://developer.toolvines.com/', {
      headers: {
        host: 'developer.toolvines.com',
      },
    });

    const res = proxy(req);
    expect(res.headers.get('x-middleware-rewrite')).toContain('/categories/developer-tools');
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe('*');
  });

  it('reads CloudFront geo header for currency cookie and adds noindex to raw cloudfront.net hosts', () => {
    const req = new NextRequest('https://d123456abcdef.cloudfront.net/tools', {
      headers: {
        host: 'd123456abcdef.cloudfront.net',
        'cloudfront-viewer-country': 'IN',
      },
    });

    const res = proxy(req);
    expect(res.headers.get('X-Robots-Tag')).toBe('noindex, nofollow');
    expect(res.cookies.get('tv_currency')?.value).toContain('INR');
  });

  it('301 redirects top-level tool shorthand paths to canonical /tools/<id> instead of duplicate 200', () => {
    const req = new NextRequest('https://toolvines.com/pdf-merger', {
      headers: {
        host: 'toolvines.com',
      },
    });

    const res = proxy(req);
    expect(res.status).toBe(301);
    expect(res.headers.get('Location')).toBe('https://toolvines.com/tools/pdf-merger');
  });
});

describe('Site URL Link Generation', () => {
  it('returns clean relative path for SSR (isClient = false)', () => {
    expect(getCategoryLink('developer-tools', false)).toBe('/categories/developer-tools');
    expect(getToolLink('image-resizer', false)).toBe('/tools/image-resizer');
  });

  it('resolves dedicated subdomain URLs for client (isClient = true)', () => {
    const catLink = getCategoryLink('developer-tools', true);
    expect(catLink).toContain('developer.');

    const toolLink = getToolLink('image-resizer', true);
    expect(toolLink).toContain('image-resizer.');
  });
});
