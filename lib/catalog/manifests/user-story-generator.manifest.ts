import type { ToolManifest } from '@/lib/catalog/types';

export const userStoryGeneratorManifest: ToolManifest = {
  toolId: 'user-story-generator',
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
