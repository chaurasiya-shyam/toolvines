import { describe, expect, it } from 'vitest';
import { buildLightCatalog, buildSearchAliases, buildSearchKeywords, buildShellIndex } from './build-index';
import aliases from './generated/search-aliases.json';
import keywords from './generated/search-keywords.json';
import shell from './generated/shell.json';
import light from './generated/light-tools.json';

describe('generated catalogue files', () => {
  it('match the full catalogue (run `pnpm generate-catalog` if this fails)', () => {
    const plain = (value: unknown) => JSON.parse(JSON.stringify(value));
    expect(light).toEqual(plain(buildLightCatalog()));
    expect(keywords).toEqual(plain(buildSearchKeywords()));
    expect(shell).toEqual(plain(buildShellIndex()));
    expect(aliases).toEqual(plain(buildSearchAliases()));
  });

  it('stay small enough for every page', () => {
    expect(JSON.stringify(light).length).toBeLessThan(100_000);
  });
});
