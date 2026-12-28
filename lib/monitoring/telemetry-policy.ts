// Finite endpoint labels only: never transmit a URL, route, request body, or error text.
const internal = {
  '/api/ai/process': 'ai-process', '/api/ai/stream': 'ai-stream', '/api/ai/status': 'ai-status',
  '/api/countries': 'countries', '/api/worldbank': 'worldbank',
  '/api/geocoding/reverse': 'reverse-geocoding', '/api/network/geolocate': 'network-geolocate',
  '/api/satellite-data': 'satellites', '/api/space/launches': 'space-launches',
  '/api/blog/posts': 'blog-list',
} as const;
const external = {
  'open.er-api.com': 'exchange-rates', 'api.frankfurter.dev': 'frankfurter',
  'api.wheretheiss.at': 'iss', 'll.thespacedevs.com': 'space-devs',
  'fdo.rocketlaunch.live': 'rocket-launches', 'cloudflare-dns.com': 'cloudflare-dns',
  'freeipapi.com': 'free-ip-api', 'ipwho.is': 'ipwhois',
} as const;
type Endpoint = (typeof internal)[keyof typeof internal] | (typeof external)[keyof typeof external];
const endpoints = new Set<string>([...Object.values(internal), ...Object.values(external)]);

export function endpointForUrl(rawUrl: string, origin = 'https://toolvines.com'): Endpoint | null {
  try {
    const url = new URL(rawUrl, origin);
    if (url.username || url.password) return null;
    if (url.origin === new URL(origin).origin && Object.hasOwn(internal, url.pathname)) {
      return internal[url.pathname as keyof typeof internal];
    }
    if (url.protocol === 'https:' && !url.port && Object.hasOwn(external, url.hostname)) {
      return external[url.hostname as keyof typeof external];
    }
  } catch { /* unknown URLs never generate reports */ }
  return null;
}

export type OutageEvent = {
  endpoint: Endpoint;
  kind: 'network' | 'http';
  status?: number;
};

export function isOutageStatus(status: number): boolean {
  return status === 404 || (Number.isInteger(status) && status >= 500 && status <= 599);
}

export function validateOutageEvent(value: unknown): OutageEvent | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const v = value as Record<string, unknown>;
  if (Object.keys(v).some(key => key !== 'endpoint' && key !== 'kind' && key !== 'status')) return null;
  if (typeof v.endpoint !== 'string' || !endpoints.has(v.endpoint)) return null;
  if (v.kind === 'network' && !Object.hasOwn(v, 'status')) return { endpoint: v.endpoint as Endpoint, kind: 'network' };
  if (v.kind === 'http' && typeof v.status === 'number' && isOutageStatus(v.status)) {
    return { endpoint: v.endpoint as Endpoint, kind: 'http', status: v.status };
  }
  return null;
}
