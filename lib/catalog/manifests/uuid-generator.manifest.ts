import type { ToolManifest } from '@/lib/catalog/types';

export const uuidGeneratorManifest: ToolManifest = {
  toolId: 'uuid-generator',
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
