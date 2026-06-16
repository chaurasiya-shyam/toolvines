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
  {
  id: 'jpg-webp-converter',
  name: 'JPG WEBP Converter',
  description: 'Convert JPG to WEBP or WEBP to JPG with batch processing and ZIP download.',
  fullDescription:
    'Convert JPG images to modern WEBP format or convert WEBP files back to JPG directly in your browser. Process single files or batches, preserve image dimensions, control JPG quality settings, preview results, and download individually or as a ZIP archive.',
  categoryId: 'image-tools',
  category: 'Image Tools',
  family: 'image',
  icon: '🖼️',
  rating: 4.8,
  reviews: 0,
  available: true,
  keywords: [
    'jpg to webp',
    'webp to jpg',
    'convert jpg to webp',
    'convert webp to jpg',
    'webp converter',
    'jpg converter',
    'image format converter',
    'batch webp conversion',
    'webp image converter',
    'jpg webp conversion utility',
  ],
  faq: [
    {
      question: 'Can I convert multiple JPG and WEBP files at once?',
      answer:
        'Yes. The converter supports batch uploads and can package all converted files into a ZIP download.',
    },
    {
      question: 'Will image quality be preserved during conversion?',
      answer:
        'The converter preserves image dimensions and allows quality settings when exporting JPG or WEBP files.',
    },
    {
      question: 'Is conversion performed on the server?',
      answer:
        'No. All image conversion is performed directly in your browser without uploading files to a server.',
    },
    {
      question: 'Will image dimensions change after conversion?',
      answer:
        'No. Width and height remain unchanged unless you explicitly resize the image before conversion.',
    },
  ],
  howToSteps: [
    {
      name: 'Upload JPG or WEBP files',
      text:
        'Drag and drop one or more JPG or WEBP files, or choose them using the file picker.',
    },
    {
      name: 'Choose conversion direction',
      text:
        'Select JPG to WEBP, WEBP to JPG, or Auto mode to process mixed file types automatically.',
    },
    {
      name: 'Convert and review results',
      text:
        'Run the conversion and compare file size, format, dimensions, and preview images.',
    },
    {
      name: 'Download converted files',
      text:
        'Download individual files or export all converted results together as a ZIP archive.',
    },
  ],
},
  {
    id: 'universal-image-converter',
    name: 'Universal Image Converter',
    description: 'Convert JPG, PNG, WebP, AVIF, BMP, and TIFF with batch processing in your browser.',
    fullDescription:
      'Convert between major image formats from one interface. Upload mixed files, choose a target format, process them in batch with preview and quality controls, and download each output or one ZIP package without server-side processing.',
    categoryId: 'image-tools',
    category: 'Image Tools',
    family: 'image',
    icon: '🌐',
    rating: 4.8,
    reviews: 0,
    available: true,
    keywords: [
      'universal image converter',
      'jpg png webp avif converter',
      'bmp to png converter',
      'tiff image converter',
      'batch image format converter',
      'client side image converter',
      'convert image format online',
      'multi format image converter',
    ],
    faq: [
      {
        question: 'Which formats can I upload in Universal Image Converter?',
        answer: 'You can upload JPG, PNG, WebP, AVIF, BMP, and TIFF files for conversion.',
      },
      {
        question: 'Can I convert multiple files in one run?',
        answer: 'Yes. Batch upload is supported and all converted outputs can be downloaded together as ZIP.',
      },
      {
        question: 'Does the tool run in the browser?',
        answer: 'Yes. Conversion runs client-side in your browser for privacy and faster feedback.',
      },
      {
        question: 'What if a target format is not supported by my browser?',
        answer: 'The tool attempts the requested format and automatically falls back to PNG when export is not supported.',
      },
    ],
    howToSteps: [
      {
        name: 'Upload images',
        text: 'Drop one or more JPG, PNG, WebP, AVIF, BMP, or TIFF files into the converter.',
      },
      {
        name: 'Select output format',
        text: 'Choose the target output type and adjust quality for lossy formats like JPG, WebP, or AVIF.',
      },
      {
        name: 'Convert in batch',
        text: 'Run conversion to process all files and inspect side-by-side previews and output stats.',
      },
      {
        name: 'Download results',
        text: 'Download individual files or export all converted outputs as a ZIP archive.',
      },
    ],
  },
  {
    id: 'image-collage-maker',
    name: 'Image Collage Maker',
    description: 'Create image collages from 1x1 to 4x4 grids with spacing, background, and instant download.',
    fullDescription:
      'Build photo collages quickly with flexible grid layouts from 1x1 to 4x4. Upload multiple images, choose background color and spacing, generate a single stitched output, and download it instantly from your browser.',
    categoryId: 'image-tools',
    category: 'Image Tools',
    family: 'image',
    icon: '🧱',
    rating: 4.8,
    reviews: 0,
    available: true,
    keywords: [
      'image collage maker',
      'photo collage maker',
      '2x2 collage',
      '3x3 collage',
      '4x4 collage maker',
      'grid collage online',
      'create collage from photos',
    ],
    faq: [
      {
        question: 'What collage layouts are supported?',
        answer: 'You can create collages from 1x1 up to 4x4 grid layouts directly in the browser.',
      },
      {
        question: 'Can I control spacing and background color?',
        answer: 'Yes. You can adjust gap spacing and set a custom background color before generating the collage.',
      },
      {
        question: 'Do I need to upload files to a server?',
        answer: 'No. Collage generation runs locally in your browser for faster processing and better privacy.',
      },
      {
        question: 'Can I download collage output as JPG or PNG?',
        answer: 'Yes. You can export the final collage in JPG or PNG format based on your preference.',
      },
    ],
    howToSteps: [
      {
        name: 'Upload images',
        text: 'Select or drop multiple images that you want to include in the collage.',
      },
      {
        name: 'Choose layout and style',
        text: 'Set grid size, gap spacing, output format, and background color.',
      },
      {
        name: 'Generate collage',
        text: 'Create the collage preview and verify arrangement before download.',
      },
      {
        name: 'Download output',
        text: 'Download your final collage image as a single JPG or PNG file.',
      },
    ],
  },
];
