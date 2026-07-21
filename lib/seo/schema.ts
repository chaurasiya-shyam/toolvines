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
    ...(tool.reviews && tool.reviews > 0 && tool.rating
      ? {
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: tool.rating,
            reviewCount: tool.reviews,
          },
        }
      : {}),
  };
}

/**
 * WebApplication schema — complementary to SoftwareApplication.
 * Google distinguishes web-based tools from downloadable software.
 * Strong signal for rich results on calculator and utility tool SERPs.
 */
export function buildWebApplicationSchema(
  tool: Tool,
  manifest: ToolManifest,
  urlOverride?: string
) {
  const schemaConfig = manifest.schema;
  const toolUrl = urlOverride ?? (
    tool.subdomainSlug
      ? `https://${tool.subdomainSlug}.toolvines.com`
      : getAbsoluteUrl(`/tools/${tool.id}`)
  );

  return {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: tool.name,
    url: toolUrl,
    description: tool.fullDescription || tool.description,
    applicationCategory: schemaConfig?.applicationCategory ?? 'UtilitiesApplication',
    operatingSystem: 'Any',
    browserRequirements: 'Requires JavaScript',
    offers: {
      '@type': 'Offer',
      price: schemaConfig?.price ?? '0',
      priceCurrency: schemaConfig?.priceCurrency ?? 'USD',
    },
    featureList: tool.keywords.slice(0, 5).join(', '),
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

export function buildCollectionPageSchema(input: { name: string; description: string; path: string; tools?: Tool[] }) {
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: input.name,
    description: input.description,
    url: getAbsoluteUrl(input.path),
    ...(input.tools && input.tools.length > 0
      ? {
          mainEntity: {
            '@type': 'ItemList',
            numberOfItems: input.tools.length,
            itemListElement: input.tools.map((tool, index) => ({
              '@type': 'ListItem',
              position: index + 1,
              url: getAbsoluteUrl(`/tools/${tool.id}`),
              name: tool.name,
              description: tool.description,
            })),
          },
        }
      : {}),
  };
}
