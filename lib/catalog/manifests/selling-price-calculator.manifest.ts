import type { ToolManifest } from '@/lib/catalog/types';

export const sellingPriceCalculatorManifest: ToolManifest = {
  toolId: 'selling-price-calculator',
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
