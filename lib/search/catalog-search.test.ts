import { describe, expect, it } from 'vitest';
import keywords from '@/lib/catalog/generated/search-keywords.json';
import { isOneTypoApart, searchCatalog } from './catalog-search';

const top = (query: string, words = keywords as Record<string, string[]>) => searchCatalog(query, words).map((item) => item.id);

describe('searchCatalog', () => {
  it.each([
    ['json formatter', 'json-formatter'],
    ['merge pdf', 'pdf-merger'],
    ['emi', 'emi-calculator'],
    ['qr code', 'qr-code-generator'],
    ['age calculator', 'age-calculator'],
    ['jsn formater', 'json-formatter'],
  ])('puts the right tool in the first three for "%s"', (query, id) => {
    expect(top(query).slice(0, 3)).toContain(id);
  });

  it('works before the keywords have loaded', () => {
    expect(top('image compressor', {})[0]).toBe('image-compressor');
  });

  it('returns nothing for an empty or unknown search', () => {
    expect(top('  ')).toEqual([]);
    expect(top('zzzzqqqq')).toEqual([]);
  });

  it('spots one wrong, missing or extra letter', () => {
    expect(isOneTypoApart('merge', 'merg')).toBe(true);
    expect(isOneTypoApart('merge', 'marge')).toBe(true);
    expect(isOneTypoApart('merge', 'large')).toBe(false);
  });
});
