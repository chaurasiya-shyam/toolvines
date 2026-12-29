'use client';

import { useEffect, useMemo, useState } from 'react';
import type { LightTool } from '@/lib/catalog/light-tool';
import { useSearchKeywords } from '@/lib/hooks/useSearchKeywords';
import type { CatalogSearchResult } from '@/lib/search/catalog-search';

type SearchModule = typeof import('@/lib/search/catalog-search');

/** Search that is only downloaded once `enabled` is true, so pages open without the tool list. */
export function useCatalogSearch(query: string, enabled: boolean): { results: CatalogSearchResult[]; ready: boolean } {
  const [search, setSearch] = useState<SearchModule | null>(null);
  const keywords = useSearchKeywords(enabled);

  useEffect(() => {
    if (!enabled || search) return;
    let active = true;
    import('@/lib/search/catalog-search').then((mod) => active && setSearch(mod)).catch(() => {});
    return () => {
      active = false;
    };
  }, [enabled, search]);

  const results = useMemo(() => search?.searchCatalog(query, keywords) ?? [], [search, query, keywords]);
  return { results, ready: Boolean(search) };
}

/** Looks tools up by id. The list is only downloaded when there is something to look up. */
export function useLightTools(ids: string[]): LightTool[] {
  const [find, setFind] = useState<((id: string) => LightTool | undefined) | null>(null);
  const needed = ids.length > 0;

  useEffect(() => {
    if (!needed || find) return;
    let active = true;
    import('@/lib/catalog/light').then((mod) => active && setFind(() => mod.getLightToolById)).catch(() => {});
    return () => {
      active = false;
    };
  }, [needed, find]);

  return useMemo(() => (find ? ids.map(find).filter((tool): tool is LightTool => Boolean(tool)) : []), [find, ids]);
}
