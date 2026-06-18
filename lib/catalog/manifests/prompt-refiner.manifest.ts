import type { ToolManifest } from '@/lib/catalog/types';

export const promptRefinerManifest: ToolManifest = {
  toolId: 'prompt-refiner',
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
