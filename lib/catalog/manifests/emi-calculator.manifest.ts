import type { ToolManifest } from '@/lib/catalog/types';

export const emiCalculatorManifest: ToolManifest = {
  toolId: 'emi-calculator',
  schema: {
    applicationCategory: 'FinancialApplication',
    operatingSystem: 'Any',
    price: '0',
    priceCurrency: 'USD',
    faqCount: 3,
  },
};
