'use client';

import { useEffect, useState } from 'react';
import type { SearchKeywords } from '@/lib/search/catalog-search';

export type SearchAlias = { slug: string; title: string; description: string; toolId: string };

/** Loads search data once someone starts to search. Until it arrives, names and descriptions still match. */
function useOnDemand<T>(enabled: boolean, load: () => Promise<{ default: unknown }>, empty: T): T {
  const [data, setData] = useState<T | null>(null);

  useEffect(() => {
    if (!enabled || data) return;
    let active = true;
    load()
      .then((module) => {
        if (active) setData(module.default as T);
      })
      .catch(() => {
        // Offline or blocked: search keeps working on names and descriptions.
      });
    return () => {
      active = false;
    };
  }, [enabled, data, load]);

  return data ?? empty;
}

const NO_KEYWORDS: SearchKeywords = {};
const NO_ALIASES: SearchAlias[] = [];
const loadKeywords = () => import('@/lib/catalog/generated/search-keywords.json');
const loadAliases = () => import('@/lib/catalog/generated/search-aliases.json');

export const useSearchKeywords = (enabled: boolean) => useOnDemand(enabled, loadKeywords, NO_KEYWORDS);
export const useSearchAliases = (enabled: boolean) => useOnDemand(enabled, loadAliases, NO_ALIASES);
