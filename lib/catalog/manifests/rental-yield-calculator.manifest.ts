import type { ToolManifest } from '@/lib/catalog/types';

export const rentalYieldCalculatorManifest: ToolManifest = {
  toolId: 'rental-yield-calculator',
  assistant: null,
  presets: [],
  schema: {
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Any',
    price: '0',
    priceCurrency: 'USD',
    faqCount: 5,
  },
};
