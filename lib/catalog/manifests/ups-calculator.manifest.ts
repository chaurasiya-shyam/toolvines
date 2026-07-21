import type { ToolManifest } from '@/lib/catalog/types';

export const upsCalculatorManifest: ToolManifest = {
  toolId: 'ups-calculator',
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
