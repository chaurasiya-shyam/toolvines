import type { ToolManifest } from '@/lib/catalog/types';

export const startupRunwayCalculatorManifest: ToolManifest = {
  toolId: 'startup-runway-calculator',
  schema: {
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Any',
    price: '0',
    priceCurrency: 'USD',
    faqCount: 5,
  },
};
