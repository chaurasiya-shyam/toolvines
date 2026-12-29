import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import React from 'react';

const { usePathnameMock } = vi.hoisted(() => ({
  usePathnameMock: vi.fn(() => '/tools/json-formatter'),
}));

vi.mock('next/navigation', () => ({
  usePathname: usePathnameMock,
  useSearchParams: () => new URLSearchParams(),
}));

import { AdSenseScript } from '@/components/ads/AdSenseScript';
import { AdSlot } from '@/components/ads/AdSlot';
import { ToolEngagementBar } from '@/components/tools/shared/ToolEngagementBar';
import {
  isAdExcludedRoute,
  shouldRenderAdSenseScript,
  shouldRenderAdSlot,
} from '@/lib/ads/config';

describe('AdSense policy guards & UI components', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.setItem('tv_consent_v1', JSON.stringify({ analytics: false, ads: true }));
    vi.spyOn(Intl, 'DateTimeFormat').mockImplementation((() => ({ resolvedOptions: () => ({ timeZone: 'Asia/Kolkata' }) })) as any);
    usePathnameMock.mockReturnValue('/categories/pdf-tools');
    document.head.querySelectorAll('#tv-google-adsense-script').forEach((el) => el.remove());
    delete (window as unknown as { adsbygoogle?: unknown[] }).adsbygoogle;
  });

  afterEach(() => {
    cleanup();
    process.env = { ...originalEnv };
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    localStorage.removeItem('tv_consent_v1');
  });

  test('excludes ads and AdSense script from embed, admin, dashboard, and legal pages', () => {
    process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID = 'ca-pub-1234567890123456';
    process.env.NEXT_PUBLIC_ADS_ENABLED = 'true';
    process.env.NEXT_PUBLIC_ADSENSE_SLOT_BELOW_TOOL = '9876543210';

    expect(isAdExcludedRoute('/embed/json-formatter')).toBe(true);
    expect(isAdExcludedRoute('/admin')).toBe(true);
    expect(isAdExcludedRoute('/dashboard')).toBe(true);
    expect(isAdExcludedRoute('/privacy')).toBe(true);
    expect(isAdExcludedRoute('/cookie-policy')).toBe(true);
    expect(isAdExcludedRoute('/tools/json-formatter')).toBe(true);
    expect(isAdExcludedRoute('/')).toBe(false);

    expect(shouldRenderAdSenseScript('/embed/json-formatter', true)).toBe(false);
    expect(shouldRenderAdSenseScript('/admin', true)).toBe(false);
    expect(shouldRenderAdSenseScript('/tools/json-formatter', false)).toBe(false);
    expect(shouldRenderAdSenseScript('/tools/json-formatter', true)).toBe(false)
    expect(shouldRenderAdSenseScript('/categories/pdf-tools', true)).toBe(true);

    expect(shouldRenderAdSlot('below-tool', '/privacy')).toBe(false);
    expect(shouldRenderAdSlot('below-tool', '/tools/json-formatter')).toBe(false)
    expect(shouldRenderAdSlot('below-tool', '/categories/pdf-tools')).toBe(true);
  });

  test('AdSlot renders nothing when disabled and pushes adsbygoogle once when enabled', () => {
    process.env.NEXT_PUBLIC_ADS_ENABLED = 'false';
    process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID = 'ca-pub-1234567890123456';
    process.env.NEXT_PUBLIC_ADSENSE_SLOT_BELOW_TOOL = '9876543210';

    const disabledRender = render(React.createElement(AdSlot, { placement: 'below-tool' }));
    expect(disabledRender.container.firstChild).toBeNull();
    cleanup();

    process.env.NEXT_PUBLIC_ADS_ENABLED = 'true';
    const enabledRender = render(React.createElement(AdSlot, { placement: 'below-tool' }));
    const ins = enabledRender.container.querySelector('ins.adsbygoogle');
    expect(ins).not.toBeNull();
    expect(ins?.getAttribute('data-ad-client')).toBe('ca-pub-1234567890123456');
    expect(ins?.getAttribute('data-ad-slot')).toBe('9876543210');
    expect((window as unknown as { adsbygoogle?: unknown[] }).adsbygoogle?.length).toBe(1);
  });

  test('AdSenseScript appends script tag cleanly once on eligible pages and skips embeds', () => {
    process.env.NEXT_PUBLIC_ADS_ENABLED = 'true';
    process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID = 'ca-pub-1234567890123456';
    usePathnameMock.mockReturnValue('/embed/json-formatter');
    render(React.createElement(AdSenseScript, { indexable: true }));
    expect(document.getElementById('tv-google-adsense-script')).toBeNull();
    cleanup();

    usePathnameMock.mockReturnValue('/categories/pdf-tools');
    render(React.createElement(AdSenseScript, { indexable: true }));
    const scriptEl = document.getElementById('tv-google-adsense-script') as HTMLScriptElement | null;
    expect(scriptEl).not.toBeNull();
    expect(scriptEl?.src).toContain('ca-pub-1234567890123456');
  });

  test('rejecting ads prevents scripts and slots even with configuration', () => {
    process.env.NEXT_PUBLIC_ADS_ENABLED = 'true';
    process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID = 'ca-pub-1234567890123456';
    process.env.NEXT_PUBLIC_ADSENSE_SLOT_BELOW_TOOL = '9876543210';
    localStorage.setItem('tv_consent_v1', JSON.stringify({ analytics: false, ads: false }));
    render(React.createElement(AdSenseScript, { indexable: true }));
    expect(document.getElementById('tv-google-adsense-script')).toBeNull();
    expect(render(React.createElement(AdSlot, { placement: 'below-tool' })).container.firstChild).toBeNull();
  });

  test('ToolEngagementBar supports voting and plain-text comments cleanly', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.startsWith('/api/engagement?')) {
        return new Response(
          JSON.stringify({
            ok: true,
            summary: {
              toolId: 'json-formatter',
              likes: 10,
              dislikes: 1,
              starSum: 18,
              starCount: 4,
              avgRating: 4.5,
              totalComments: 0,
              comments: [],
              viewerVote: { reaction: null, stars: null },
            },
          }),
          { status: 200 },
        );
      }
      if (url === '/api/engagement/vote' && init?.method === 'POST') {
        return new Response(
          JSON.stringify({
            ok: true,
            summary: {
              toolId: 'json-formatter',
              likes: 11,
              dislikes: 1,
              starSum: 23,
              starCount: 12,
              avgRating: 4.6,
              totalComments: 0,
              comments: [],
              viewerVote: { reaction: 'like', stars: 5 },
            },
          }),
          { status: 200 },
        );
      }
      return new Response(JSON.stringify({ ok: false }), { status: 400 });
    });

    vi.stubGlobal('fetch', fetchMock);

    render(
      React.createElement(ToolEngagementBar, {
        toolId: 'json-formatter',
        toolName: 'JSON Formatter',
      }),
    );

    const likeBtn = await screen.findByRole('button', { name: /^Yes, JSON Formatter was helpful/i });
    // Ten or fewer: no numbers yet.
    expect(likeBtn.textContent).toBe('Yes');
    expect(screen.getByRole('button', { name: /was not helpful/i }).textContent).toBe('No');

    fireEvent.click(likeBtn);
    await waitFor(() => expect(likeBtn).toHaveAttribute('aria-pressed', 'true'));
    // More than ten: the numbers appear.
    expect(likeBtn.textContent).toBe('11');
    expect(screen.getByText('4.6 (12)')).toBeInTheDocument();

    const commentsToggle = screen.getByRole('button', { name: 'Comments' });
    fireEvent.click(commentsToggle);
    expect(screen.getByPlaceholderText(/Your comment or tip/i)).toBeInTheDocument();
  });
});
