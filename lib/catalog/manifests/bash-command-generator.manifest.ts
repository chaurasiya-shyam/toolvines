import type { ToolManifest } from '@/lib/catalog/types';

export const bashCommandGeneratorManifest: ToolManifest = {
  toolId: 'bash-command-generator',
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
