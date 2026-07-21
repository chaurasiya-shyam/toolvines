import type { ToolManifest } from '@/lib/catalog/types';

export const constructionCostCalculatorManifest: ToolManifest = {
  toolId: 'construction-cost-calculator',
  assistant: null,
  presets: [],
  schema: {
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Any',
    price: '0',
    priceCurrency: 'USD',
    faqCount: 5,
  },
};
