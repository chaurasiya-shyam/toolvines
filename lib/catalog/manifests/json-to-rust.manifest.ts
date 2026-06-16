import type { ToolManifest } from '@/lib/catalog/types';

export const jsonToRustManifest: ToolManifest = {
  toolId: 'json-to-rust',
  schema: {
    applicationCategory: 'DeveloperApplication',
    operatingSystem: 'Any',
    price: '0',
    priceCurrency: 'USD',
    faqCount: 4,
  },
};

