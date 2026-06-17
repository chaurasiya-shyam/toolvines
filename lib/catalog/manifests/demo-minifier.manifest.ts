import type { ToolManifest } from '@/lib/catalog/types';

export const demoMinifierManifest: ToolManifest = {
  toolId: 'demo-minifier',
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
