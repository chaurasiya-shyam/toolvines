import type { ToolManifest } from '@/lib/catalog/types';

export const jsonToPrismaManifest: ToolManifest = {
  toolId: 'json-to-prisma',
  schema: {
    applicationCategory: 'DeveloperApplication',
    operatingSystem: 'Any',
    price: '0',
    priceCurrency: 'USD',
    faqCount: 4,
  },
};

