import { registeredToolRendererIds } from '../components/tools/registry';
import { getCategorySeoContent } from '../lib/catalog/category-seo';
import { categories, tools } from '../lib/catalog/data';
import { isToolAccessible } from '../lib/catalog/availability';
import { getToolById, getToolLinkingSections } from '../lib/catalog/helpers';
import { generateToolContent } from '../lib/seo/content-generator';
import { buildSoftwareApplicationSchema } from '../lib/seo/schema';
import { getToolManifest, registeredToolManifestIds } from '../lib/catalog/manifests/registry';
import { dedicatedIntentRoutes, getCanonicalToolRoutes, getCategoryRoutes, getPopularIntentRoutes } from '../lib/seo-routes';
import { intentLandingTemplates } from '../lib/intent-pages/templates';
import { validateCatalogDataOrThrow } from '../lib/catalog/schemas';
import { buildCategoryMetadata, buildIntentRouteMetadata, buildToolMetadata } from '../lib/seo/metadata';
import { existsSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';

const VALID_FAMILIES = new Set(['image', 'pdf', 'document', 'ai', 'calculator', 'utility', 'developer']);

type ValidationIssue = {
  code: string;
  message: string;
};

function addIssue(issues: ValidationIssue[], code: string, message: string) {
  issues.push({ code, message });
}

function findDuplicates(values: string[]) {
  const counts = new Map<string, number>();
  for (const value of values) {
    counts.set(value, (counts.get(value) ?? 0) + 1);
  }

  return Array.from(counts.entries())
    .filter(([, count]) => count > 1)
    .map(([value]) => value);
}

function isMissingText(value: string | undefined, minLength = 1) {
  return !value || value.trim().length < minLength;
}

function validateTools() {
  const issues: ValidationIssue[] = [];
  validateCatalogDataOrThrow({ categories, tools });
  const categoryById = new Map(categories.map((category) => [category.id, category]));
  const rendererIds = registeredToolRendererIds;

  const toolIds = tools.map((tool) => tool.id);
  const duplicateToolIds = findDuplicates(toolIds);
  duplicateToolIds.forEach((id) => addIssue(issues, 'duplicate-tool-id', `Duplicate tool id: ${id}`));

  const canonicalRoutes = getCanonicalToolRoutes();
  const categoryRoutes = getCategoryRoutes();
  const intentRoutes = getPopularIntentRoutes();
  const allGeneratedRoutes = [...canonicalRoutes, ...categoryRoutes, ...intentRoutes];

  const duplicateRoutes = findDuplicates(allGeneratedRoutes);
  duplicateRoutes.forEach((route) => addIssue(issues, 'duplicate-route', `Duplicate generated route: ${route}`));

  for (const tool of tools) {
    const category = categoryById.get(tool.categoryId);
    if (!category) {
      addIssue(issues, 'invalid-category', `Tool ${tool.id} references unknown categoryId ${tool.categoryId}`);
    } else if (tool.category !== category.name) {
      addIssue(
        issues,
        'invalid-category-label',
        `Tool ${tool.id} has category label "${tool.category}" but expected "${category.name}" for ${tool.categoryId}`,
      );
    }

    if (!VALID_FAMILIES.has(tool.family)) {
      addIssue(issues, 'invalid-family', `Tool ${tool.id} uses invalid family ${tool.family}`);
    }

    if (isMissingText(tool.name, 3)) {
      addIssue(issues, 'missing-metadata', `Tool ${tool.id} has missing/short name`);
    }

    if (isMissingText(tool.description, 20)) {
      addIssue(issues, 'missing-metadata', `Tool ${tool.id} has missing/short description`);
    }

    if (isMissingText(tool.fullDescription, 40)) {
      addIssue(issues, 'missing-metadata', `Tool ${tool.id} has missing/short fullDescription`);
    }

    if (!Array.isArray(tool.keywords) || tool.keywords.length === 0) {
      addIssue(issues, 'missing-metadata', `Tool ${tool.id} has no keywords`);
    }

    if (!tool.icon) {
      addIssue(issues, 'missing-metadata', `Tool ${tool.id} has no icon`);
    }

    const rating = tool.rating ?? 0;
    if (rating < 0 || rating > 5) {
      addIssue(issues, 'invalid-metadata', `Tool ${tool.id} has invalid rating ${tool.rating}`);
    }

    const reviews = tool.reviews ?? 0;
    if (!Number.isInteger(reviews) || reviews < 0) {
      addIssue(issues, 'invalid-metadata', `Tool ${tool.id} has invalid reviews ${tool.reviews}`);
    }

    const titleLength = tool.name.trim().length;
    if (titleLength < 10 || titleLength > 60) {
      addIssue(
        issues,
        'invalid-seo-metadata',
        `Tool ${tool.id} title length (${titleLength}) is outside recommended 10-60 characters`,
      );
    }

    const descriptionLength = tool.description.trim().length;
    if (descriptionLength < 40 || descriptionLength > 160) {
      addIssue(
        issues,
        'invalid-seo-metadata',
        `Tool ${tool.id} description length (${descriptionLength}) is outside recommended 40-160 characters`,
      );
    }

    if (tool.keywords.some((keyword: string) => keyword.trim().length < 3)) {
      addIssue(issues, 'invalid-seo-metadata', `Tool ${tool.id} includes an overly short keyword`);
    }

    const trimmedKeywords = tool.keywords.map((k: string) => k.trim().toLowerCase());
    const duplicateKeywords = trimmedKeywords.filter((item: string, index: number) => trimmedKeywords.indexOf(item) !== index);
    if (duplicateKeywords.length > 0) {
      addIssue(
        issues,
        'invalid-seo-metadata',
        `Tool ${tool.id} has duplicate keywords: ${Array.from(new Set(duplicateKeywords)).join(', ')}`,
      );
    }

    const expectedCanonical = tool.subdomainSlug === 'image-resizer'
      ? 'https://image-resizer.toolvines.com/'
      : `/tools/${tool.id}`;

    const toolMetadata = buildToolMetadata(tool);
    if (toolMetadata.alternates?.canonical !== expectedCanonical) {
      addIssue(issues, 'invalid-seo-metadata', `Tool ${tool.id} metadata canonical is incorrect`);
    }

    // Enforce SEO Governance Build Checks
    // 1. Missing Title (Fail)
    if (!tool.name || tool.name.trim().length === 0) {
      addIssue(issues, 'missing-title', `Tool ${tool.id} is missing a title`);
    }

    // 2. Missing Description (Fail)
    if (!tool.description || tool.description.trim().length === 0) {
      addIssue(issues, 'missing-description', `Tool ${tool.id} is missing a description`);
    }

    // 3. Missing FAQ (Fail) - Resolves dynamic or custom FAQs length >= 10
    const generated = generateToolContent(tool);
    if (!generated.faqs || generated.faqs.length < 10) {
      addIssue(issues, 'missing-faq', `Tool ${tool.id} resolves fewer than 10 FAQs`);
    }

    // 4. Missing Schema (Fail) - Check manifest and build SoftwareApplication schema
    const manifest = registeredToolManifestIds.includes(tool.id) ? getToolManifest(tool.id) : null;
    if (!manifest) {
      addIssue(issues, 'missing-schema', `Tool ${tool.id} has no manifest to build SoftwareApplication schema`);
    } else {
      const swSchema = buildSoftwareApplicationSchema(tool, manifest);
      if (!swSchema.name || !swSchema.description || !swSchema.applicationCategory || !swSchema.operatingSystem || !swSchema.offers) {
        addIssue(issues, 'invalid-schema', `Tool ${tool.id} SoftwareApplication schema is missing mandatory properties`);
      }
    }

    // 5. Missing Internal Links (Fail) - Check getToolLinkingSections has >= 5 tools in main blocks
    const linking = getToolLinkingSections(tool);
    if (linking.relatedTools.length < 5) {
      addIssue(issues, 'missing-internal-links', `Tool ${tool.id} has only ${linking.relatedTools.length} Related Tools (minimum 5 required)`);
    }
    if (linking.sameCategoryTools.length < 5) {
      addIssue(issues, 'missing-internal-links', `Tool ${tool.id} has only ${linking.sameCategoryTools.length} Same Category Tools (minimum 5 required)`);
    }
    if (linking.usersAlsoUse.length < 5) {
      addIssue(issues, 'missing-internal-links', `Tool ${tool.id} has only ${linking.usersAlsoUse.length} Popular Tools (minimum 5 required)`);
    }
  }

  for (const category of categories) {
    const seoContent = getCategorySeoContent(category.id);
    if (!seoContent) {
      addIssue(issues, 'missing-category-seo', `Category ${category.id} is missing category SEO content`);
      continue;
    }

    if (seoContent.relatedCategoryIds.some((relatedId) => !categoryById.has(relatedId))) {
      addIssue(issues, 'invalid-category-seo', `Category ${category.id} has unknown related category ids`);
    }

    if (seoContent.featuredToolIds.some((toolId) => !toolIds.includes(toolId))) {
      addIssue(issues, 'invalid-category-seo', `Category ${category.id} has unknown featured tool ids`);
    }

    if (
      seoContent.featuredToolIds.some((toolId) => {
        const tool = getToolById(toolId);
        if (!tool) {
          return true;
        }

        const toolCategoryIds = [tool.categoryId, ...(tool.secondaryCategoryIds ?? [])];
        return !toolCategoryIds.includes(category.id);
      })
    ) {
      addIssue(issues, 'invalid-category-seo', `Category ${category.id} has featured tools outside the category`);
    }

    const expectedCanonical = category.subdomain
      ? `https://${category.subdomain}.toolvines.com/`
      : `/categories/${category.id}`;

    const categoryMetadata = buildCategoryMetadata(category, seoContent.seoDescription);
    if (categoryMetadata.alternates?.canonical !== expectedCanonical) {
      addIssue(issues, 'invalid-category-seo', `Category ${category.id} metadata canonical is incorrect`);
    }
  }

  for (const template of intentLandingTemplates) {
    const canonicalTool = tools.find((tool) => tool.id === template.canonicalToolId);
    if (!isToolAccessible(canonicalTool)) {
      addIssue(issues, 'invalid-intent-template', `Intent template ${template.id} references an inaccessible canonical tool`);
    }

    const metadata = buildIntentRouteMetadata({
      title: template.title,
      description: template.description,
      routePath: template.route,
      canonicalPath: `/tools/${template.canonicalToolId}`,
    });

    if (metadata.alternates?.canonical !== `/tools/${template.canonicalToolId}`) {
      addIssue(issues, 'invalid-intent-template', `Intent template ${template.id} canonical is incorrect`);
    }
  }

  const manifestIdSet = new Set(registeredToolManifestIds);
  const toolIdSet = new Set(toolIds);
  const rendererIdSet = new Set(rendererIds);

  for (const toolId of toolIdSet) {
    if (!manifestIdSet.has(toolId)) {
      addIssue(issues, 'missing-manifest', `Tool ${toolId} is missing a manifest registration`);
    }

    if (!rendererIdSet.has(toolId)) {
      addIssue(issues, 'missing-renderer', `Tool ${toolId} is missing a renderer registration`);
    }

    const tool = getToolById(toolId);
    if (tool) {
      const pascalName = toolId
        .split(/[^a-zA-Z0-9]+/)
        .filter(Boolean)
        .map((segment: string) => segment.charAt(0).toUpperCase() + segment.slice(1).toLowerCase())
        .join('');
      const componentDirName = tool.family === 'calculator' ? 'calculators' : (tool.family === 'utility' ? 'utilities' : tool.family);
      let testPath = path.resolve(process.cwd(), 'components', 'tools', componentDirName, `${pascalName}.test.tsx`);
      let found = false;
      if (existsSync(testPath)) {
        found = true;
      }
      if (!found) {
        const kebabPath = path.resolve(process.cwd(), 'components', 'tools', componentDirName, `${toolId}.test.tsx`);
        if (existsSync(kebabPath)) {
          testPath = kebabPath;
          found = true;
        }
      }
      if (!found) {
        const toolsBaseDir = path.resolve(process.cwd(), 'components', 'tools');
        if (existsSync(toolsBaseDir)) {
          const subdirs = readdirSync(toolsBaseDir).filter((f) =>
            statSync(path.join(toolsBaseDir, f)).isDirectory()
          );
          for (const dir of subdirs) {
            const checkPascal = path.resolve(toolsBaseDir, dir, `${pascalName}.test.tsx`);
            if (existsSync(checkPascal)) {
              testPath = checkPascal;
              found = true;
              break;
            }
            const checkKebab = path.resolve(toolsBaseDir, dir, `${toolId}.test.tsx`);
            if (existsSync(checkKebab)) {
              testPath = checkKebab;
              found = true;
              break;
            }
          }
        }
      }
      if (!found) {
        addIssue(issues, 'missing-test', `Tool ${toolId} is missing its test file: ${path.relative(process.cwd(), testPath)}`);
      }
    }
  }

  for (const manifestId of manifestIdSet) {
    if (!toolIdSet.has(manifestId)) {
      addIssue(issues, 'orphan-manifest', `Manifest ${manifestId} has no matching tool`);
    }
  }

  for (const rendererId of rendererIdSet) {
    if (!toolIdSet.has(rendererId)) {
      addIssue(issues, 'orphan-renderer', `Renderer ${rendererId} has no matching tool`);
    }
  }

  const duplicateManifestIds = findDuplicates(registeredToolManifestIds);
  duplicateManifestIds.forEach((id) => addIssue(issues, 'duplicate-manifest', `Duplicate manifest registration: ${id}`));

  const duplicateRendererIds = findDuplicates(rendererIds);
  duplicateRendererIds.forEach((id) => addIssue(issues, 'duplicate-renderer', `Duplicate renderer registration: ${id}`));

  const duplicateDedicatedRoutes = findDuplicates([...dedicatedIntentRoutes]);
  duplicateDedicatedRoutes.forEach((route) => addIssue(issues, 'duplicate-route', `Duplicate dedicated intent route: ${route}`));

  if (issues.length > 0) {
    console.error('\nTool validation failed with actionable issues:\n');
    for (const issue of issues) {
      console.error(`- [${issue.code}] ${issue.message}`);
    }
    process.exitCode = 1;
    return;
  }

  // Auto-generate/update the JSON tools list for reference
  try {
    const listPath = path.resolve(process.cwd(), 'public', 'all-tools.json');
    const toolsList = tools.map((t) => ({
      id: t.id,
      name: t.name,
      description: t.description,
      category: t.category,
    }));
    writeFileSync(listPath, JSON.stringify(toolsList, null, 2), 'utf8');
  } catch (err) {
    console.warn('Failed to auto-update tools list:', err);
  }

  console.log('Tool validation passed.');
  console.log(`- Tools: ${tools.length}`);
  console.log(`- Categories: ${categories.length}`);
  console.log(`- Manifests: ${registeredToolManifestIds.length}`);
  console.log(`- Renderers: ${rendererIds.length}`);
}

try {
  validateTools();
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`validate-tools failed unexpectedly: ${message}`);
  process.exitCode = 1;
}
