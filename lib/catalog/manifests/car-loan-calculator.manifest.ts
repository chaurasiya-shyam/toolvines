import type { ToolManifest } from '@/lib/catalog/types';

export const carLoanCalculatorManifest: ToolManifest = {
  toolId: 'car-loan-calculator',
  assistant: null,
  presets: [],
  schema: {
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Any',
    price: '0',
    priceCurrency: 'USD',
    faqCount: 5,
  },
};
