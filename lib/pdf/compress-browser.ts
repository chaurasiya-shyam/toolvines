import { drawSharp } from '../image-processing/frame';
import type { ShrinkImage } from './compress';

const breathe = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

/** Redraws one picture smaller. Runs between screen updates so the page does not freeze. */
export const shrinkInBrowser: ShrinkImage = async (source, maxSide, quality) => {
  await breathe();
  let image: ImageBitmap;
  if ('jpeg' in source) {
    // PDF viewers ignore the rotation note and colour profile inside a JPEG, so they are ignored here too.
    image = await createImageBitmap(new Blob([source.jpeg as BlobPart], { type: 'image/jpeg' }), { imageOrientation: 'none', colorSpaceConversion: 'none' });
  } else {
    const { width, height, channels, data } = source;
    const rgba = new Uint8ClampedArray(width * height * 4);
    for (let from = 0, to = 0; to < rgba.length; from += channels, to += 4) {
      rgba[to] = data[from];
      rgba[to + 1] = data[channels === 3 ? from + 1 : from];
      rgba[to + 2] = data[channels === 3 ? from + 2 : from];
      rgba[to + 3] = 255;
    }
    image = await createImageBitmap(new ImageData(rgba, width, height));
  }
  try {
    if (image.width !== source.width || image.height !== source.height) return null;
    const scale = Math.min(1, maxSide / Math.max(image.width, image.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return null;
    drawSharp(ctx, image, { sx: 0, sy: 0, sw: image.width, sh: image.height }, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
    const made = blob ? { bytes: new Uint8Array(await blob.arrayBuffer()), width: canvas.width, height: canvas.height } : null;
    canvas.width = canvas.height = 0;
    return made;
  } finally {
    image.close();
  }
};

/** Every page as one picture. Only for a size limit that nothing else can reach. */
export async function pagesAsPictures(
  lib: any, bytes: Uint8Array, scale: number, quality: number, onProgress: (page: number, total: number) => void,
  open = async (data: Uint8Array): Promise<any> => { const { loadPdfJs } = await import('./loader'); return (await loadPdfJs()).getDocument({ data }).promise; },
): Promise<Uint8Array> {
  const source = await open(bytes.slice());
  try {
    const out = await lib.PDFDocument.create();
    const canvas = document.createElement('canvas');
    for (let number = 1; number <= source.numPages; number++) {
      onProgress(number, source.numPages);
      const page = await source.getPage(number);
      const size = page.getViewport({ scale: 1 });
      // Very large pages would need more memory than a phone has.
      const viewport = page.getViewport({ scale: Math.min(scale, 4000 / Math.max(size.width, size.height)) });
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      const ctx = canvas.getContext('2d', { alpha: false });
      if (!ctx) throw new Error('This browser could not draw the page.');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvas: null, canvasContext: ctx, viewport }).promise;
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
      if (!blob) throw new Error('This browser could not save the page.');
      const picture = await out.embedJpg(await blob.arrayBuffer());
      out.addPage([size.width, size.height]).drawImage(picture, { x: 0, y: 0, width: size.width, height: size.height });
      page.cleanup();
    }
    canvas.width = canvas.height = 0;
    return await out.save({ useObjectStreams: true });
  } finally {
    await source.loadingTask.destroy();
  }
}
