import type { Tool } from '@/lib/catalog';

export interface SearchResult {
  id: string;
  name: string;
  description: string;
  category: string;
  url: string;
  score?: number;
}

export interface SearchFilters {
  category?: string;
}

export interface SearchProvider {
  search(query: string, filters?: SearchFilters): Promise<SearchResult[]>;
  index(tools: Tool[]): Promise<void>;
}
