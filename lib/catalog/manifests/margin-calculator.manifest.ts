import type { ToolManifest } from '@/lib/catalog/types';

export const marginCalculatorManifest: ToolManifest = {
  toolId: 'margin-calculator',
  schema: {
    applicationCategory: 'FinancialApplication',
    operatingSystem: 'Any',
    price: '0',
    priceCurrency: 'USD',
    faqCount: 3,
  },
};
