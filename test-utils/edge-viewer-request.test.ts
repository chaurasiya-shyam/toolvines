import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

type EdgeRequest = { uri: string; headers: Record<string, { value: string }>; querystring: Record<string, { value: string }> };
type EdgeResult = EdgeRequest & { statusCode?: number; headers: Record<string, { value: string }> };

/** Loads the CloudFront Function with a stub KVS that returns the given entries. */
function loadHandler(kvs: Record<string, string> = {}) {
  const source = readFileSync(resolve(__dirname, '../infra/edge/viewer-request.js'), 'utf8').replace(
    "import cf from 'cloudfront';",
    '',
  );
  const cf = { kvs: () => ({ get: async (key: string) => (key in kvs ? kvs[key] : Promise.reject(new Error('missing'))) }) };
  // eslint-disable-next-line @typescript-eslint/no-implied-eval
  return new Function('cf', `${source}\nreturn handler;`)(cf) as (event: { request: EdgeRequest }) => Promise<EdgeResult>;
}

const run = (uri: string, host = 'toolvines.com', kvs: Record<string, string> = {}) =>
  loadHandler(kvs)({ request: { uri, headers: { host: { value: host } }, querystring: {} } });

describe('edge viewer-request canonical redirects', () => {
  it.each([
    ['/compress-jpg-to-50kb', '/compress-jpg-to/50kb'],
    ['/compress-jpeg-to-20kb', '/compress-jpg-to/20kb'],
    ['/compress-png-to-300kb', '/compress-png-to/300kb'],
    ['/image-to/40kb', '/compress-image-to/40kb'],
    ['/image-to-40kb', '/compress-image-to/40kb'],
    ['/jpeg-to-png', '/jpg-to-png'],
    ['/png-to-jpeg', '/png-to-jpg'],
    ['/tif-to-jpg', '/tiff-to-jpg'],
    ['/tiff-to-tif', '/tools/universal-image-converter'],
    ['/tools/pdf-unlocker/', '/tools/pdf-unlocker'],
  ])('%s -> 301 %s', async (from, to) => {
    const res = await run(from);
    expect(res.statusCode).toBe(301);
    expect(res.headers.location.value).toBe(to);
  });

  it.each(['/jpg-to-jpeg', '/jpeg-to-jpg', '/jpg-to-png', '/compress-jpg-to/50kb', '/compress-signature-to-20kb', '/word-to-pdf'])(
    'serves canonical page %s from S3',
    async (uri) => {
      const res = await run(uri);
      expect(res.statusCode).toBeUndefined();
      expect(res.uri).toBe(`${uri}.html`);
    },
  );

  it('leaves assets with a trailing slash alone apart from normalizing', async () => {
    const res = await run('/_next/static/chunks/');
    expect(res.statusCode).toBeUndefined();
  });

  it('uses the KVS legacy redirect map', async () => {
    const res = await run('/unlock-pdf', 'toolvines.com', { 'r301:/unlock-pdf': '/tools/pdf-unlocker' });
    expect(res.statusCode).toBe(301);
    expect(res.headers.location.value).toBe('/tools/pdf-unlocker');
  });
});
