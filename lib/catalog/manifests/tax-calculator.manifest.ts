import type { ToolManifest } from '@/lib/catalog/types';

export const taxCalculatorManifest: ToolManifest = {
  toolId: 'tax-calculator',
  schema: {
    applicationCategory: 'FinancialApplication',
    operatingSystem: 'Any',
    price: '0',
    priceCurrency: 'USD',
    faqCount: 3,
  },
};
