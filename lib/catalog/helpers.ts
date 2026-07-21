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

function getRelevanceScore(baseTool: Tool, candidate: Tool, section: 'same-category' | 'similar' | 'related' | 'users-also-use') {
  const keywordOverlap = keywordSimilarityScore(baseTool, candidate);
  const sameCategory = shareCategory(baseTool, candidate) ? 1 : 0;
  const sameFamily = candidate.family === baseTool.family ? 1 : 0;
  const featuredBoost = candidate.featured ? 1 : 0;

  if (section === 'same-category') {
    return sameCategory * 8 + keywordOverlap * 2.5 + sameFamily * 1.5;
  }

  if (section === 'similar') {
    return keywordOverlap * 5 + sameFamily * 2.5 + sameCategory * 2;
  }

  if (section === 'related') {
    return keywordOverlap * 3 + sameCategory * 2.5 + sameFamily * 2 + featuredBoost * 0.5;
  }

  return sameFamily * 3 + featuredBoost * 2 + keywordOverlap * 1.5 + sameCategory;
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

    return a.name.localeCompare(b.name);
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
  
  const similarCandidates = rankCandidates(
    tool,
    availableTools.filter((item) => keywordSimilarityScore(tool, item) > 0 || item.family === tool.family),
    'similar',
  );

  const relatedCandidates = rankCandidates(
    tool,
    availableTools.filter(
      (item) => shareCategory(item, tool) || item.family === tool.family || keywordSimilarityScore(tool, item) > 0,
    ),
    'related',
  );

  const usersAlsoUseCandidates = rankCandidates(
    tool,
    availableTools.filter((item) => item.family === tool.family || item.featured || keywordSimilarityScore(tool, item) > 0),
    'users-also-use',
  );

  const backfill = (list: Tool[], limit = 6) => {
    if (list.length >= limit) return list;
    const result = [...list];
    const resultIds = new Set(result.map((t) => t.id));

    for (const cand of sameCategoryCandidates) {
      if (result.length >= limit) break;
      if (!resultIds.has(cand.id)) {
        result.push(cand);
        resultIds.add(cand.id);
      }
    }
    const sameFamilyCandidates = availableTools.filter((t) => t.family === tool.family);
    for (const cand of sameFamilyCandidates) {
      if (result.length >= limit) break;
      if (!resultIds.has(cand.id)) {
        result.push(cand);
        resultIds.add(cand.id);
      }
    }
    for (const cand of availableTools) {
      if (result.length >= limit) break;
      if (!resultIds.has(cand.id)) {
        result.push(cand);
        resultIds.add(cand.id);
      }
    }
    return result;
  };

  const sameCategoryTools = backfill(takeUniqueTools(sameCategoryCandidates, consumedIds, 6), 6);
  const similarTools = backfill(takeUniqueTools(similarCandidates, consumedIds, 6), 6);
  const relatedTools = backfill(takeUniqueTools(relatedCandidates, consumedIds, 6), 6);
  const usersAlsoUse = backfill(takeUniqueTools(usersAlsoUseCandidates, consumedIds, 6), 6);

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

/**
 * Strategic cross-linking map: tools that should prominently link to each other.
 *
 * Why this matters: Internal links from high-traffic tools pass PageRank to
 * related tools, lifting the entire catalog's average ranking. These are manually
 * curated based on search intent clustering and conversion proximity.
 *
 * Add new entries as the catalog grows.
 */
export const strategicCrossLinks: Record<string, string[]> = {
  // Design cluster
  'biodata-maker':                ['resume-builder', 'word-counter-pro', 'doc-text-cleaner'],
  'resume-builder':               ['biodata-maker', 'word-counter-pro', 'doc-text-cleaner'],

  // Health cluster
  'bmi-calculator':      ['calorie-calculator', 'bmr-calculator', 'body-fat-calculator', 'ideal-weight-calculator'],
  'calorie-calculator':  ['bmi-calculator', 'bmr-calculator', 'protein-calculator', 'water-intake-calculator'],

  // Finance cluster (India-focused)
  'emi-calculator':               ['loan-eligibility-calculator', 'sip-calculator', 'compound-interest-calculator', 'fd-calculator'],
  'sip-calculator':               ['swp-calculator', 'emi-calculator', 'cagr-calculator', 'fd-calculator'],
  'gst-calculator':               ['tax-calculator', 'advanced-tax-calculator', 'salary-calculator', 'freelancer-business-tax-calculator'],
  'advanced-salary-calculator':   ['advanced-tax-calculator', 'payroll-benefits-calculator', 'emi-calculator', 'retirement-switch-calculator'],

  // Image tools cluster
  'image-resizer':    ['image-compressor', 'image-cropper', 'image-to-pdf', 'universal-image-converter'],
  'image-compressor': ['image-resizer', 'pdf-compressor', 'image-to-pdf', 'image-watermark-tool'],

  // PDF cluster
  'pdf-merger':       ['pdf-splitter', 'pdf-compressor', 'pdf-rotator', 'image-to-pdf'],
  'pdf-compressor':   ['pdf-merger', 'pdf-splitter', 'image-compressor'],

  // Developer cluster
  'json-formatter':   ['json-validator', 'json-to-csv', 'json-schema-generator', 'json-compare'],
  'password-generator': ['password-strength-checker', 'hash-generator', 'uuid-generator'],

  // Space & Astronomy cluster
  'satellite-tracker':            ['how-gps-works', 'sky-at-your-birth', 'solar-system-explorer', 'birthday-universe-explorer'],
  'birthday-universe-explorer':   ['sky-at-your-birth', 'solar-system-explorer', 'satellite-tracker'],
  'sky-at-your-birth':            ['birthday-universe-explorer', 'solar-system-explorer', 'satellite-tracker'],
  'solar-system-explorer':        ['birthday-universe-explorer', 'sky-at-your-birth', 'satellite-tracker'],

  // How It Works / Educational cluster
  'how-internet-works':           ['how-https-works', 'how-cloud-computing-works', 'internet-route-simulator'],
  'how-https-works':              ['how-internet-works', 'how-upi-works', 'api-request-builder'],
  'how-gps-works':                ['satellite-tracker', 'antipode-finder', 'earth-day-night-simulator'],
  'how-upi-works':                ['how-banks-create-money', 'emi-calculator', 'gst-calculator'],
  'how-cloud-computing-works':    ['how-internet-works', 'api-request-builder', 'how-https-works'],
  'how-banks-create-money':       ['how-upi-works', 'sip-calculator', 'compound-interest-calculator'],
  'human-body-explorer':          ['earth-history-timeline', 'life-timeline-simulator', 'world-population-simulator'],
  'earth-history-timeline':       ['human-body-explorer', 'earth-day-night-simulator', 'world-population-simulator'],

  // Earth / Geography cluster
  'earth-day-night-simulator':    ['antipode-finder', 'earth-history-timeline', 'world-population-simulator'],
  'antipode-finder':              ['earth-day-night-simulator', 'internet-route-simulator', 'how-gps-works'],
  'internet-route-simulator':     ['how-internet-works', 'antipode-finder', 'how-cloud-computing-works'],
  'world-population-simulator':   ['earth-history-timeline', 'life-timeline-simulator', 'earth-day-night-simulator', 'country-stats'],
  'country-stats':                ['world-population-simulator', 'inflation-calculator', 'earth-day-night-simulator'],
};

/**
 * Get strategic cross-link tools for a given tool ID.
 * Returns Tool objects (skips missing tool IDs gracefully).
 */
export function getStrategicCrossLinks(toolId: string): Tool[] {
  const linkedIds = strategicCrossLinks[toolId] ?? [];
  return linkedIds
    .map((id) => tools.find((t) => t.id === id))
    .filter((t): t is Tool => t !== undefined && isToolAvailable(t));
}

import type { BlogPost } from '@/lib/blog-posts';

export function getRelevantToolsForPost(post: BlogPost, limit = 4): Tool[] {
  const text = `${post.title} ${post.excerpt} ${post.category} ${post.content}`.toLowerCase();
  
  const scored = tools.map((tool) => {
    let score = 0;
    
    // Check keyword list
    for (const keyword of tool.keywords) {
      if (text.includes(keyword.toLowerCase())) {
        score += 3;
      }
    }
    
    // Check name
    if (text.includes(tool.name.toLowerCase())) {
      score += 10;
    }
    
    // Check description
    if (text.includes(tool.description.toLowerCase())) {
      score += 5;
    }
    
    // Category match boost
    if (text.includes(tool.category.toLowerCase())) {
      score += 2;
    }
    
    return { tool, score };
  });

  return scored
    .filter((item) => item.score > 0 && isToolAvailable(item.tool))
    .sort((a, b) => b.score - a.score)
    .map((item) => item.tool)
    .slice(0, limit);
}
