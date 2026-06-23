import type { ToolManifest } from '@/lib/catalog/types';

export const facebookResizerManifest: ToolManifest = {
  toolId: 'facebook-resizer',
  assistant: {
    title: 'Paste Facebook Photo Requirement',
    badgeText: 'Facebook Smart Parser',
    description: 'Paste your Facebook profile or cover photo requirements and let AI auto-configure the correct dimensions and format.',
    placeholder: 'Example: Facebook cover photo 820x312 under 100KB JPG',
    hints: [
      'Facebook cover photo 820x312 under 100KB JPG',
      'Profile picture 170x170 JPG below 50KB',
      'Shared link post 1200x630 webp quality 80',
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
