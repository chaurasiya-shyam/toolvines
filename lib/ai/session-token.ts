import crypto from 'crypto';

const COOKIE_NAME = 'tv_ai_sid';
const LOCAL_SECRET = crypto.randomBytes(32);
const MAX_COOKIE_LIFETIME_SECONDS = 366 * 86400;
/** Tolerate small clock differences between server instances. */
const CLOCK_SKEW_SECONDS = 60;

function isProduction(): boolean {
  return process.env.NODE_ENV === 'production' && !process.env.VITEST;
}

function getSessionSecret(secretOverride?: string): string | Buffer | null {
  const secret = (secretOverride ?? (
    process.env.AI_SESSION_SECRET || process.env.ORIGIN_VERIFY_SECRET || ''
  )).trim();
  if (secret && (!isProduction() || Buffer.byteLength(secret) >= 32)) return secret;
  return isProduction() ? null : LOCAL_SECRET;
}

export function hasSessionSigningSecret(): boolean {
  return getSessionSecret() !== null;
}

function signPayload(cookieName: string, payload: string, secret: string | Buffer): string {
  return crypto.createHmac('sha256', secret)
    .update(JSON.stringify(['toolvines-cookie-v2', cookieName, payload]))
    .digest('base64url');
}

export function safeEqualToken(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function extractSignedCookie(
  request: Request,
  cookieName: string,
  secretOverride?: string,
  idPattern = /^[a-zA-Z0-9_.:-]{8,96}$/,
): string | null {
  const secret = getSessionSecret(secretOverride);
  if (!secret) return null;
  const cookieHeader = request.headers.get('cookie');
  if (!cookieHeader) return null;
  const now = Math.floor(Date.now() / 1000);
  for (const part of cookieHeader.split(';')) {
    const trimmed = part.trim();
    if (!trimmed.startsWith(`${cookieName}=`)) continue;
    const value = trimmed.slice(cookieName.length + 1).trim();
    if (value.length > 512) continue;
    const match = /^v2\.([A-Za-z0-9_.:-]{8,96})\.(\d{1,12})\.(\d{1,12})\.([A-Za-z0-9_-]{43})$/.exec(value);
    if (!match) continue;
    const [, id, issuedRaw, expiresRaw, sig] = match;
    const issued = Number(issuedRaw);
    const expires = Number(expiresRaw);
    if (!idPattern.test(id) || issued > now + CLOCK_SKEW_SECONDS || expires <= now ||
        expires <= issued || expires - issued > MAX_COOKIE_LIFETIME_SECONDS) continue;
    if (safeEqualToken(signPayload(cookieName, `v2.${id}.${issuedRaw}.${expiresRaw}`, secret), sig)) return id;
  }
  return null;
}

export function createSignedCookie(options: {
  cookieName: string;
  id?: string;
  path: string;
  maxAgeSeconds: number;
  secretOverride?: string;
}): { id: string; cookieHeader: string } {
  const secret = getSessionSecret(options.secretOverride);
  if (!secret) throw new Error('Session signing is not configured.');
  const id = options.id || crypto.randomBytes(16).toString('base64url');
  const lifetime = Math.round(options.maxAgeSeconds);
  if (!/^[a-zA-Z0-9_.:-]{8,96}$/.test(id) || !Number.isSafeInteger(lifetime) ||
      lifetime <= 0 || lifetime > MAX_COOKIE_LIFETIME_SECONDS) throw new Error('Invalid session parameters.');
  const issued = Math.floor(Date.now() / 1000);
  const payload = `v2.${id}.${issued}.${issued + lifetime}`;
  const sig = signPayload(options.cookieName, payload, secret);
  return { id, cookieHeader: [
    `${options.cookieName}=${payload}.${sig}`, `Path=${options.path}`, 'HttpOnly',
    'SameSite=Lax', `Max-Age=${lifetime}`, ...(isProduction() ? ['Secure'] : []),
  ].join('; ') };
}

export function clearCookieHeader(cookieName: string, path: string): string {
  return [`${cookieName}=`, `Path=${path}`, 'HttpOnly', 'SameSite=Lax', 'Max-Age=0',
    ...(isProduction() ? ['Secure'] : []),
  ].join('; ');
}

export function extractSignedAiSessionId(request: Request): string | null {
  return extractSignedCookie(request, COOKIE_NAME, undefined, /^[a-zA-Z0-9_-]{12,64}$/);
}

export function createSignedAiSessionCookie(): { id: string; cookieHeader: string } {
  return createSignedCookie({ cookieName: COOKIE_NAME, path: '/api/ai', maxAgeSeconds: 2592000 });
}
