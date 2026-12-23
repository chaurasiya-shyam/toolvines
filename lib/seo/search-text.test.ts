import { describe, expect, it } from 'vitest';
import { tools } from '@/lib/catalog';
import { SEARCH_TITLES, getSearchTitle, trimDescription } from './search-text';

describe('search titles', () => {
  it('only names tools that exist', () => {
    const ids = new Set(tools.map((tool) => tool.id));
    expect(Object.keys(SEARCH_TITLES).filter((id) => !ids.has(id))).toEqual([]);
  });

  it('fits the space Google shows and never repeats', () => {
    const titles = tools.map(getSearchTitle);
    expect(Object.values(SEARCH_TITLES).filter((title) => title.length > 48)).toEqual([]);
    expect(titles.filter((title, index) => titles.indexOf(title) !== index)).toEqual([]);
  });
});

describe('trimDescription', () => {
  it('keeps short text', () => expect(trimDescription('Short text.')).toBe('Short text.'));

  it('ends long text at a sentence, or at a whole word', () => {
    const first = 'Merge several PDF files into one document in your browser, in the order you choose, for free.';
    expect(trimDescription(`${first} ${'More words here '.repeat(10)}`)).toBe(first);
    const cut = trimDescription('word '.repeat(60));
    expect(cut.length).toBeLessThanOrEqual(158);
    expect(cut.endsWith('word…')).toBe(true);
  });

  it('keeps every tool description inside the limit', () => {
    expect(tools.filter((tool) => trimDescription(tool.fullDescription || tool.description).length > 158)).toEqual([]);
  });
});
