import { categories, tools } from '../lib/catalog/data';
import { registeredToolRendererIds } from '../components/tools/registry';
import { registeredToolManifestIds } from '../lib/catalog/manifests/registry';

function formatList(values: string[]) {
  if (values.length === 0) {
    return 'none';
  }

  return values.join(', ');
}

function auditTools() {
  const categoryById = new Set(categories.map((category) => category.id));
  const rendererIds = registeredToolRendererIds;
  const manifestIds = registeredToolManifestIds;

  const toolIds = new Set(tools.map((tool) => tool.id));
  const rendererIdSet = new Set(rendererIds);
  const manifestIdSet = new Set(manifestIds);

  const missingManifests = tools.map((tool) => tool.id).filter((id) => !manifestIdSet.has(id));
  const missingRenderers = tools.map((tool) => tool.id).filter((id) => !rendererIdSet.has(id));
  const orphanManifests = manifestIds.filter((id) => !toolIds.has(id));
  const orphanRenderers = rendererIds.filter((id) => !toolIds.has(id));

  const invalidCategories = tools
    .filter((tool) => !categoryById.has(tool.categoryId))
    .map((tool) => `${tool.id}:${tool.categoryId}`);

  const invalidMetadata = tools
    .filter((tool) => {
      if (!tool.name || !tool.description || !tool.fullDescription) {
        return true;
      }

      if (!tool.icon || !Array.isArray(tool.keywords) || tool.keywords.length === 0) {
        return true;
      }

      const rating = tool.rating ?? 0;
      if (rating < 0 || rating > 5) {
        return true;
      }

      const reviews = tool.reviews ?? 0;
      return !Number.isInteger(reviews) || reviews < 0;
    })
    .map((tool) => tool.id);

  const hiddenTools = tools.filter((tool) => tool.hidden === true).length;
  const betaTools = tools.filter((tool) => tool.beta === true).length;
  const premiumTools = tools.filter((tool) => tool.premium === true).length;
  const availableTools = tools.filter((tool) => tool.available !== false && tool.hidden !== true).length;

  console.log('Tool Health Audit');
  console.log('=================');
  console.log(`total tools: ${tools.length}`);
  console.log(`available tools: ${availableTools}`);
  console.log(`hidden tools: ${hiddenTools}`);
  console.log(`beta tools: ${betaTools}`);
  console.log(`premium tools: ${premiumTools}`);
  console.log('');
  console.log(`missing manifests: ${missingManifests.length} (${formatList(missingManifests)})`);
  console.log(`missing renderers: ${missingRenderers.length} (${formatList(missingRenderers)})`);
  console.log(`orphan manifests: ${orphanManifests.length} (${formatList(orphanManifests)})`);
  console.log(`orphan renderers: ${orphanRenderers.length} (${formatList(orphanRenderers)})`);
  console.log(`invalid metadata: ${invalidMetadata.length} (${formatList(invalidMetadata)})`);
  console.log(`invalid categories: ${invalidCategories.length} (${formatList(invalidCategories)})`);
}

try {
  auditTools();
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`audit-tools failed: ${message}`);
  process.exitCode = 1;
}
