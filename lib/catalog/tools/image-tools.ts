import type { Tool } from '@/lib/catalog/types';

export const imageTools: Tool[] = [
  {
    id: 'image-resizer',
    name: 'Image Resizer',
    description: 'Resize JPG, PNG, and WebP images with live preview and download.',
    fullDescription:
      'Adjust image dimensions with instant preview. Keep aspect ratio locked, fine-tune width and height, and download your resized file in seconds.',
    categoryId: 'image-tools',
    category: 'Image Tools',
    family: 'image',
    icon: '🪄',
    rating: 4.9,
    reviews: 842,
    featured: true,
    keywords: ['resize image', 'image dimensions', 'jpg resizer', 'png resizer'],
  },
  {
    id: 'image-compressor',
    name: 'Image Compressor',
    description: 'Reduce image file size while preserving visual quality.',
    fullDescription:
      'Compress screenshots and photos for faster uploads and pages. Choose a quality level and export optimized results for web or docs.',
    categoryId: 'image-tools',
    category: 'Image Tools',
    family: 'image',
    icon: '🗜️',
    rating: 4.8,
    reviews: 612,
    featured: true,
    keywords: ['compress image', 'reduce jpg size', 'optimize webp'],
  },
];
