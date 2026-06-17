import type { ToolManifest } from '@/lib/catalog/types';

export const salaryCalculatorManifest: ToolManifest = {
  toolId: 'salary-calculator',
  schema: {
    applicationCategory: 'FinancialApplication',
    operatingSystem: 'Any',
    price: '0',
    priceCurrency: 'USD',
    faqCount: 3,
  },
};
