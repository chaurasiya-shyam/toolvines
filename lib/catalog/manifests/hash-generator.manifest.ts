import type { ToolManifest } from '@/lib/catalog/types';

export const hashGeneratorManifest: ToolManifest = {
  toolId: 'hash-generator',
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
