/** iPhones refuse canvases above roughly 16.7 million pixels. */
export const MAX_CANVAS_PIXELS = 16_000_000;

/** Size that keeps the shape of the picture and stays inside the canvas limit. */
export function fitPixels(width: number, height: number, limit = MAX_CANVAS_PIXELS) {
  const scale = Math.min(1, Math.sqrt(limit / (width * height)));
  return { width: Math.max(1, Math.floor(width * scale)), height: Math.max(1, Math.floor(height * scale)) };
}

/** WebP allows 16,383 pixels on a side, and some browsers stop near the same height. */
const MAX_SIDE = 16_000;

/** Pages stacked in one tall picture, all as wide as the widest page. */
export function stackPages(pages: { width: number; height: number }[]) {
  const width = Math.max(1, ...pages.map((page) => page.width));
  const heights = pages.map((page) => (page.height * width) / page.width);
  const total = heights.reduce((sum, height) => sum + height, 0);
  const scale = Math.min(1, MAX_SIDE / total, Math.sqrt(MAX_CANVAS_PIXELS / (width * total)));
  let y = 0;
  const slots = heights.map((height) => {
    const top = Math.round(y);
    y += height * scale;
    return { y: top, height: Math.round(y) - top };
  });
  return { width: Math.max(1, Math.floor(width * scale)), height: Math.max(1, Math.round(y)), slots, reduced: scale < 1 };
}
