import type { ToolManifest } from '@/lib/catalog/types';

export const propertyTaxCalculatorManifest: ToolManifest = {
  toolId: 'property-tax-calculator',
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
