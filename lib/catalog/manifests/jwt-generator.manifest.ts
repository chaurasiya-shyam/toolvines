import type { ToolManifest } from '@/lib/catalog/types';

export const jwtGeneratorManifest: ToolManifest = {
  toolId: 'jwt-generator',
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
