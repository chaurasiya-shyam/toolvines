import crypto from 'crypto';

const COOKIE_NAME = 'tv_ai_sid';

function getSessionSecret(): string {
  const envSecret = (
    process.env.AI_SESSION_SECRET ||
    process.env.ORIGIN_VERIFY_SECRET ||
    process.env.UPSTASH_REDIS_REST_TOKEN ||
    ''
  ).trim();
  if (envSecret) return envSecret;
  return 'toolvines-default-runtime-session-key';
}

function signId(id: string): string {
  return crypto
    .createHmac('sha256', getSessionSecret())
    .update(id)
    .digest('base64url');
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function extractSignedAiSessionId(request: Request): string | null {
  const cookieHeader = request.headers.get('cookie');
  if (!cookieHeader) return null;

  const cookies = cookieHeader.split(';');
  for (const part of cookies) {
    const trimmed = part.trim();
    if (!trimmed.startsWith(`${COOKIE_NAME}=`)) continue;
    const rawVal = trimmed.slice(COOKIE_NAME.length + 1).trim();
    const dotIdx = rawVal.lastIndexOf('.');
    if (dotIdx <= 0) continue;
    const id = rawVal.slice(0, dotIdx);
    const sig = rawVal.slice(dotIdx + 1);
    if (!/^[a-zA-Z0-9_-]{12,64}$/.test(id)) continue;
    if (safeEqual(signId(id), sig)) {
      return id;
    }
  }
  return null;
}

export function createSignedAiSessionCookie(): { id: string; cookieHeader: string } {
  const id = crypto.randomBytes(16).toString('base64url');
  const sig = signId(id);
  const isProd = process.env.NODE_ENV === 'production' && !process.env.VITEST;
  const attrs = [
    `${COOKIE_NAME}=${id}.${sig}`,
    'Path=/api/ai',
    'HttpOnly',
    'SameSite=Lax',
    'Max-Age=2592000',
    ...(isProd ? ['Secure'] : []),
  ];
  return { id, cookieHeader: attrs.join('; ') };
}
