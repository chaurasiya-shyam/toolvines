export type PaperSize = 'fit' | 'a4' | 'letter';
export type PageOrientation = 'auto' | 'portrait' | 'landscape';

/** Points, 72 to the inch. */
const PAPER = { a4: [595.28, 841.89], letter: [612, 792] } as const;
export const PAGE_MARGINS = { none: 0, small: 20, large: 45 } as const;
export type PageMargin = keyof typeof PAGE_MARGINS;

/** Page size and picture position. The whole picture is always visible and never stretched. */
export function placeOnPage(image: { width: number; height: number }, options: { paper: PaperSize; orientation: PageOrientation; margin: PageMargin }) {
  if (options.paper === 'fit') return { page: [image.width, image.height] as [number, number], x: 0, y: 0, width: image.width, height: image.height };
  const [short, long] = PAPER[options.paper];
  const landscape = options.orientation === 'landscape' || (options.orientation === 'auto' && image.width > image.height);
  const page: [number, number] = landscape ? [long, short] : [short, long];
  const margin = PAGE_MARGINS[options.margin];
  const scale = Math.min((page[0] - margin * 2) / image.width, (page[1] - margin * 2) / image.height);
  const width = image.width * scale;
  const height = image.height * scale;
  return { page, x: (page[0] - width) / 2, y: (page[1] - height) / 2, width, height };
}
