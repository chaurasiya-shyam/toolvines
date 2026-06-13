const DEFAULT_SITE_URL = 'https://toolvines.com';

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
    return parsed.origin;
  } catch {
    return DEFAULT_SITE_URL;
  }
}

export function getSiteUrl() {
  const candidate =
    process.env.NEXT_PUBLIC_APP_URL ||
    process.env.APP_URL ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.SITE_URL;

  if (!candidate) {
    return DEFAULT_SITE_URL;
  }

  return normalize(candidate);
}
