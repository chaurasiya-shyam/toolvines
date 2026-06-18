import type { ToolManifest } from '@/lib/catalog/types';

export const currencyConverterManifest: ToolManifest = {
  toolId: 'currency-converter',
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
