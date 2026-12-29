import { describe, expect, it } from 'vitest';
import retiredTools from '@/lib/catalog/retired-tools.json';
import { buildIntentPageSitemap } from './sitemap-helpers';

describe('intent page sitemap', () => {
  it('lists only final addresses, never ones that redirect', () => {
    const paths = buildIntentPageSitemap().map((entry) => new URL(entry.url).pathname);
    expect(paths.length).toBeGreaterThan(100);
    expect(paths.filter((path) => Object.hasOwn(retiredTools, path.slice(1)))).toEqual([]);
    expect(paths.filter((path) => /^\/(?:compress-)?image-to-\d+kb$/.test(path))).toEqual([]);
  });
});
