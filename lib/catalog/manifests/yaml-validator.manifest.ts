import type { ToolManifest } from '@/lib/catalog/types';

export const yamlValidatorManifest: ToolManifest = {
  toolId: 'yaml-validator',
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
