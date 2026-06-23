import type { ToolManifest } from '@/lib/catalog/types';

export const socialMediaResizerManifest: ToolManifest = {
  toolId: 'social-media-resizer',
  assistant: {
    title: 'Paste Social Media Requirement',
    badgeText: 'Social Smart Parser',
    description: 'Paste any social media profile, cover, or post requirement and let AI auto-configure the correct platform and preset.',
    placeholder: 'Example: Instagram post 1080x1080 under 150KB JPG',
    hints: [
      'Instagram post 1080x1080 under 150KB JPG',
      'YouTube thumbnail 1280x720 under 2MB JPG',
      'X header banner 1500x500 webp quality 85',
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
