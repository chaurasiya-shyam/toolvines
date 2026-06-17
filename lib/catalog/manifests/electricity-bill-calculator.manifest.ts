import type { ToolManifest } from '@/lib/catalog/types';

export const electricityBillCalculatorManifest: ToolManifest = {
  toolId: 'electricity-bill-calculator',
  schema: {
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Any',
    price: '0',
    priceCurrency: 'USD',
    faqCount: 4,
  },
};
