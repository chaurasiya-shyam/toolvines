import type { ToolManifest } from '@/lib/catalog/types';

export const evChargingCostCalculatorManifest: ToolManifest = {
  toolId: 'ev-charging-cost-calculator',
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
