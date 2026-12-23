import crypto from 'crypto';

const COOKIE_NAME = 'tv_ai_sid';

function getSessionSecret(secretOverride?: string): string {
  const override = (secretOverride || '').trim();
  if (override) return override;

  const envSecret = (
    process.env.AI_SESSION_SECRET ||
    process.env.ORIGIN_VERIFY_SECRET ||
    process.env.UPSTASH_REDIS_REST_TOKEN ||
    ''
  ).trim();
  if (envSecret) return envSecret;
  return 'toolvines-default-runtime-session-key';
}

function signId(id: string, secretOverride?: string): string {
  return crypto
    .createHmac('sha256', getSessionSecret(secretOverride))
    .update(id)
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
  const cookieHeader = request.headers.get('cookie');
  if (!cookieHeader) return null;

  const cookies = cookieHeader.split(';');
  for (const part of cookies) {
    const trimmed = part.trim();
    if (!trimmed.startsWith(`${cookieName}=`)) continue;
    const rawVal = trimmed.slice(cookieName.length + 1).trim();
    const dotIdx = rawVal.lastIndexOf('.');
    if (dotIdx <= 0) continue;
    const id = rawVal.slice(0, dotIdx);
    const sig = rawVal.slice(dotIdx + 1);
    if (!idPattern.test(id)) continue;
    if (safeEqualToken(signId(id, secretOverride), sig)) {
      return id;
    }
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
  const id = options.id || crypto.randomBytes(16).toString('base64url');
  const sig = signId(id, options.secretOverride);
  const isProd = process.env.NODE_ENV === 'production' && !process.env.VITEST;
  const attrs = [
    `${options.cookieName}=${id}.${sig}`,
    `Path=${options.path}`,
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${Math.max(0, Math.round(options.maxAgeSeconds))}`,
    ...(isProd ? ['Secure'] : []),
  ];
  return { id, cookieHeader: attrs.join('; ') };
}

export function clearCookieHeader(cookieName: string, path: string): string {
  const isProd = process.env.NODE_ENV === 'production' && !process.env.VITEST;
  return [
    `${cookieName}=`,
    `Path=${path}`,
    'HttpOnly',
    'SameSite=Lax',
    'Max-Age=0',
    ...(isProd ? ['Secure'] : []),
  ].join('; ');
}

export function extractSignedAiSessionId(request: Request): string | null {
  return extractSignedCookie(request, COOKIE_NAME, undefined, /^[a-zA-Z0-9_-]{12,64}$/);
}

export function createSignedAiSessionCookie(): { id: string; cookieHeader: string } {
  return createSignedCookie({
    cookieName: COOKIE_NAME,
    path: '/api/ai',
    maxAgeSeconds: 2592000,
  });
}
