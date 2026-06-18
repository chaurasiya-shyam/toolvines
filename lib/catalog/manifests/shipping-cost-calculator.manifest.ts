import type { ToolManifest } from '@/lib/catalog/types';

export const shippingCostCalculatorManifest: ToolManifest = {
  toolId: 'shipping-cost-calculator',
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
