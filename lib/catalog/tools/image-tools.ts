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
  {
    id: 'jpg-png-converter',
    name: 'JPG PNG Converter',
    description: 'Convert JPG to PNG or PNG to JPG with batch processing and ZIP download in your browser.',
    fullDescription:
      'Switch image formats quickly with client-side conversion for JPG and PNG files. Convert one file or many at once, flatten PNG transparency to JPG with background controls, preview results, and download individually or as a ZIP package.',
    categoryId: 'image-tools',
    category: 'Image Tools',
    family: 'image',
    icon: '🔄',
    rating: 4.8,
    reviews: 0,
    available: true,
    keywords: [
      'jpg to png',
      'png to jpg',
      'convert jpg to png',
      'convert png to jpg',
      'image format converter',
      'jpg image converter',
      'png image converter',
      'image format conversion utility',
    ],
    faq: [
      {
        question: 'Can I convert multiple JPG and PNG files at once?',
        answer: 'Yes. The converter supports batch uploads and can export converted outputs together as a ZIP download.',
      },
      {
        question: 'Does PNG to JPG conversion handle transparent backgrounds?',
        answer: 'Yes. PNG to JPG conversion flattens transparency and supports white, black, or custom background colors.',
      },
      {
        question: 'Is conversion done on the server?',
        answer: 'No. Conversion runs client-side in your browser with no backend upload required for processing.',
      },
      {
        question: 'Will image dimensions change during conversion?',
        answer: 'No. The converter preserves original width and height while changing only the output format.',
      },
    ],
    howToSteps: [
      {
        name: 'Upload JPG or PNG files',
        text: 'Drag and drop one or more JPG or PNG files, or use the file picker to select them.',
      },
      {
        name: 'Choose direction and JPG background options',
        text: 'Use Auto mode for mixed files, or force all files to PNG or JPG. For JPG output, select white, black, or custom background.',
      },
      {
        name: 'Run conversion and review preview panels',
        text: 'Convert files, then compare original and converted previews, file sizes, resolution, and format labels.',
      },
      {
        name: 'Download outputs',
        text: 'Download single converted files or use ZIP download for batch outputs.',
      },
    ],
  },
];
