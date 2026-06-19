import type { Tool } from '@/lib/catalog';
import type { SearchProvider, SearchFilters, SearchResult } from './types';

// Custom lightweight fuzzy search to avoid external npm dependency issues in sandboxed environments
class SimpleFuzzySearch {
  constructor(private tools: Tool[]) {}

  search(query: string): Array<{ item: Tool; score: number }> {
    const cleanQuery = query.toLowerCase().trim();
    if (!cleanQuery) return this.tools.map(t => ({ item: t, score: 0 }));

    const queryTerms = cleanQuery.split(/\s+/);
    const results: Array<{ item: Tool; score: number }> = [];

    for (const tool of this.tools) {
      let score = 0;
      const name = tool.name.toLowerCase();
      const description = tool.description.toLowerCase();
      const keywords = (tool.keywords || []).map(k => k.toLowerCase());

      // 1. Exact match on name
      if (name === cleanQuery) {
        score += 100;
      }
      // 2. Starts with on name
      else if (name.startsWith(cleanQuery)) {
        score += 50;
      }
      // 3. Substring match on name
      else if (name.includes(cleanQuery)) {
        score += 30;
      }

      // Check each term in query
      for (const term of queryTerms) {
        if (!term) continue;
        // Term matches name
        if (name.includes(term)) {
          score += 10;
        }

        // Term matches keywords
        for (const kw of keywords) {
          if (kw === term) {
            score += 15;
          } else if (kw.includes(term)) {
            score += 8;
          }
        }

        // Term matches description
        if (description.includes(term)) {
          score += 3;
        }
      }

      if (score > 0) {
        // Normalize score between 0 and 1 (Fuse.js style: lower is better)
        const normalizedScore = Math.max(0, 1 - (score / 150));
        results.push({ item: tool, score: normalizedScore });
      }
    }

    return results.sort((a, b) => a.score - b.score);
  }
}

export class FuseSearchProvider implements SearchProvider {
  private searchEngine: SimpleFuzzySearch | null = null;
  private tools: Tool[] = [];

  async index(tools: Tool[]): Promise<void> {
    this.tools = tools;
    this.searchEngine = new SimpleFuzzySearch(tools);
  }

  async search(query: string, filters?: SearchFilters): Promise<SearchResult[]> {
    if (!query) {
      let filtered = this.tools;
      if (filters?.category) {
        filtered = filtered.filter(t => t.categoryId === filters.category || t.secondaryCategoryIds?.includes(filters.category));
      }
      return filtered.slice(0, 10).map(t => this.mapToResult(t));
    }

    if (!this.searchEngine) {
      return [];
    }

    let results = this.searchEngine.search(query);

    if (filters?.category) {
      results = results.filter(
        r => r.item.categoryId === filters.category || 
             r.item.secondaryCategoryIds?.includes(filters.category)
      );
    }

    return results.map(r => this.mapToResult(r.item, r.score));
  }

  private mapToResult(tool: Tool, score?: number): SearchResult {
    const url = tool.subdomainSlug 
      ? `https://${tool.subdomainSlug}.toolvines.com`
      : `/tools/${tool.id}`;

    return {
      id: tool.id,
      name: tool.name,
      description: tool.description,
      category: tool.category,
      url,
      score
    };
  }
}
