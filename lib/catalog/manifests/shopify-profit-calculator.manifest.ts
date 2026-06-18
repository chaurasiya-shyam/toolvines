import type { ToolManifest } from '@/lib/catalog/types';

export const shopifyProfitCalculatorManifest: ToolManifest = {
  toolId: 'shopify-profit-calculator',
  assistant: null,
  presets: [],
  schema: {
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Any',
    price: '0',
    priceCurrency: 'USD',
    faqCount: 4,
  },
};
