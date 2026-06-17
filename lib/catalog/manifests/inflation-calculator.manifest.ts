import type { ToolManifest } from '@/lib/catalog/types';

export const inflationCalculatorManifest: ToolManifest = {
  toolId: 'inflation-calculator',
  schema: {
    applicationCategory: 'FinancialApplication',
    operatingSystem: 'Any',
    price: '0',
    priceCurrency: 'USD',
    faqCount: 3,
  },
};
