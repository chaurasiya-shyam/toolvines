import { categories, tools } from '@/lib/catalog/data';
import { isToolAccessible } from '@/lib/catalog/availability';
import type { Tool } from '@/lib/catalog/types';

export const navCategoryIds = categories.map((category) => category.id);

export function getCategoryById(id: string) {
  return categories.find((category) => category.id === id);
}

export function isToolAvailable(tool: Tool) {
  return isToolAccessible(tool);
}

export function getToolById(id: string) {
  return tools.find((tool) => tool.id === id);
}

export function getToolCategoryIds(tool: Tool) {
  return [tool.categoryId, ...(tool.secondaryCategoryIds ?? [])];
}

export function toolHasCategory(tool: Tool, categoryId: string) {
  return getToolCategoryIds(tool).includes(categoryId);
}

function shareCategory(baseTool: Tool, candidate: Tool) {
  const baseCategories = new Set(getToolCategoryIds(baseTool));
  return getToolCategoryIds(candidate).some((categoryId) => baseCategories.has(categoryId));
}

export function getRelatedTools(tool: Tool, size = 3) {
  return tools.filter((item) => shareCategory(item, tool) && item.id !== tool.id).slice(0, size);
}

function keywordSimilarityScore(baseTool: Tool, candidate: Tool) {
  const baseKeywords = new Set(baseTool.keywords.map((keyword) => keyword.toLowerCase()));
  const overlaps = candidate.keywords.reduce((score, keyword) => {
    return baseKeywords.has(keyword.toLowerCase()) ? score + 1 : score;
  }, 0);

  return overlaps;
}

function normalizeReviews(reviews: number) {
  // Smooth long-tail review counts so outliers do not dominate relevance ordering.
  return Math.log10(reviews + 1);
}

function getRelevanceScore(baseTool: Tool, candidate: Tool, section: 'same-category' | 'similar' | 'related' | 'users-also-use') {
  const keywordOverlap = keywordSimilarityScore(baseTool, candidate);
  const sameCategory = shareCategory(baseTool, candidate) ? 1 : 0;
  const sameFamily = candidate.family === baseTool.family ? 1 : 0;
  const featuredBoost = candidate.featured ? 1 : 0;
  const ratingSignal = candidate.rating;
  const reviewSignal = normalizeReviews(candidate.reviews);

  if (section === 'same-category') {
    return sameCategory * 8 + keywordOverlap * 2.5 + sameFamily * 1.5 + reviewSignal * 2 + ratingSignal * 1.5;
  }

  if (section === 'similar') {
    return keywordOverlap * 5 + sameFamily * 2.5 + sameCategory * 2 + reviewSignal * 1.5 + ratingSignal;
  }

  if (section === 'related') {
    return keywordOverlap * 3 + sameCategory * 2.5 + sameFamily * 2 + reviewSignal * 2 + ratingSignal + featuredBoost * 0.5;
  }

  return sameFamily * 3 + featuredBoost * 2 + keywordOverlap * 1.5 + sameCategory + reviewSignal * 2.5 + ratingSignal * 1.25;
}

function rankCandidates(baseTool: Tool, candidates: Tool[], section: 'same-category' | 'similar' | 'related' | 'users-also-use') {
  const scoreById = new Map<string, number>();
  for (const candidate of candidates) {
    scoreById.set(candidate.id, getRelevanceScore(baseTool, candidate, section));
  }

  return uniqueByToolId(candidates).sort((a, b) => {
    const scoreDiff = (scoreById.get(b.id) ?? 0) - (scoreById.get(a.id) ?? 0);
    if (scoreDiff !== 0) {
      return scoreDiff;
    }

    if (b.reviews !== a.reviews) {
      return b.reviews - a.reviews;
    }

    return b.rating - a.rating;
  });
}

function uniqueByToolId(items: Tool[]) {
  const seen = new Set<string>();
  return items.filter((item) => {
    if (seen.has(item.id)) {
      return false;
    }

    seen.add(item.id);
    return true;
  });
}

function takeUniqueTools(items: Tool[], excludedIds: Set<string>, size: number) {
  const selected: Tool[] = [];

  for (const item of items) {
    if (excludedIds.has(item.id)) {
      continue;
    }

    excludedIds.add(item.id);
    selected.push(item);

    if (selected.length >= size) {
      break;
    }
  }

  return selected;
}

export function getToolLinkingSections(tool: Tool) {
  const availableTools = tools.filter((item) => item.id !== tool.id && isToolAvailable(item));
  const consumedIds = new Set<string>();

  const sameCategoryCandidates = rankCandidates(
    tool,
    availableTools.filter((item) => shareCategory(item, tool)),
    'same-category',
  );
  const sameCategoryTools = takeUniqueTools(sameCategoryCandidates, consumedIds, 6);

  const similarCandidates = rankCandidates(
    tool,
    availableTools.filter((item) => keywordSimilarityScore(tool, item) > 0 || item.family === tool.family),
    'similar',
  );
  const similarTools = takeUniqueTools(similarCandidates, consumedIds, 6);

  const relatedCandidates = rankCandidates(
    tool,
    availableTools.filter(
      (item) => shareCategory(item, tool) || item.family === tool.family || keywordSimilarityScore(tool, item) > 0,
    ),
    'related',
  );
  const relatedTools = takeUniqueTools(relatedCandidates, consumedIds, 6);

  const usersAlsoUseCandidates = rankCandidates(
    tool,
    availableTools.filter((item) => item.family === tool.family || item.featured || keywordSimilarityScore(tool, item) > 0),
    'users-also-use',
  );
  const usersAlsoUse = takeUniqueTools(usersAlsoUseCandidates, consumedIds, 6);

  return {
    relatedTools,
    similarTools,
    sameCategoryTools,
    usersAlsoUse,
  };
}

export function getToolsByCategory(categoryId: string) {
  return tools.filter((tool) => toolHasCategory(tool, categoryId));
}
