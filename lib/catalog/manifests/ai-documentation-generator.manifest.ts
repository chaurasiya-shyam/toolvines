import type { ToolManifest } from '@/lib/catalog/types';

export const aiDocumentationGeneratorManifest: ToolManifest = {
  toolId: 'ai-documentation-generator',
  assistant: null,
  presets: [],
  schema: {
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Any',
    price: '0',
    priceCurrency: 'USD',
    faqCount: 4,
  },
};
