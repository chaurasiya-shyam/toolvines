import type { ToolManifest } from '@/lib/catalog/types';

export const sqlQueryGeneratorManifest: ToolManifest = {
  toolId: 'sql-query-generator',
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
