export function getLocalCurrencySymbol(): string {
  if (typeof window === 'undefined') {
    return '₹'; // Fallback for SSR
  }

  try {
    // 1. Check timezone
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz) {
      const lowerTz = tz.toLowerCase();
      if (lowerTz.includes('kolkata') || lowerTz.includes('calcutta') || lowerTz.includes('india')) {
        return '₹';
      }
      if (lowerTz.includes('london') || lowerTz.includes('belfast')) {
        return '£';
      }
      if (
        lowerTz.includes('europe') ||
        lowerTz.includes('paris') ||
        lowerTz.includes('berlin') ||
        lowerTz.includes('rome') ||
        lowerTz.includes('madrid') ||
        lowerTz.includes('amsterdam') ||
        lowerTz.includes('brussels')
      ) {
        return '€';
      }
      if (
        lowerTz.includes('tokyo') ||
        lowerTz.includes('osaka') ||
        lowerTz.includes('shanghai') ||
        lowerTz.includes('beijing') ||
        lowerTz.includes('hong_kong')
      ) {
        return '¥';
      }
      if (lowerTz.includes('seoul')) {
        return '₩';
      }
      if (
        lowerTz.includes('america') ||
        lowerTz.includes('australia') ||
        lowerTz.includes('toronto') ||
        lowerTz.includes('vancouver') ||
        lowerTz.includes('sydney')
      ) {
        return '$';
      }
    }

    // 2. Check navigator language/locale
    const locale = navigator.language || (navigator.languages && navigator.languages[0]);
    if (locale) {
      const lang = locale.toLowerCase();
      if (lang.endsWith('-in') || lang === 'hi') return '₹';
      if (lang.endsWith('-gb')) return '£';
      if (lang.endsWith('-jp')) return '¥';
      if (lang.endsWith('-cn')) return '¥';
      if (lang.endsWith('-kr')) return '₩';
      if (lang.endsWith('-us') || lang.endsWith('-ca') || lang.endsWith('-au')) return '$';

      const euroLocales = ['fr', 'de', 'es', 'it', 'nl', 'be', 'at', 'fi', 'gr', 'ie', 'pt'];
      if (euroLocales.some((el) => lang.startsWith(el))) {
        return '€';
      }
    }
  } catch (e) {
    console.error('Error detecting currency symbol, falling back to ₹:', e);
  }

  // Default fallback (for India)
  return '₹';
}

/**
 * Digit grouping for amounts in a currency: 12,34,567 for rupees, 1,234,567 otherwise.
 * Always pass a locale to toLocaleString in tools. The default differs between the build
 * server and the visitor, which makes React throw away the prebuilt page.
 */
export function numberLocale(currencySymbol: string): 'en-IN' | 'en-US' {
  return currencySymbol === '₹' ? 'en-IN' : 'en-US';
}
