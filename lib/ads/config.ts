export type AdPlacement =
  | 'sidebar-top'
  | 'below-tool'
  | 'footer-banner'
  | 'category-mid'
  | 'blog-bottom'
  | 'home-mid';

const AD_EXCLUDED_EXACT_OR_PREFIXES = [
  '/embed',
  '/admin',
  '/dashboard',
  '/auth',
  '/privacy',
  '/terms',
  '/cookie-policy',
  '/disclaimer',
  '/contact',
  '/editorial-policy',
  '/ai-usage-policy',
  '/404',
  '/not-found',
] as const;

export function normalizeAdPathname(pathname: string | null | undefined): string {
  if (!pathname) return '/';
  const clean = pathname.split('?')[0]?.split('#')[0] || '/';
  if (clean.length > 1 && clean.endsWith('/')) {
    return clean.slice(0, -1);
  }
  return clean;
}

export function isAdExcludedRoute(pathname: string | null | undefined): boolean {
  const normalized = normalizeAdPathname(pathname);
  return AD_EXCLUDED_EXACT_OR_PREFIXES.some(
    (prefix) => normalized === prefix || normalized.startsWith(`${prefix}/`),
  );
}

export function getAdSenseClientId(): string {
  return (process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID ?? '').trim();
}

export function isValidAdSenseClientId(clientId: string): boolean {
  return /^ca-pub-\d{10,20}$/.test(clientId.trim());
}

export function areAdsEnabled(): boolean {
  return process.env.NEXT_PUBLIC_ADS_ENABLED === 'true';
}

export function getAdSenseSlotId(placement: AdPlacement): string {
  const slotMap: Record<AdPlacement, string> = {
    'below-tool': (process.env.NEXT_PUBLIC_ADSENSE_SLOT_BELOW_TOOL ?? '').trim(),
    'footer-banner': (
      process.env.NEXT_PUBLIC_ADSENSE_SLOT_LOWER_CONTENT ??
      process.env.NEXT_PUBLIC_ADSENSE_SLOT_FOOTER ??
      ''
    ).trim(),
    'category-mid': (process.env.NEXT_PUBLIC_ADSENSE_SLOT_CATEGORY ?? '').trim(),
    'blog-bottom': (process.env.NEXT_PUBLIC_ADSENSE_SLOT_BLOG ?? '').trim(),
    'home-mid': (process.env.NEXT_PUBLIC_ADSENSE_SLOT_HOME ?? '').trim(),
    'sidebar-top': (process.env.NEXT_PUBLIC_ADSENSE_SLOT_SIDEBAR ?? '').trim(),
  };
  return slotMap[placement] ?? '';
}

export function shouldRenderAdSenseScript(pathname: string | null | undefined, indexable = true): boolean {
  if (!indexable) return false;
  if (isAdExcludedRoute(pathname)) return false;
  return isValidAdSenseClientId(getAdSenseClientId());
}

export function shouldRenderAdSlot(placement: AdPlacement, pathname: string | null | undefined): boolean {
  if (!areAdsEnabled()) return false;
  if (isAdExcludedRoute(pathname)) return false;
  const clientId = getAdSenseClientId();
  const slotId = getAdSenseSlotId(placement);
  return isValidAdSenseClientId(clientId) && Boolean(slotId);
}
