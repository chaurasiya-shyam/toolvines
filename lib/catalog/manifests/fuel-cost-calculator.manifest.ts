import type { ToolManifest } from '@/lib/catalog/types';

export const fuelCostCalculatorManifest: ToolManifest = {
  toolId: 'fuel-cost-calculator',
  schema: {
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Any',
    price: '0',
    priceCurrency: 'USD',
    faqCount: 5,
  },
};
