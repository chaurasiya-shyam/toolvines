import { generateStaticParams as generateTopLevelToolParams } from '../app/[toolId]/page';
import { generateMetadata as generateToolMetadata, generateStaticParams as generateToolParams } from '../app/tools/[id]/page';
import { generateMetadata as generateCategoryMetadata, generateStaticParams as generateCategoryParams } from '../app/categories/[id]/page';
import { generateMetadata as generateImageTargetMetadata, generateStaticParams as generateImageTargetParams } from '../app/compress-image-to/[target]/page';
import { imageConverterAliasSlugs } from '../lib/catalog/image-converter-aliases';
import { toolIntentAliasSlugs } from '../lib/catalog/tool-intent-aliases';
import { categories, tools } from '../lib/catalog/data';
import { getCanonicalToolRoutes } from '../lib/seo-routes';

function assert(condition: unknown, message: string) {
  if (!condition) {
    throw new Error(message);
  }
}

async function main() {
  const accessibleTools = tools.filter((tool) => tool.available !== false && tool.hidden !== true);
  const firstTool = accessibleTools[0];
  assert(firstTool, 'No accessible tools available for smoke test.');

  const toolMetadata = await generateToolMetadata({ params: Promise.resolve({ id: firstTool.id }) });
  const expectedCanonical = firstTool.subdomainSlug === 'image-resizer'
    ? 'https://image-resizer.toolvines.com/'
    : `/tools/${firstTool.id}`;
  assert(toolMetadata.alternates?.canonical === expectedCanonical, 'Tool canonical metadata mismatch.');
  assert(
    toolMetadata.openGraph?.url?.toString().includes(firstTool.subdomainSlug === 'image-resizer' ? 'image-resizer.toolvines.com' : expectedCanonical),
    'Tool Open Graph URL mismatch.',
  );

  const unknownToolMetadata = await generateToolMetadata({ params: Promise.resolve({ id: '__missing-tool__' }) });
  assert(unknownToolMetadata.title === 'Tool Not Found', 'Unknown tool metadata should return Tool Not Found.');
  assert(typeof unknownToolMetadata.robots === 'object' && unknownToolMetadata.robots?.index === false, 'Unknown tool metadata should be noindex.');

  const toolParams = generateToolParams();
  const topLevelParams = generateTopLevelToolParams();
  const expectedTopLevelParamCount = new Set([
    ...accessibleTools.map((tool) => tool.id),
    ...categories.map((category) => category.id),
    ...imageConverterAliasSlugs,
    ...toolIntentAliasSlugs,
  ]).size;
  assert(toolParams.length === accessibleTools.length, 'Tool static params should match accessible tool count.');
  assert(
    topLevelParams.length === expectedTopLevelParamCount,
    'Top-level tool static params should match accessible tool + alias route count.',
  );
  assert(getCanonicalToolRoutes().length === accessibleTools.length, 'Canonical tool routes should match accessible tool count.');

  const firstCategory = categories[0];
  assert(firstCategory, 'No category available for smoke test.');
  const categoryMetadata = await generateCategoryMetadata({ params: Promise.resolve({ id: firstCategory.id }) });
  const expectedCategoryCanonical = firstCategory.subdomain
    ? `https://${firstCategory.subdomain}.toolvines.com/`
    : `/categories/${firstCategory.id}`;
  assert(categoryMetadata.alternates?.canonical === expectedCategoryCanonical, 'Category canonical metadata mismatch.');
  assert(
    categoryMetadata.openGraph?.url?.toString().includes(firstCategory.subdomain ? `${firstCategory.subdomain}.toolvines.com` : expectedCategoryCanonical),
    'Category Open Graph URL mismatch.',
  );
  const unknownCategoryMetadata = await generateCategoryMetadata({ params: Promise.resolve({ id: '__missing-category__' }) });
  assert(unknownCategoryMetadata.title === 'Category Not Found', 'Unknown category metadata should return Category Not Found.');
  assert(typeof unknownCategoryMetadata.robots === 'object' && unknownCategoryMetadata.robots?.index === false, 'Unknown category metadata should be noindex.');
  assert(generateCategoryParams().length === categories.length, 'Category static params should match category count.');

  const imageTargetParams = generateImageTargetParams();
  const firstTarget = imageTargetParams[0]?.target;
  assert(firstTarget, 'No image target params available for smoke test.');
  const imageTargetMetadata = await generateImageTargetMetadata({ params: Promise.resolve({ target: firstTarget }) });
  assert(imageTargetMetadata.alternates?.canonical === `/compress-image-to/${firstTarget}`, 'Image target canonical metadata mismatch.');
  assert(imageTargetMetadata.openGraph?.url?.toString().endsWith(`/compress-image-to/${firstTarget}`), 'Image target Open Graph URL mismatch.');
  const invalidImageTargetMetadata = await generateImageTargetMetadata({ params: Promise.resolve({ target: '0kb' }) });
  assert(typeof invalidImageTargetMetadata.robots === 'object' && invalidImageTargetMetadata.robots?.index === false, 'Invalid image target metadata should be noindex.');
  console.log('Route smoke checks passed.');
  console.log(`- accessible tools: ${accessibleTools.length}`);
  console.log(`- categories: ${categories.length}`);
  console.log(`- image targets: ${imageTargetParams.length}`);
}

main().catch((error) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`smoke-routes failed: ${message}`);
  process.exitCode = 1;
});
