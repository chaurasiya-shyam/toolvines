import { describe, it, expect } from 'vitest';
import {
  beautifyHtml,
  beautifyXml,
  buildApiCodeSnippet,
  buildCurlSnippet,
  getColorHarmonies,
  getContrastReport,
  getTailwindShadeScale,
  hexToOklch,
  minifyHtml,
  minifyXml,
  normalizeFullHex,
  parseCurlSnippet,
  parseHttpHeadersAndAudit,
  parseUserAgentStructured,
  suggestAccessibleForeground,
} from '@/lib/developer/dev-web-utils';

describe('dev-web-utils color, markup, HTTP, cURL and UA helpers', () => {
  it('handles partial hex inputs without NaN contrast and suggests AA foreground', () => {
    expect(normalizeFullHex('#4f')).toBeNull();
    expect(normalizeFullHex('#abc')).toBe('#aabbcc');

    const bad = getContrastReport('#4f', '#ffffff');
    expect(bad.valid).toBe(false);
    expect(Number.isNaN(bad.ratio)).toBe(false);

    const low = getContrastReport('#bbbbbb', '#ffffff');
    expect(low.valid).toBe(true);
    expect(low.aaNormal).toBe(false);

    const fixed = suggestAccessibleForeground('#bbbbbb', '#ffffff', 4.5);
    expect(getContrastReport(fixed, '#ffffff').ratio).toBeGreaterThanOrEqual(4.5);
  });

  it('computes OKLCH, harmonies, and 11-step Tailwind shades', () => {
    const [L, C] = hexToOklch('#4f46e5');
    expect(L).toBeGreaterThan(40);
    expect(C).toBeGreaterThan(0.1);

    expect(getColorHarmonies('#4f46e5')).toHaveLength(4);
    const scale = getTailwindShadeScale('#4f46e5');
    expect(scale.map((s) => s.step)).toEqual([50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950]);
  });

  it('preserves <pre> and <script> whitespace in HTML formatting & minification', () => {
    const html = '<div><pre>  line 1\n    indented  </pre><script>const x = 1;\nconst y = 2;</script></div>';
    const pretty = beautifyHtml(html, 2);
    expect(pretty).toContain('  line 1\n    indented  ');

    const mini = minifyHtml(html);
    expect(mini).toContain('<pre>  line 1\n    indented  </pre>');
    expect(mini).toContain('<script>const x = 1;\nconst y = 2;</script>');
  });

  it('indents XML <link> and <meta> tags properly as containers and preserves CDATA', () => {
    const rss = '<rss><channel><title>Feed</title><link>https://example.com</link><item><desc><![CDATA[<b>Raw</b>]]></desc></item></channel></rss>';
    const pretty = beautifyXml(rss, 2);
    expect(pretty).toContain('<link>https://example.com</link>');
    expect(pretty).toContain('<![CDATA[<b>Raw</b>]]>');
    expect(minifyXml(pretty)).toContain('<![CDATA[<b>Raw</b>]]>');
  });

  it('generates clean cURL without trailing backslash when headers empty and round-trips parse', () => {
    const curl = buildCurlSnippet({
      method: 'POST',
      url: 'https://api.example.com/items',
      params: [{ key: 'tag', value: 'a b' }],
      headers: [{ key: 'Authorization', value: "Bearer abc'def" }],
      body: '{"ok":true}',
      showBody: true,
      followRedirects: true,
    });
    expect(curl).toContain('-X POST -L');
    expect(curl).toContain('tag=a%20b');
    expect(curl).toContain("abc'\\''def");

    const bareGet = buildCurlSnippet({
      method: 'GET',
      url: 'https://api.example.com/ping',
      params: [],
      headers: [],
      body: '',
      showBody: false,
    });
    expect(bareGet.endsWith('\\')).toBe(false);

    const parsed = parseCurlSnippet(`curl -X PUT -H "X-Key: 123" -d '{"n":1}' https://example.com/v1`);
    expect(parsed.method).toBe('PUT');
    expect(parsed.url).toBe('https://example.com/v1');
    expect(parsed.headers[0]).toEqual({ key: 'X-Key', value: '123' });
    expect(parsed.body).toBe('{"n":1}');

    const go = buildApiCodeSnippet('go', {
      method: 'GET',
      url: 'https://example.com',
      params: [],
      headers: [{ key: 'Accept', value: 'application/json' }],
      body: '',
      showBody: false,
    });
    expect(go.code).toContain('http.NewRequest');
  });

  it('audits HTTP/2 pseudo-headers and response security flags', () => {
    const res = parseHttpHeadersAndAudit(
      'HTTP/1.1 200 OK\nContent-Type: application/json\nSet-Cookie: sid=abc; Path=/\nAccess-Control-Allow-Origin: *\nAccess-Control-Allow-Credentials: true'
    );
    expect(res.startLine).toBe('HTTP/1.1 200 OK');
    expect(res.findings.some((f) => f.text.includes('HSTS'))).toBe(true);
    expect(res.findings.some((f) => f.text.includes('CORS misconfiguration'))).toBe(true);
    expect(res.findings.some((f) => f.text.includes('HttpOnly / Secure'))).toBe(true);

    const h2 = parseHttpHeadersAndAudit(':method: GET\n:path: /v2/users');
    expect(h2.headers[0].key).toBe(':method');
    expect(h2.headers[0].category).toBe('pseudo');
  });

  it('identifies bots, CLIs, and modern browsers in User-Agent strings', () => {
    const bot = parseUserAgentStructured('Mozilla/5.0 (compatible; GPTBot/1.0; +https://openai.com/gptbot)');
    expect(bot.isBot).toBe(true);
    expect(bot.browser).toContain('GPTBot');

    const curlUa = parseUserAgentStructured('curl/8.4.0');
    expect(curlUa.isBot).toBe(true);
    expect(curlUa.deviceType).toBe('API / CLI Client');

    const ff = parseUserAgentStructured('Mozilla/5.0 (X11; Linux x86_64; rv:126.0) Gecko/20100101 Firefox/126.0');
    expect(ff.browser).toBe('Firefox 126.0');
    expect(ff.engine).toBe('Gecko');
    expect(ff.architecture).toBe('64-bit');
  });
});
