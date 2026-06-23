import type { ToolManifest } from '@/lib/catalog/types';

export const linkedinResizerManifest: ToolManifest = {
  toolId: 'linkedin-resizer',
  assistant: {
    title: 'Paste LinkedIn Photo Requirement',
    badgeText: 'LinkedIn Smart Parser',
    description: 'Paste your LinkedIn profile or banner requirements and let AI auto-configure the correct dimensions and format.',
    placeholder: 'Example: LinkedIn background banner 1584x396 under 300KB JPG',
    hints: [
      'LinkedIn background banner 1584x396 under 300KB JPG',
      'LinkedIn logo 400x400 PNG below 100KB',
      'Profile picture 400x400 JPG quality 85',
    ],
    ctaLabel: 'Apply Requirements',
  },
  presets: [],
  schema: {
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Any',
    price: '0',
    priceCurrency: 'USD',
    faqCount: 4,
  },
};
