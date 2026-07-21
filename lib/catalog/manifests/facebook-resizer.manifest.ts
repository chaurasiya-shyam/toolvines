import type { ToolManifest } from '@/lib/catalog/types';

export const facebookResizerManifest: ToolManifest = {
  toolId: 'facebook-resizer',
  assistant: {
    title: 'Paste Facebook Photo Requirement',
    badgeText: 'Facebook Smart Parser',
    description:
      'Paste your Facebook profile or cover photo requirements and let AI auto-configure the correct dimensions and format.',
    placeholder: 'Example: Facebook cover photo 820x312 under 100KB JPG',
    hints: [
      'Facebook cover photo 820x312 under 100KB JPG',
      'Profile picture 170x170 JPG below 50KB',
      'Shared link post 1200x630 webp quality 80',
    ],
    ctaLabel: 'Apply Requirements',
  },
  presets: [
    {
      id: 'cover-photo',
      label: 'Cover Photo',
      description: '820×312px — Facebook page/profile cover banner.',
      suggestion: { width: 820, height: 312, format: 'jpeg', maxKb: 100, notes: 'facebook cover photo 820x312' },
    },
    {
      id: 'profile-picture',
      label: 'Profile Picture',
      description: '170×170px — Facebook profile picture.',
      suggestion: { width: 170, height: 170, format: 'jpeg', maxKb: 50, notes: 'facebook profile picture 170x170' },
    },
    {
      id: 'shared-post',
      label: 'Shared Post Image',
      description: '1200×630px — Ideal dimensions for Facebook link post preview.',
      suggestion: { width: 1200, height: 630, format: 'jpeg', quality: 85, notes: 'facebook shared post image 1200x630' },
    },
    {
      id: 'story',
      label: 'Facebook Story',
      description: '1080×1920px — Full-screen vertical Facebook story.',
      suggestion: { width: 1080, height: 1920, format: 'jpeg', quality: 85, notes: 'facebook story 1080x1920' },
    },
  ],
  schema: {
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Any',
    price: '0',
    priceCurrency: 'USD',
    faqCount: 4,
  },
};
