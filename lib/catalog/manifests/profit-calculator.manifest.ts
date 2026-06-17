import type { ToolManifest } from '@/lib/catalog/types';

export const profitCalculatorManifest: ToolManifest = {
  toolId: 'profit-calculator',
  schema: {
    applicationCategory: 'FinancialApplication',
    operatingSystem: 'Any',
    price: '0',
    priceCurrency: 'USD',
    faqCount: 3,
  },
};
