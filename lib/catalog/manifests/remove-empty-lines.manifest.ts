import type { ToolManifest } from '@/lib/catalog/types';

export const removeEmptyLinesManifest: ToolManifest = {
  toolId: 'remove-empty-lines',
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
