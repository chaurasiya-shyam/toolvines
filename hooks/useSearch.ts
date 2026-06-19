import { useState, useEffect } from 'react';
import { tools } from '@/lib/catalog';
import { FuseSearchProvider } from '@/lib/search/fuse-provider';
import type { SearchResult, SearchFilters } from '@/lib/search/types';

const provider = new FuseSearchProvider();
// Initialize index asynchronously
provider.index(tools);

export function useSearch(initialCategory?: string) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string | undefined>(initialCategory);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('tv_recent_searches');
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          const timer = setTimeout(() => {
            setRecentSearches(parsed);
          }, 0);
          return () => clearTimeout(timer);
        } catch (e) {
          console.error(e);
        }
      }
    }
  }, []);

  const addRecentSearch = (term: string) => {
    if (!term || term.trim() === '') return;
    const clean = term.trim();
    setRecentSearches((prev) => {
      const filtered = prev.filter((s) => s !== clean);
      const updated = [clean, ...filtered].slice(0, 5);
      localStorage.setItem('tv_recent_searches', JSON.stringify(updated));
      return updated;
    });
  };

  const clearRecentSearches = () => {
    localStorage.removeItem('tv_recent_searches');
    setRecentSearches([]);
  };

  useEffect(() => {
    let active = true;
    const filters: SearchFilters = { category };
    provider.search(query, filters).then((res) => {
      if (active) {
        setResults(res);
      }
    });
    return () => {
      active = false;
    };
  }, [query, category]);

  return {
    query,
    setQuery,
    category,
    setCategory,
    results,
    recentSearches,
    addRecentSearch,
    clearRecentSearches,
  };
}
