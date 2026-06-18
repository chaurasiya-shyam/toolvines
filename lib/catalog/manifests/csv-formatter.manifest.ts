import type { ToolManifest } from '@/lib/catalog/types';

export const csvFormatterManifest: ToolManifest = {
  toolId: 'csv-formatter',
  assistant: null,
  presets: [],
  schema: {
    applicationCategory: 'DeveloperApplication',
    operatingSystem: 'Any',
    price: '0',
    priceCurrency: 'USD',
    faqCount: 4,
  },
};
