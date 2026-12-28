import { afterEach, describe, expect, test, vi } from 'vitest';
import { isAllowedAiHost, resolveClientIp, UNRESOLVED_VIEWER_IP, validateAiRequestOrigin } from './http-security';

const req = (headers: Record<string, string>, method = 'POST') =>
  new Request('https://toolvines.com/api/ai/process', { method, headers });

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('resolveClientIp on AWS Lambda behind CloudFront', () => {
  test('uses only CloudFront-Viewer-Address and ignores forgeable IP headers', () => {
    vi.stubEnv('AWS_LAMBDA_FUNCTION_NAME', 'tv-api');
    const ip = resolveClientIp(
      req({
        'cloudfront-viewer-address': '198.51.100.21:40112',
        'cf-connecting-ip': '1.1.1.1',
        'x-real-ip': '2.2.2.2',
        'x-vercel-ip': '3.3.3.3',
        'x-forwarded-for': '4.4.4.4, 5.5.5.5',
      }),
    );
    expect(ip).toBe('198.51.100.21');
  });

  test('a forged header without the CloudFront header falls into one shared bucket', () => {
    vi.stubEnv('AWS_LAMBDA_FUNCTION_NAME', 'tv-api');
    expect(resolveClientIp(req({ 'x-real-ip': '9.9.9.9' }))).toBe(UNRESOLVED_VIEWER_IP);
    expect(resolveClientIp(req({ 'cf-connecting-ip': '8.8.8.8' }))).toBe(UNRESOLVED_VIEWER_IP);
  });

  test('parses IPv6 viewer addresses', () => {
    vi.stubEnv('AWS_LAMBDA_FUNCTION_NAME', 'tv-api');
    expect(resolveClientIp(req({ 'cloudfront-viewer-address': '[2001:db8::7]:443' }))).toBe('2001:db8::7');
  });
});

describe('resolveClientIp on Vercel', () => {
  test('uses the Vercel edge header', () => {
    vi.stubEnv('AWS_LAMBDA_FUNCTION_NAME', '');
    vi.stubEnv('VERCEL', '1');
    expect(resolveClientIp(req({ 'x-vercel-forwarded-for': '203.0.113.5', 'cf-connecting-ip': '1.1.1.1' }))).toBe('203.0.113.5');
  });
});

describe('loopback origins', () => {
  test('are trusted for local development', () => {
    vi.stubEnv('AWS_LAMBDA_FUNCTION_NAME', '');
    vi.stubEnv('VERCEL_ENV', '');
    expect(isAllowedAiHost('localhost')).toBe(true);
    expect(validateAiRequestOrigin(req({ origin: 'http://localhost:3000' })).ok).toBe(true);
  });

  test('are refused on the deployed backend', () => {
    vi.stubEnv('AWS_LAMBDA_FUNCTION_NAME', 'tv-api');
    expect(isAllowedAiHost('localhost')).toBe(false);
    expect(isAllowedAiHost('127.0.0.1')).toBe(false);
    expect(validateAiRequestOrigin(req({ origin: 'http://localhost:3000' })).ok).toBe(false);
    expect(validateAiRequestOrigin(req({ origin: 'https://toolvines.com' })).ok).toBe(true);
    expect(validateAiRequestOrigin(req({ origin: 'https://pdf.toolvines.com' })).ok).toBe(true);
  });
});
