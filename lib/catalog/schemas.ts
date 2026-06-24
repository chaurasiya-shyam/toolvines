import { z } from 'zod';

export const toolFamilySchema = z.enum(['image', 'pdf', 'document', 'ai', 'calculator', 'utility', 'developer', 'video']);

export const categorySchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  icon: z.string().min(1),
  description: z.string().min(1),
});

const faqItemSchema = z.object({
  question: z.string().min(1),
  answer: z.string().min(1),
});

const toolHowToStepSchema = z.object({
  name: z.string().min(1),
  text: z.string().min(1),
});

export const toolSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string().min(1),
  fullDescription: z.string().min(1),
  categoryId: z.string().min(1),
  secondaryCategoryIds: z.array(z.string().min(1)).optional(),
  category: z.string().min(1),
  family: toolFamilySchema,
  icon: z.string().min(1),
  rating: z.number().min(0).max(5).optional(),
  reviews: z.number().int().nonnegative().optional(),
  featured: z.boolean().optional(),
  available: z.boolean().optional(),
  beta: z.boolean().optional(),
  premium: z.boolean().optional(),
  hidden: z.boolean().optional(),
  experimental: z.boolean().optional(),
  faq: z.array(faqItemSchema).optional(),
  howToSteps: z.array(toolHowToStepSchema).optional(),
  keywords: z.array(z.string().min(1)).min(1),
});

export const toolAssistantUiConfigSchema = z.object({
  title: z.string().min(1),
  badgeText: z.string().min(1),
  description: z.string().min(1),
  placeholder: z.string().min(1),
  hints: z.array(z.string().min(1)),
  ctaLabel: z.string().min(1),
});

export const toolSchemaConfigSchema = z.object({
  applicationCategory: z.string().min(1).optional(),
  operatingSystem: z.string().min(1).optional(),
  price: z.string().min(1).optional(),
  priceCurrency: z.string().min(1).optional(),
  faqCount: z.number().int().positive().optional(),
});

export const toolManifestSchema = z.object({
  toolId: z.string().min(1),
  presets: z.array(z.unknown()).optional(),
  assistant: toolAssistantUiConfigSchema.nullable().optional(),
  schema: toolSchemaConfigSchema.optional(),
});

export const catalogSchema = z.object({
  categories: z.array(categorySchema),
  tools: z.array(toolSchema),
});

export function validateCatalogDataOrThrow(input: { categories: unknown; tools: unknown }) {
  return catalogSchema.parse(input);
}

export function validateManifestRegistryOrThrow(input: unknown) {
  return z.array(toolManifestSchema).parse(input);
}
