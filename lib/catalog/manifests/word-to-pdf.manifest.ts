import type { ToolManifest } from '@/lib/catalog/types';

export const wordToPdfManifest: ToolManifest = {
  toolId: 'word-to-pdf',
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
