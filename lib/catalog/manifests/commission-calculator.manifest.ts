import type { ToolManifest } from '@/lib/catalog/types';

export const commissionCalculatorManifest: ToolManifest = {
  toolId: 'commission-calculator',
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
