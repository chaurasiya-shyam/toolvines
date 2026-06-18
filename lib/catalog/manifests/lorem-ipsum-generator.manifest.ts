import type { ToolManifest } from '@/lib/catalog/types';

export const loremIpsumGeneratorManifest: ToolManifest = {
  toolId: 'lorem-ipsum-generator',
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
