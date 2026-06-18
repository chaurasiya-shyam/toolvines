import type { ToolManifest } from '@/lib/catalog/types';

export const commitMessageGeneratorManifest: ToolManifest = {
  toolId: 'commit-message-generator',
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
