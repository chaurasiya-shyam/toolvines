import type { ToolManifest } from '@/lib/catalog/types';

export const imageResizerManifest: ToolManifest = {
  toolId: 'image-resizer',
  assistant: {
    title: 'Paste Photo Requirement Details',
    badgeText: 'Smart Requirement Parser',
    description:
      'Paste exam or form rules and ToolVines will map dimensions, target size, quality, and format into ready-to-use settings.',
    placeholder: 'Example: SSC photo 200x230 under 50KB JPG',
    hints: [
      'SSC photo 200x230 under 50KB JPG',
      'Passport photo 300x300 JPEG quality 80',
      'Signature 300x80 JPG below 20KB',
    ],
    ctaLabel: 'Apply Requirements',
  },
  presets: [
    { id: 'ssc', label: 'SSC', description: '120x120 JPG under 50KB', suggestion: { width: 120, height: 120, maxKb: 50, format: 'jpeg' } },
    { id: 'rrb', label: 'RRB', description: '100x120 JPG under 35KB', suggestion: { width: 100, height: 120, maxKb: 35, format: 'jpeg' } },
    { id: 'cuet', label: 'CUET', description: '200x230 JPG under 100KB', suggestion: { width: 200, height: 230, maxKb: 100, format: 'jpeg' } },
    { id: 'up-scholarship', label: 'UP Scholarship', description: '150x175 JPG under 50KB', suggestion: { width: 150, height: 175, maxKb: 50, format: 'jpeg' } },
    { id: 'passport', label: 'Passport', description: '300x300 JPEG with balanced quality', suggestion: { width: 300, height: 300, format: 'jpeg', quality: 80 } },
    { id: 'pan', label: 'PAN', description: '213x213 JPEG under 30KB', suggestion: { width: 213, height: 213, maxKb: 30, format: 'jpeg' } },
    { id: 'gov-exam', label: 'Government Exam', description: '200x230 JPEG under 50KB', suggestion: { width: 200, height: 230, maxKb: 50, format: 'jpeg' } },
  ],
  schema: {
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Any',
    price: '0',
    priceCurrency: 'USD',
    faqCount: 4,
  },
};
