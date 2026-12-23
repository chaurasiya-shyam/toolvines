/**
 * Pages are built once and opened later by people in other time zones and locales.
 * React discards the prebuilt HTML when a tool's first render differs from it, which
 * makes the page flash and slows it down. Each tool is rendered here as the build
 * server and as a visitor in India months later, and both results must match.
 */
import { Writable } from 'node:stream';
import { renderToPipeableStream } from 'react-dom/server';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { toolRenderers } from '@/components/tools/registry';
import { tools as catalog } from '@/lib/catalog';

// The shared mock renders nothing on the server. Use real lazy loading instead.
vi.mock('next/dynamic', async () => {
  const React = await import('react');
  return {
    default: (loader: () => Promise<any>, options?: { ssr?: boolean; loading?: () => React.ReactNode }) => {
      if (options?.ssr === false) return () => options.loading?.() ?? null;
      const Lazy = React.lazy(async () => {
        const loaded = await loader();
        return { default: loaded.default ?? loaded };
      });
      return (props: any) => React.createElement(React.Suspense, { fallback: null }, React.createElement(Lazy, props));
    },
  };
});

const SHARD_TIMEOUT_MS = 60_000;

const realNumberFormat = Number.prototype.toLocaleString;
const realDate = {
  toLocaleString: Date.prototype.toLocaleString,
  toLocaleDateString: Date.prototype.toLocaleDateString,
  toLocaleTimeString: Date.prototype.toLocaleTimeString,
};
const realTimeZone = process.env.TZ;

let defaultLocale = 'en-US';

function become(visitor: 'server' | 'visitor') {
  const isServer = visitor === 'server';
  defaultLocale = isServer ? 'en-US' : 'en-IN';
  process.env.TZ = isServer ? 'UTC' : 'Asia/Kolkata';
  vi.setSystemTime(new Date(isServer ? '2026-01-15T20:10:00Z' : '2027-06-22T03:45:30Z'));
  let seed = isServer ? 0.11 : 0.73;
  vi.spyOn(Math, 'random').mockImplementation(() => (seed = (seed * 7.31 + 0.137) % 1));
}

function render(element: React.ReactElement): Promise<string> {
  return new Promise((resolve, reject) => {
    let html = '';
    const sink = new Writable({
      write(chunk, _encoding, done) {
        html += chunk;
        done();
      },
      final(done) {
        resolve(html);
        done();
      },
    });
    const stream = renderToPipeableStream(element, {
      onAllReady: () => stream.pipe(sink),
      onShellError: reject,
      onError: () => undefined,
    });
  });
}

function firstDifference(a: string, b: string): string {
  if (a === b) return '';
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  return `server: …${a.slice(Math.max(0, i - 60), i + 50)}…\nvisitor: …${b.slice(Math.max(0, i - 60), i + 50)}…`;
}

describe('first render matches the prebuilt page', () => {
  beforeAll(() => {
    // The first render may not look at the browser, so it must not exist here.
    vi.stubGlobal('window', undefined);
    vi.useFakeTimers({ toFake: ['Date'] });
    Number.prototype.toLocaleString = function (locale?: any, options?: any) {
      return realNumberFormat.call(this, locale ?? defaultLocale, options);
    };
    for (const name of Object.keys(realDate) as (keyof typeof realDate)[]) {
      Date.prototype[name] = function (this: Date, locale?: any, options?: any) {
        return realDate[name].call(this, locale ?? defaultLocale, options);
      } as any;
    }
  });

  afterAll(() => {
    Number.prototype.toLocaleString = realNumberFormat;
    Object.assign(Date.prototype, realDate);
    if (realTimeZone === undefined) delete process.env.TZ;
    else process.env.TZ = realTimeZone;
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  const tools = catalog.filter((tool) => toolRenderers[tool.id]);

  it.each(tools.map((tool) => [tool.id, tool] as const))(
    '%s',
    async (id, tool) => {
      const renderTool = toolRenderers[id] as (props: { tool: typeof tool }) => React.ReactElement;
      become('server');
      await render(renderTool({ tool })); // load lazy chunks first
      const server = await render(renderTool({ tool }));
      become('visitor');
      const visitor = await render(renderTool({ tool }));
      const difference = firstDifference(server, visitor);
      if (difference) throw new Error(`First render differs.\n${difference}`);
    },
    SHARD_TIMEOUT_MS,
  );
});
