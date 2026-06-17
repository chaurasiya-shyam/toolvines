import type { ToolManifest } from '@/lib/catalog/types';

export const loanEligibilityCalculatorManifest: ToolManifest = {
  toolId: 'loan-eligibility-calculator',
  schema: {
    applicationCategory: 'FinancialApplication',
    operatingSystem: 'Any',
    price: '0',
    priceCurrency: 'USD',
    faqCount: 3,
  },
};
