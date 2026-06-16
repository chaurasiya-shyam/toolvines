export type ToolIntentAlias = {
  slug: string;
  canonicalToolId: string;
  title: string;
  description: string;
  query?: Record<string, string>;
};

export const toolIntentAliases: ToolIntentAlias[] = [
  {
    slug: 'photo-collage-maker',
    canonicalToolId: 'image-collage-maker',
    title: 'Photo Collage Maker Online',
    description: 'Create photo collages with 1x1 to 4x4 layouts, spacing controls, and instant browser-based download.',
  },
  {
    slug: 'image-grid-maker',
    canonicalToolId: 'image-collage-maker',
    title: 'Image Grid Maker Online',
    description: 'Build image grid collages with custom rows, columns, spacing, and output format in seconds.',
  },
  {
    slug: 'jpg-to-pdf',
    canonicalToolId: 'image-to-pdf',
    title: 'JPG to PDF Converter Online',
    description: 'Convert JPG images to PDF with ordering controls and one-click download.',
    query: { format: 'jpeg' },
  },
  {
    slug: 'png-to-pdf',
    canonicalToolId: 'image-to-pdf',
    title: 'PNG to PDF Converter Online',
    description: 'Convert PNG files into a clean PDF document directly in your browser.',
    query: { format: 'png' },
  },
  {
    slug: 'images-to-pdf',
    canonicalToolId: 'image-to-pdf',
    title: 'Images to PDF Converter Online',
    description: 'Combine multiple images into one PDF with reorder support and fast browser-side processing.',
  },
  {
    slug: 'pdf-to-jpg',
    canonicalToolId: 'pdf-to-images',
    title: 'PDF to JPG Converter Online',
    description: 'Convert PDF pages to JPG images and download all pages as a ZIP file.',
    query: { format: 'jpeg' },
  },
  {
    slug: 'pdf-to-png',
    canonicalToolId: 'pdf-to-images',
    title: 'PDF to PNG Converter Online',
    description: 'Extract PDF pages as high-quality PNG images with page range controls.',
    query: { format: 'png' },
  },
  {
    slug: 'pdf-pages-to-images',
    canonicalToolId: 'pdf-to-images',
    title: 'Convert PDF Pages to Images',
    description: 'Convert selected PDF pages into image files and export as ZIP.',
  },
];

const aliasMap = new Map(toolIntentAliases.map((alias) => [alias.slug, alias]));

export const toolIntentAliasSlugs = toolIntentAliases.map((alias) => alias.slug);

export function getToolIntentAlias(slug: string) {
  return aliasMap.get(slug.toLowerCase()) ?? null;
}
