import type { ToolManifest } from '@/lib/catalog/types';

export const breakEvenCalculatorManifest: ToolManifest = {
  toolId: 'break-even-calculator',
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
