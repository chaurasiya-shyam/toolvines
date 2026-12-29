/**
 * Placing a photo inside a frame, shared by the photo editors.
 * The photo always covers the frame, so there are never empty edges.
 */
export type PhotoSource = CanvasImageSource & { width: number; height: number };

/** What part of the photo shows: zoom 1 = the most that fits, x/y 0..1 = where the window sits. */
export type Framing = { zoom: number; x: number; y: number };
export type Crop = { sx: number; sy: number; sw: number; sh: number };

export const MAX_ZOOM = 5;
export const START_FRAMING: Framing = { zoom: 1, x: 0.5, y: 0.4 };

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export function cropFor(photoW: number, photoH: number, frameW: number, frameH: number, framing: Framing): Crop {
  const zoom = clamp(framing.zoom, 1, MAX_ZOOM);
  const scale = Math.max(frameW / photoW, frameH / photoH) * zoom;
  const sw = Math.min(photoW, frameW / scale);
  const sh = Math.min(photoH, frameH / scale);
  return {
    sx: (photoW - sw) * clamp(framing.x, 0, 1),
    sy: (photoH - sh) * clamp(framing.y, 0, 1),
    sw,
    sh,
  };
}

/** Move the photo with the finger: dx/dy are screen pixels in a frame shown at frameW × frameH. */
export function dragFraming(photoW: number, photoH: number, frameW: number, frameH: number, framing: Framing, dx: number, dy: number): Framing {
  const { sw, sh } = cropFor(photoW, photoH, frameW, frameH, framing);
  const spareX = photoW - sw;
  const spareY = photoH - sh;
  return {
    ...framing,
    x: spareX > 0.5 ? clamp(framing.x - (dx * sw) / frameW / spareX, 0, 1) : framing.x,
    y: spareY > 0.5 ? clamp(framing.y - (dy * sh) / frameH / spareY, 0, 1) : framing.y,
  };
}

/** Change zoom and keep the middle of the picture where it is. */
export function zoomFraming(photoW: number, photoH: number, frameW: number, frameH: number, framing: Framing, nextZoom: number): Framing {
  const zoom = clamp(nextZoom, 1, MAX_ZOOM);
  const before = cropFor(photoW, photoH, frameW, frameH, framing);
  const after = cropFor(photoW, photoH, frameW, frameH, { ...framing, zoom });
  const spareX = photoW - after.sw;
  const spareY = photoH - after.sh;
  return {
    zoom,
    x: spareX > 0.5 ? clamp((before.sx + before.sw / 2 - after.sw / 2) / spareX, 0, 1) : framing.x,
    y: spareY > 0.5 ? clamp((before.sy + before.sh / 2 - after.sh / 2) / spareY, 0, 1) : framing.y,
  };
}

function newCanvas(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  return canvas;
}

/**
 * Draw with clean edges. Browsers sample too few pixels when shrinking a photo a lot in one go,
 * which leaves jagged lines and shimmer, so large reductions are halved step by step first.
 */
export function drawSharp(
  ctx: CanvasRenderingContext2D,
  source: CanvasImageSource,
  crop: Crop,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
): void {
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  let image = source;
  let { sx, sy, sw, sh } = crop;
  const temporary: HTMLCanvasElement[] = [];
  while (sw > dw * 2 && sh > dh * 2) {
    const step = newCanvas(sw / 2, sh / 2);
    const stepCtx = step.getContext('2d');
    if (!stepCtx) break;
    stepCtx.imageSmoothingEnabled = true;
    stepCtx.imageSmoothingQuality = 'high';
    stepCtx.drawImage(image, sx, sy, sw, sh, 0, 0, step.width, step.height);
    temporary.push(step);
    image = step;
    sx = 0;
    sy = 0;
    sw = step.width;
    sh = step.height;
  }
  ctx.drawImage(image, sx, sy, sw, sh, dx, dy, dw, dh);
  // Give the memory back straight away; phones run out quickly.
  for (const canvas of temporary) canvas.width = canvas.height = 0;
}

/** A soft, blurred version of the photo that fills the frame. Works in browsers without canvas filters. */
export function drawBlurredBackdrop(ctx: CanvasRenderingContext2D, photo: PhotoSource, width: number, height: number): void {
  const shrink = 24 / Math.max(width, height);
  const small = newCanvas(Math.max(2, width * shrink), Math.max(2, height * shrink));
  const smallCtx = small.getContext('2d');
  if (!smallCtx) return;
  drawSharp(smallCtx, photo, cropFor(photo.width, photo.height, small.width, small.height, { zoom: 1.1, x: 0.5, y: 0.5 }), 0, 0, small.width, small.height);
  let image = small;
  while (image.width * 3 < width) {
    const next = newCanvas(image.width * 3, image.height * 3);
    const nextCtx = next.getContext('2d');
    if (!nextCtx) break;
    nextCtx.imageSmoothingQuality = 'high';
    nextCtx.drawImage(image, 0, 0, next.width, next.height);
    image = next;
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(image, 0, 0, width, height);
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  ctx.fillRect(0, 0, width, height);
}

export type LoadedPhoto = { full: HTMLCanvasElement; preview: HTMLCanvasElement; originalWidth: number; originalHeight: number };

function shrinkTo(source: PhotoSource, longSide: number): HTMLCanvasElement {
  const scale = Math.min(1, longSide / Math.max(source.width, source.height));
  const canvas = newCanvas(source.width * scale, source.height * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('This browser could not open the photo.');
  drawSharp(ctx, source, { sx: 0, sy: 0, sw: source.width, sh: source.height }, 0, 0, canvas.width, canvas.height);
  return canvas;
}

/** Opens a photo the right way up, at a size the device can hold, with a light copy for smooth dragging. */
export async function loadPhoto(file: Blob, longSide: number): Promise<LoadedPhoto> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => {
    throw new Error('That photo could not be opened. Try a JPG, PNG or WebP file.');
  });
  try {
    const full = shrinkTo(bitmap, longSide);
    return { full, preview: shrinkTo(full, 1000), originalWidth: bitmap.width, originalHeight: bitmap.height };
  } finally {
    bitmap.close();
  }
}

export function turnRight(source: HTMLCanvasElement): HTMLCanvasElement {
  const canvas = newCanvas(source.height, source.width);
  const ctx = canvas.getContext('2d');
  if (!ctx) return source;
  ctx.translate(canvas.width, 0);
  ctx.rotate(Math.PI / 2);
  ctx.drawImage(source, 0, 0);
  return canvas;
}

export function mirror(source: HTMLCanvasElement): HTMLCanvasElement {
  const canvas = newCanvas(source.width, source.height);
  const ctx = canvas.getContext('2d');
  if (!ctx) return source;
  ctx.translate(canvas.width, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(source, 0, 0);
  return canvas;
}

export type PhotoFormat = 'jpeg' | 'png' | 'webp';

/** Save the canvas; with maxBytes, use the best quality that still fits. */
export async function saveCanvas(canvas: HTMLCanvasElement, format: PhotoFormat, maxBytes?: number): Promise<Blob> {
  const encode = (quality: number) =>
    new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('The picture could not be saved. Try a smaller size.'))), `image/${format}`, quality),
    );
  let blob = await encode(0.92);
  if (maxBytes && format !== 'png') {
    for (let quality = 0.85; blob.size > maxBytes && quality > 0.3; quality -= 0.08) blob = await encode(quality);
  }
  return blob;
}
