import { z } from 'zod';
import {
  MAX_AI_MESSAGE_CHARS,
  MAX_AI_TOTAL_CONTEXT_CHARS,
  aiOptionsSchema,
  isKnownAiTool,
} from './task-specs';

const ALLOWED_HOST_SUFFIX = '.toolvines.com';
export const MAX_AI_BODY_BYTES = 100_000;

function configuredAiHosts(): string[] {
  return (process.env.ALLOWED_AI_HOSTS || '')
    .split(',')
    .map((h) => h.trim().toLowerCase())
    .filter(Boolean);
}

export function isAllowedAiHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  if (
    host === 'toolvines.com' ||
    host.endsWith(ALLOWED_HOST_SUFFIX) ||
    host === 'localhost' ||
    host === '127.0.0.1'
  ) {
    return true;
  }

  return configuredAiHosts().includes(host);
}

function isLoopbackHost(hostname: string): boolean {
  return ['localhost', '127.0.0.1', '[::1]'].includes(hostname.toLowerCase());
}

function isTrustedBrowserUrl(url: URL): boolean {
  if (url.username || url.password) return false;
  if (url.protocol === 'https:') return isAllowedAiHost(url.hostname);
  if (url.protocol !== 'http:') return false;
  if (isLoopbackHost(url.hostname)) return true;
  // Plain http is only for explicitly configured LAN/staging hosts outside production.
  return process.env.NODE_ENV !== 'production' && configuredAiHosts().includes(url.hostname.toLowerCase());
}

/**
 * Validates Origin/Referer/Fetch-Metadata to prevent cross-site quota theft and unauthenticated script scraping.
 */
export function validateAiRequestOrigin(
  request: Request,
): { ok: true } | { ok: false; status: number; message: string } {
  if ((request.headers.get('sec-fetch-site') || '').toLowerCase() === 'cross-site') {
    return { ok: false, status: 403, message: 'Forbidden cross-site request.' };
  }
  const origin = request.headers.get('origin');
  if (origin) {
    try {
      const originUrl = new URL(origin);
      if (!isTrustedBrowserUrl(originUrl)) {
        return { ok: false, status: 403, message: 'Forbidden origin.' };
      }
      return { ok: true };
    } catch {
      return { ok: false, status: 403, message: 'Invalid origin header.' };
    }
  }

  const referer = request.headers.get('referer');
  if (referer) {
    try {
      const refererUrl = new URL(referer);
      if (!isTrustedBrowserUrl(refererUrl)) {
        return { ok: false, status: 403, message: 'Forbidden referer.' };
      }
      return { ok: true };
    } catch {
      return { ok: false, status: 403, message: 'Invalid referer header.' };
    }
  }

  const secFetchSite = (request.headers.get('sec-fetch-site') || '').toLowerCase();
  if (secFetchSite === 'same-origin' || secFetchSite === 'same-site') {
    return { ok: true };
  }

  const isStrictProd =
    process.env.NODE_ENV === 'production' &&
    !process.env.VITEST &&
    request.method !== 'GET';
  if (isStrictProd) {
    return { ok: false, status: 403, message: 'Missing required browser origin.' };
  }

  return { ok: true };
}

/**
 * Resolves viewer IP safely:
 * 1) Tamper-proof CloudFront / Cloudflare / Vercel edge viewer IP headers.
 * 2) Rightmost hop in X-Forwarded-For (proxy-appended, resists client left-side spoofing).
 */
export function resolveClientIp(request: Request): string {
  const cfViewer = request.headers.get('cloudfront-viewer-address');
  if (cfViewer) {
    const bracketedIpv6 = cfViewer.match(/^\[([^\]]+)\]/);
    if (bracketedIpv6?.[1]) return bracketedIpv6[1];
    const lastColon = cfViewer.lastIndexOf(':');
    if (lastColon > 0 && !cfViewer.slice(0, lastColon).includes(':')) {
      return cfViewer.slice(0, lastColon).trim();
    }
    return cfViewer.trim();
  }

  const cfConnecting = request.headers.get('cf-connecting-ip');
  if (cfConnecting) return cfConnecting.trim();

  const vercelIp = request.headers.get('x-vercel-ip');
  if (vercelIp) return vercelIp.trim();

  const realIp = request.headers.get('x-real-ip');
  if (realIp) return realIp.trim();

  const vercelForwarded = request.headers.get('x-vercel-forwarded-for');
  if (vercelForwarded) {
    const parts = vercelForwarded.split(',').map((s) => s.trim()).filter(Boolean);
    if (parts.length > 0) return parts[parts.length - 1];
  }

  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const parts = forwarded.split(',').map((s) => s.trim()).filter(Boolean);
    if (parts.length > 0) return parts[parts.length - 1];
  }

  return '127.0.0.1';
}


export class RequestBodyTooLarge extends Error {}

/** Bound actual streamed bytes, including chunked requests without Content-Length. */
export async function readBoundedJson(request: Request, maxBytes = MAX_AI_BODY_BYTES): Promise<unknown> {
  const length = request.headers.get('content-length');
  if (length !== null && (!/^\d+$/.test(length) || Number(length) > maxBytes)) throw new RequestBodyTooLarge();
  if (!request.body) throw new SyntaxError('Empty JSON payload');
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let bytes = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > maxBytes) {
        void reader.cancel().catch(() => {});
        throw new RequestBodyTooLarge();
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const data = new Uint8Array(bytes);
  let offset = 0;
  for (const chunk of chunks) { data.set(chunk, offset); offset += chunk.byteLength; }
  return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(data)) as unknown;
}

export async function readBoundedJsonObject(request: Request, maxBytes = MAX_AI_BODY_BYTES): Promise<Record<string, unknown>> {
  const parsed = await readBoundedJson(request, maxBytes);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new SyntaxError('Object required');
  return parsed as Record<string, unknown>;
}

export function checkBodySizeLimit(request: Request): boolean {
  const rawLen = request.headers.get('content-length');
  if (!rawLen) return true;
  const len = Number.parseInt(rawLen, 10);
  if (Number.isFinite(len) && len > MAX_AI_BODY_BYTES) {
    return false;
  }
  return true;
}

export async function verifyOptionalTurnstile(request: Request, token?: string): Promise<boolean> {
  const secret = (process.env.CF_TURNSTILE_SECRET_KEY || '').trim();
  if (!secret || process.env.VITEST) return true;
  if (!token) return false;
  try {
    const ip = resolveClientIp(request);
    const body = new URLSearchParams({ secret, response: token, remoteip: ip });
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body,
    });
    const json = (await res.json()) as { success?: boolean };
    return Boolean(json.success);
  } catch {
    return false;
  }
}

export function sanitizePromptText(prompt: string, maxLength = 16000): string {
  const stripped = prompt.replace(/\0/g, '').trim();
  return stripped.length > maxLength ? stripped.slice(0, maxLength) : stripped;
}

const chatMessageSchema = z.object({
  role: z.enum(['user', 'assistant']),
  content: z.string().min(1).max(MAX_AI_MESSAGE_CHARS),
});

export const aiProcessRequestSchema = z
  .object({
    tool: z
      .string()
      .min(1, { message: 'tool parameter is required and cannot be empty' })
      .max(80)
      .refine((val) => isKnownAiTool(val), { message: 'Unsupported AI tool identifier.' }),
    prompt: z.string().max(24000).optional(),
    mode: z.enum(['generate', 'chat', 'json']).optional(),
    options: aiOptionsSchema.optional(),
    initialDraft: z.string().max(MAX_AI_MESSAGE_CHARS).optional(),
    messages: z.array(chatMessageSchema).max(10).optional(),
    turnstileToken: z.string().max(4096).optional(),
  })
  .superRefine((data, ctx) => {
    const hasPrompt = Boolean(data.prompt && data.prompt.trim().length > 0);
    const hasMessages = Boolean(data.messages && data.messages.length > 0);
    if (!hasPrompt && !hasMessages) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Either prompt or messages must be non-empty.',
        path: ['prompt'],
      });
      return;
    }

    const combinedText = [
      data.prompt || '',
      data.initialDraft || '',
      ...(data.messages || []).map((m) => m.content),
    ].join('\n');

    if (combinedText.length > MAX_AI_TOTAL_CONTEXT_CHARS) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Combined input exceeds maximum allowed ${MAX_AI_TOTAL_CONTEXT_CHARS} characters.`,
        path: ['prompt'],
      });
    }

    if (/(.)\1{250,}/.test(combinedText)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Input rejected due to excessive repeated characters.',
        path: ['prompt'],
      });
    }
  });
