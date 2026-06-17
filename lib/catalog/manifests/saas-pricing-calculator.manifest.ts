import type { ToolManifest } from '@/lib/catalog/types';

export const saasPricingCalculatorManifest: ToolManifest = {
  toolId: 'saas-pricing-calculator',
  schema: {
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Any',
    price: '0',
    priceCurrency: 'USD',
    faqCount: 4,
  },
};
