import type { ToolManifest } from '@/lib/catalog/types';

export const rentVsBuyCalculatorManifest: ToolManifest = {
  toolId: 'rent-vs-buy-calculator',
  assistant: null,
  presets: [],
  schema: {
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Any',
    price: '0',
    priceCurrency: 'USD',
    faqCount: 5,
  },
};
