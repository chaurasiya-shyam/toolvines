import { categories, lightTools } from '@/lib/catalog/light';
import { getCategoryLink, getToolLink } from '@/lib/site-url';

/** Keywords by tool id. Loaded on demand, because most visits never search. */
export type SearchKeywords = Record<string, string[]>;

export interface CatalogSearchResult {
  id: string;
  name: string;
  description: string;
  icon: string;
  type: 'tool' | 'category';
  score: number;
  url: string;
  categoryId?: string;
  beta?: boolean;
}

export interface SearchableItem {
  name: string;
  description: string;
  keywords?: string[];
}

const SYNONYMS: Record<string, string[]> = {
  money: ['currency', 'cash', 'forex', 'exchange'],
  cash: ['currency', 'money'],
  temp: ['temperature'],
  fahrenheit: ['temperature'],
  celsius: ['temperature'],
  clock: ['world clock', 'time'],
  timezone: ['meeting timezone', 'world clock'],
  epoch: ['unix timestamp', 'batch timestamp'],
  kilometer: ['length'],
  kg: ['weight'],
  kilogram: ['weight'],
  megabytes: ['data storage'],
  gigabytes: ['data storage'],
  gb: ['data storage'],
  tb: ['data storage'],
};

/** True when the words differ by at most one added, removed or changed letter. */
export function isOneTypoApart(a: string, b: string): boolean {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;
  const [short, long] = a.length <= b.length ? [a, b] : [b, a];
  let i = 0;
  while (i < short.length && short[i] === long[i]) i += 1;
  return short.length === long.length ? short.slice(i + 1) === long.slice(i + 1) : short.slice(i) === long.slice(i + 1);
}

/** Three-letter words only match a word with one letter more ("jsn" → "json"); any looser and "gst" finds "get". */
function isLikelyTypo(word: string, target: string): boolean {
  if (word === target || word.length < 3) return false;
  if (word.length === 3 && target.length !== 4) return false;
  return isOneTypoApart(word, target);
}

export function scoreSearchItem(item: SearchableItem, query: string): number {
  const q = query.trim().toLowerCase();
  if (!q) return 1;

  const name = item.name.toLowerCase();
  const description = item.description.toLowerCase();
  const keywords = (item.keywords ?? []).map((keyword) => keyword.toLowerCase());
  const nameWords = name.split(/\s+/).filter(Boolean);
  let score = 0;

  if (name === q) score += 1000;
  else if (name.startsWith(q)) score += 500;
  else if (name.includes(q)) score += 250;

  if (keywords.includes(q)) score += 300;
  else if (keywords.some((keyword) => keyword.startsWith(q))) score += 150;

  for (const word of q.split(/\s+/).filter(Boolean)) {
    if (nameWords.includes(word)) score += 100;
    else if (name.includes(word)) score += 40;

    // The best keyword counts, so a tool does not win just by listing more of them.
    if (keywords.some((keyword) => keyword.split(/\s+/).includes(word))) score += 80;
    else if (keywords.some((keyword) => keyword.includes(word))) score += 30;

    if (description.includes(word)) score += 10;

    if (nameWords.some((nameWord) => isLikelyTypo(word, nameWord))) score += 50;
    else if (keywords.some((keyword) => keyword.split(/\s+/).some((part) => isLikelyTypo(word, part)))) score += 30;

    for (const target of SYNONYMS[word] ?? []) {
      if (name.includes(target) || keywords.some((keyword) => keyword.includes(target))) score += 60;
    }
  }

  return score;
}

/** One search for the header, homepage and command palette. */
export function searchCatalog(query: string, keywords: SearchKeywords = {}, limit = 10): CatalogSearchResult[] {
  if (!query.trim()) return [];
  const results: CatalogSearchResult[] = [];

  for (const tool of lightTools) {
    const score = scoreSearchItem({ ...tool, keywords: keywords[tool.id] }, query);
    if (score > 0) results.push({ ...toolResult(tool.id)!, score });
  }
  for (const category of categories) {
    // Halved, so a category never hides the tool someone typed the name of.
    const score = scoreSearchItem(category, query) / 2;
    if (score > 0) {
      results.push({
        id: category.id,
        name: `${category.name} Category`,
        description: category.description,
        icon: category.icon,
        type: 'category',
        score,
        url: getCategoryLink(category.id),
      });
    }
  }

  return results.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name)).slice(0, limit);
}

const resultById = new Map<string, CatalogSearchResult>(
  lightTools.map((tool) => [
    tool.id,
    {
      id: tool.id,
      name: tool.name,
      description: tool.description,
      icon: tool.icon,
      type: 'tool' as const,
      score: 0,
      url: getToolLink(tool.id),
      categoryId: tool.categoryId,
      beta: tool.beta,
    },
  ]),
);

export function toolResult(id: string): CatalogSearchResult | undefined {
  return resultById.get(id);
}
