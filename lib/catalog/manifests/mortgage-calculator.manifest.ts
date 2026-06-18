import type { ToolManifest } from '@/lib/catalog/types';

export const mortgageCalculatorManifest: ToolManifest = {
  toolId: 'mortgage-calculator',
  assistant: null,
  presets: [],
  schema: {
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Any',
    price: '0',
    priceCurrency: 'USD',
    faqCount: 4,
  },
};
