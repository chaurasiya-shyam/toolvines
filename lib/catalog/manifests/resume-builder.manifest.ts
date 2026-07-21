import type { ToolManifest } from '@/lib/catalog/types';

export const resumeBuilderManifest: ToolManifest = {
  toolId: 'resume-builder',
  schema: {
    applicationCategory: 'ProductivityApplication',
    operatingSystem: 'Any',
    price: '0',
    priceCurrency: 'USD',
    faqCount: 10,
  },
};
