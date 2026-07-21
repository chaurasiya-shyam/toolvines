import type { ToolManifest } from '@/lib/catalog/types';

export const businessValuationCalculatorManifest: ToolManifest = {
  toolId: 'business-valuation-calculator',
  schema: {
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Any',
    price: '0',
    priceCurrency: 'USD',
    faqCount: 5,
  },
};
