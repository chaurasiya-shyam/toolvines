import type { ToolManifest } from '@/lib/catalog/types';

export const instagramResizerManifest: ToolManifest = {
  toolId: 'instagram-resizer',
  assistant: {
    title: 'Paste Instagram Photo Requirement',
    badgeText: 'Instagram Smart Parser',
    description: 'Paste your Instagram post or story requirements and let AI auto-configure the correct dimensions and format.',
    placeholder: 'Example: Instagram post 1080x1080 under 200KB JPG',
    hints: [
      'Instagram square post 1080x1080 under 200KB JPG',
      'Instagram story 1080x1920 webp quality 85',
      'Profile photo 320x320 JPG below 50KB',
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
