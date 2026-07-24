import type { ToolManifest } from '@/lib/catalog/types';

export const imageToTextManifest: ToolManifest = {
  toolId: 'image-to-text',
  schema: {
    applicationCategory: 'MultimediaApplication',
    operatingSystem: 'Any',
    price: '0',
    priceCurrency: 'USD',
    faqCount: 5,
  },
};
