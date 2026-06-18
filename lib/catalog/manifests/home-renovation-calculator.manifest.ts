import type { ToolManifest } from '@/lib/catalog/types';

export const homeRenovationCalculatorManifest: ToolManifest = {
  toolId: 'home-renovation-calculator',
  assistant: null,
  presets: [],
  schema: {
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Any',
    price: '0',
    priceCurrency: 'USD',
    faqCount: 4,
  },
};
