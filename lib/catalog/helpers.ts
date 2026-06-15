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

export function getRelatedTools(tool: Tool, size = 3) {
  return tools.filter((item) => item.categoryId === tool.categoryId && item.id !== tool.id).slice(0, size);
}

function keywordSimilarityScore(baseTool: Tool, candidate: Tool) {
  const baseKeywords = new Set(baseTool.keywords.map((keyword) => keyword.toLowerCase()));
  const overlaps = candidate.keywords.reduce((score, keyword) => {
    return baseKeywords.has(keyword.toLowerCase()) ? score + 1 : score;
  }, 0);

  return overlaps;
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

export function getToolLinkingSections(tool: Tool) {
  const availableTools = tools.filter((item) => item.id !== tool.id && isToolAvailable(item));

  const sameCategoryTools = uniqueByToolId(
    availableTools
      .filter((item) => item.categoryId === tool.categoryId)
      .sort((a, b) => b.reviews - a.reviews)
      .slice(0, 6),
  );

  const similarTools = uniqueByToolId(
    availableTools
      .filter((item) => keywordSimilarityScore(tool, item) > 0)
      .sort((a, b) => {
        const scoreDiff = keywordSimilarityScore(tool, b) - keywordSimilarityScore(tool, a);
        if (scoreDiff !== 0) {
          return scoreDiff;
        }

        return b.reviews - a.reviews;
      })
      .slice(0, 6),
  );

  const relatedTools = uniqueByToolId(
    availableTools
      .filter((item) => item.categoryId === tool.categoryId || item.family === tool.family || keywordSimilarityScore(tool, item) > 0)
      .sort((a, b) => b.reviews - a.reviews)
      .slice(0, 6),
  );

  const usersAlsoUse = uniqueByToolId(
    availableTools
      .filter((item) => item.family === tool.family || item.featured)
      .sort((a, b) => b.reviews - a.reviews)
      .slice(0, 6),
  );

  return {
    relatedTools,
    similarTools,
    sameCategoryTools,
    usersAlsoUse,
  };
}

export function getToolsByCategory(categoryId: string) {
  return tools.filter((tool) => tool.categoryId === categoryId);
}
