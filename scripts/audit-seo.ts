import { categories } from '../lib/catalog/data';
import { getCategorySeoContent } from '../lib/catalog/category-seo';
import { intentLandingTemplates } from '../lib/intent-pages/templates';
import { tools } from '../lib/catalog/data';

type SeoIssue = {
  code: string;
  detail: string;
};

type SeoScoreCard = {
  toolCoverageScore: number;
  categoryCoverageScore: number;
  intentCoverageScore: number;
  overallScore: number;
};

function findDuplicates(values: string[]) {
  const counts = new Map<string, number>();
  for (const value of values) {
    counts.set(value, (counts.get(value) ?? 0) + 1);
  }

  return Array.from(counts.entries())
    .filter(([, count]) => count > 1)
    .map(([value]) => value);
}

function hasWeakKeyword(keyword: string) {
  return keyword.trim().length < 3 || /^(tool|online|free)$/i.test(keyword.trim());
}

function clampScore(value: number) {
  if (value < 0) {
    return 0;
  }

  if (value > 100) {
    return 100;
  }

  return Math.round(value);
}

function calculateScore(totalChecks: number, failedChecks: number) {
  if (totalChecks <= 0) {
    return 100;
  }

  return clampScore(((totalChecks - failedChecks) / totalChecks) * 100);
}

function calculateScoreCard(issues: SeoIssue[]) {
  const toolIssueCodes = new Set([
    'title-length',
    'description-length',
    'missing-keywords',
    'keyword-quality',
    'missing-canonical',
    'duplicate-titles',
    'duplicate-descriptions',
  ]);
  const categoryIssueCodes = new Set(['missing-category-seo', 'missing-category-faq', 'weak-category-seo']);
  const intentIssueCodes = new Set(['intent-title-length', 'intent-description-length']);

  const toolIssueCount = issues.filter((issue) => toolIssueCodes.has(issue.code)).length;
  const categoryIssueCount = issues.filter((issue) => categoryIssueCodes.has(issue.code)).length;
  const intentIssueCount = issues.filter((issue) => intentIssueCodes.has(issue.code)).length;

  const toolChecks = tools.length * 4 + 2;
  const categoryChecks = categories.length * 3;
  const intentChecks = intentLandingTemplates.length * 2;

  const toolCoverageScore = calculateScore(toolChecks, toolIssueCount);
  const categoryCoverageScore = calculateScore(categoryChecks, categoryIssueCount);
  const intentCoverageScore = calculateScore(intentChecks, intentIssueCount);
  const overallScore = clampScore(toolCoverageScore * 0.5 + categoryCoverageScore * 0.3 + intentCoverageScore * 0.2);

  return {
    toolCoverageScore,
    categoryCoverageScore,
    intentCoverageScore,
    overallScore,
  } satisfies SeoScoreCard;
}

function auditSeo() {
  const issues: SeoIssue[] = [];

  const titles = tools.map((tool) => tool.name.trim());
  const descriptions = tools.map((tool) => tool.description.trim());

  for (const tool of tools) {
    const titleLength = tool.name.trim().length;
    if (titleLength < 10 || titleLength > 60) {
      issues.push({
        code: 'title-length',
        detail: `${tool.id}: title length ${titleLength} (recommended 10-60)`,
      });
    }

    const descriptionLength = tool.description.trim().length;
    if (descriptionLength < 40 || descriptionLength > 160) {
      issues.push({
        code: 'description-length',
        detail: `${tool.id}: description length ${descriptionLength} (recommended 40-160)`,
      });
    }

    if (!tool.keywords || tool.keywords.length < 3) {
      issues.push({
        code: 'missing-keywords',
        detail: `${tool.id}: expected at least 3 keywords`,
      });
    }

    if (tool.keywords.some((keyword) => hasWeakKeyword(keyword))) {
      issues.push({
        code: 'keyword-quality',
        detail: `${tool.id}: contains low-quality keyword(s)`,
      });
    }

    // The platform currently uses global FAQ/schema/canonical/OG/twitter generation patterns
    // in tool routes and ToolPageView. This audit flags potential future per-tool overrides.
    if (tool.available !== false && tool.hidden !== true) {
      if (!tool.description) {
        issues.push({ code: 'missing-canonical', detail: `${tool.id}: metadata prerequisites incomplete` });
      }
    }
  }

  findDuplicates(titles).forEach((title) => {
    issues.push({ code: 'duplicate-titles', detail: `Duplicate title: ${title}` });
  });

  findDuplicates(descriptions).forEach((description) => {
    issues.push({ code: 'duplicate-descriptions', detail: `Duplicate description: ${description}` });
  });

  for (const category of categories) {
    const seoContent = getCategorySeoContent(category.id);
    if (!seoContent) {
      issues.push({ code: 'missing-category-seo', detail: `${category.id}: missing category SEO content` });
      continue;
    }

    if (seoContent.intro.trim().length < 60 || seoContent.seoDescription.trim().length < 80) {
      issues.push({
        code: 'weak-category-seo',
        detail: `${category.id}: intro/seoDescription are too short for strong category SEO context`,
      });
    }

    if (!seoContent.faq || seoContent.faq.length === 0) {
      issues.push({ code: 'missing-category-faq', detail: `${category.id}: missing category FAQ content` });
    }
  }

  for (const template of intentLandingTemplates) {
    if (template.title.trim().length < 10 || template.title.trim().length > 60) {
      issues.push({ code: 'intent-title-length', detail: `${template.id}: title length outside recommended range` });
    }

    if (template.description.trim().length < 40 || template.description.trim().length > 160) {
      issues.push({ code: 'intent-description-length', detail: `${template.id}: description length outside recommended range` });
    }
  }

  const counts = new Map<string, number>();
  for (const issue of issues) {
    counts.set(issue.code, (counts.get(issue.code) ?? 0) + 1);
  }
  const scoreCard = calculateScoreCard(issues);

  console.log('SEO Audit');
  console.log('========');
  console.log('Quality scorecard:');
  console.log(`- Overall: ${scoreCard.overallScore}/100`);
  console.log(`- Tool coverage: ${scoreCard.toolCoverageScore}/100`);
  console.log(`- Category coverage: ${scoreCard.categoryCoverageScore}/100`);
  console.log(`- Intent coverage: ${scoreCard.intentCoverageScore}/100`);

  if (issues.length === 0) {
    console.log('No actionable SEO issues detected.');
    return;
  }

  console.log(`Total issues: ${issues.length}`);
  console.log('Issue counts:');
  for (const [code, count] of counts.entries()) {
    console.log(`- ${code}: ${count}`);
  }

  console.log('');
  console.log('Actionable details:');
  for (const issue of issues) {
    console.log(`- [${issue.code}] ${issue.detail}`);
  }
}

try {
  auditSeo();
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`audit-seo failed: ${message}`);
  process.exitCode = 1;
}
