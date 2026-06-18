import type { FaqItem, Tool, ToolHowToStep, ToolManifest } from '@/lib/catalog';
import { getAbsoluteUrl } from '@/lib/seo/metadata';

export function buildFaqSchema(items: FaqItem[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };
}

export function buildSoftwareApplicationSchema(
  tool: Tool,
  manifest: ToolManifest,
  urlOverride?: string,
  nameOverride?: string
) {
  const schemaConfig = manifest.schema;

  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: nameOverride ?? tool.name,
    applicationCategory: schemaConfig?.applicationCategory ?? 'UtilitiesApplication',
    operatingSystem: schemaConfig?.operatingSystem ?? 'Any',
    offers: {
      '@type': 'Offer',
      price: schemaConfig?.price ?? '0',
      priceCurrency: schemaConfig?.priceCurrency ?? 'USD',
    },
    url: urlOverride ? getAbsoluteUrl(urlOverride) : getAbsoluteUrl(`/tools/${tool.id}`),
    description: tool.description,
  };
}

export function buildHowToSchema(tool: Tool, howToSteps: ToolHowToStep[]) {
  if (howToSteps.length === 0) {
    return null;
  }

  return {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name: `How to use ${tool.name}`,
    description: tool.description,
    step: howToSteps.map((step, index) => ({
      '@type': 'HowToStep',
      position: index + 1,
      name: step.name,
      text: step.text,
    })),
  };
}

export function buildCollectionPageSchema(input: { name: string; description: string; path: string }) {
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: input.name,
    description: input.description,
    url: getAbsoluteUrl(input.path),
  };
}
