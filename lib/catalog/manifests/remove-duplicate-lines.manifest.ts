import type { ToolManifest } from '@/lib/catalog/types';

export const removeDuplicateLinesManifest: ToolManifest = {
  toolId: 'remove-duplicate-lines',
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
