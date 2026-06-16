import type { ToolManifest } from '@/lib/catalog/types';

export const jsonToZodManifest: ToolManifest = {
  toolId: 'json-to-zod',
  schema: {
    applicationCategory: 'DeveloperApplication',
    operatingSystem: 'Any',
    price: '0',
    priceCurrency: 'USD',
    faqCount: 4,
  },
};

