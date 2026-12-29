import { afterEach, describe, expect, test, vi } from 'vitest';
import { createSignedCookie, extractSignedCookie, hasSessionSigningSecret } from './session-token';
import { readBoundedJson, readBoundedJsonObject, RequestBodyTooLarge, validateAiRequestOrigin } from './http-security';

const requestFor = (cookie: string) => new Request('https://toolvines.com/api/admin/session', { headers: { cookie } });
const secret = 'a-test-secret-that-is-not-a-production-key';
const now = new Date('2026-12-28T00:00:00Z');

afterEach(() => { vi.useRealTimers(); vi.unstubAllEnvs(); });

describe('server-side signed cookie protocol', () => {
  test('checks expiry, issuance time, signature and intended cookie name', () => {
    vi.useFakeTimers();
    vi.setSystemTime(now);
    const result = createSignedCookie({ cookieName: 'one', path: '/', maxAgeSeconds: 10, secretOverride: secret });
    const pair = result.cookieHeader.split(';')[0];
    expect(extractSignedCookie(requestFor(pair), 'one', secret)).toBe(result.id);
    expect(extractSignedCookie(requestFor(pair.replace('one=', 'two=')), 'two', secret)).toBeNull();
    expect(extractSignedCookie(requestFor(pair), 'one', secret + '-rotated')).toBeNull();
    // Small clock differences between server instances are tolerated.
    vi.setSystemTime(+now - 1000);
    expect(extractSignedCookie(requestFor(pair), 'one', secret)).toBe(result.id);
    vi.setSystemTime(+now - 61_000);
    expect(extractSignedCookie(requestFor(pair), 'one', secret)).toBeNull();
    vi.setSystemTime(+now + 10000);
    expect(extractSignedCookie(requestFor(pair), 'one', secret)).toBeNull();
  });

  test('production without a configured key fails closed', () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('VITEST', '');
    vi.stubEnv('AI_SESSION_SECRET', '');
    vi.stubEnv('ORIGIN_VERIFY_SECRET', '');
    expect(hasSessionSigningSecret()).toBe(false);
    expect(() => createSignedCookie({ cookieName: 'one', path: '/', maxAgeSeconds: 10 })).toThrow();
    vi.stubEnv('AI_SESSION_SECRET', secret);
    expect(hasSessionSigningSecret()).toBe(true);
    expect(createSignedCookie({ cookieName: 'one', path: '/', maxAgeSeconds: 10 }).cookieHeader).toContain('Secure');
  });
});

describe('input boundary', () => {
  test('bounds actual chunked bytes with no trustworthy header', async () => {
    const req = new Request('https://toolvines.com/api/ai/process', { method: 'POST', body: JSON.stringify({ x: 'अ'.repeat(20) }) });
    expect(req.headers.get('content-length')).toBeNull();
    await expect(readBoundedJson(req, 50)).rejects.toBeInstanceOf(RequestBodyTooLarge);
    await expect(readBoundedJsonObject(new Request(req.url, { method: 'POST', body: 'null' }))).rejects.toThrow();
    await expect(readBoundedJson(new Request(req.url, { method: 'POST', body: '{"ok":true}' }), 11)).resolves.toEqual({ ok: true });
  });
  test('rejects disallowed origins and cross-site fetch metadata', () => {
    const origin = (o: string) => new Request('https://toolvines.com/api/ai/process', { method: 'POST', headers: { origin: o } });
    expect(validateAiRequestOrigin(origin('https://pdf.toolvines.com')).ok).toBe(true);
    expect(validateAiRequestOrigin(origin('http://toolvines.com')).ok).toBe(false);
    expect(validateAiRequestOrigin(origin('http://[::1]:3000')).ok).toBe(true);
    vi.stubEnv('ALLOWED_AI_HOSTS', '192.168.1.20');
    expect(validateAiRequestOrigin(origin('http://192.168.1.20:3000')).ok).toBe(true);
    vi.stubEnv('NODE_ENV', 'production');
    expect(validateAiRequestOrigin(origin('http://192.168.1.20:3000')).ok).toBe(false);
    vi.unstubAllEnvs();
    expect(validateAiRequestOrigin(origin('https://toolvines.com.evil.test')).ok).toBe(false);
    expect(validateAiRequestOrigin(new Request('https://toolvines.com/api/ai/process', { method: 'POST', headers: { origin: 'https://toolvines.com', 'sec-fetch-site': 'cross-site' } })).ok).toBe(false);
  });
});
