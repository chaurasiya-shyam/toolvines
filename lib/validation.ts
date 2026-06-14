const IMAGE_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const IMAGE_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'webp']);

const PDF_MIME_TYPES = new Set(['application/pdf']);
const PDF_EXTENSIONS = new Set(['pdf']);

export const IMAGE_LIMITS = {
  minDimension: 1,
  maxDimension: 10000,
  minQuality: 5,
  maxQuality: 100,
  maxFileBytes: 20 * 1024 * 1024,
  maxMegapixels: 40,
} as const;

export const PDF_LIMITS = {
  maxFileBytes: 40 * 1024 * 1024,
  maxFilesInMerge: 20,
  maxTotalBytesInMerge: 120 * 1024 * 1024,
  maxPageSelection: 500,
} as const;

export const TEXT_LIMITS = {
  maxInputChars: 200000,
  maxJsonChars: 500000,
} as const;

function getFileExtension(fileName: string): string {
  const parts = fileName.toLowerCase().split('.');
  if (parts.length < 2) {
    return '';
  }
  return parts[parts.length - 1] ?? '';
}

async function readFileHeader(file: File, bytes = 16): Promise<Uint8Array> {
  const buffer = await file.slice(0, bytes).arrayBuffer();
  return new Uint8Array(buffer);
}

function isJpegSignature(header: Uint8Array): boolean {
  return header.length >= 3 && header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff;
}

function isPngSignature(header: Uint8Array): boolean {
  return (
    header.length >= 8
    && header[0] === 0x89
    && header[1] === 0x50
    && header[2] === 0x4e
    && header[3] === 0x47
    && header[4] === 0x0d
    && header[5] === 0x0a
    && header[6] === 0x1a
    && header[7] === 0x0a
  );
}

function isWebpSignature(header: Uint8Array): boolean {
  if (header.length < 12) {
    return false;
  }
  const riff = String.fromCharCode(header[0], header[1], header[2], header[3]);
  const webp = String.fromCharCode(header[8], header[9], header[10], header[11]);
  return riff === 'RIFF' && webp === 'WEBP';
}

function isPdfSignature(header: Uint8Array): boolean {
  if (header.length < 5) {
    return false;
  }
  const value = String.fromCharCode(header[0], header[1], header[2], header[3], header[4]);
  return value === '%PDF-';
}

export async function validateImageFile(file: File): Promise<string | null> {
  if (!file) {
    return 'Please choose an image file.';
  }

  if (file.size <= 0) {
    return 'The selected image file is empty.';
  }

  if (file.size > IMAGE_LIMITS.maxFileBytes) {
    return `Image must be smaller than ${Math.round(IMAGE_LIMITS.maxFileBytes / (1024 * 1024))}MB.`;
  }

  const extension = getFileExtension(file.name);
  const hasAllowedExtension = IMAGE_EXTENSIONS.has(extension);
  const hasAllowedMime = IMAGE_MIME_TYPES.has(file.type.toLowerCase());

  if (!hasAllowedExtension || !hasAllowedMime) {
    return 'Only JPG, JPEG, PNG, or WEBP images are supported.';
  }

  try {
    const header = await readFileHeader(file, 16);
    if (!isJpegSignature(header) && !isPngSignature(header) && !isWebpSignature(header)) {
      return 'The file content does not match a valid JPG, PNG, or WEBP image.';
    }
  } catch {
    return 'Could not inspect image file content. Please try another file.';
  }

  return null;
}

export async function validatePdfFile(file: File): Promise<string | null> {
  if (!file) {
    return 'Please choose a PDF file.';
  }

  if (file.size <= 0) {
    return 'The selected PDF file is empty.';
  }

  if (file.size > PDF_LIMITS.maxFileBytes) {
    return `PDF must be smaller than ${Math.round(PDF_LIMITS.maxFileBytes / (1024 * 1024))}MB.`;
  }

  const extension = getFileExtension(file.name);
  const hasAllowedExtension = PDF_EXTENSIONS.has(extension);
  const hasAllowedMime = PDF_MIME_TYPES.has(file.type.toLowerCase());

  if (!hasAllowedExtension || !hasAllowedMime) {
    return 'Only PDF files are supported.';
  }

  try {
    const header = await readFileHeader(file, 8);
    if (!isPdfSignature(header)) {
      return 'The file content does not match a valid PDF document.';
    }
  } catch {
    return 'Could not inspect PDF file content. Please try another file.';
  }

  return null;
}

export function validateImageProcessingOptions(width: number, height: number, quality: number): string | null {
  if (!Number.isFinite(width) || !Number.isFinite(height) || !Number.isFinite(quality)) {
    return 'Width, height, and quality must be valid numbers.';
  }

  if (!Number.isInteger(width) || !Number.isInteger(height)) {
    return 'Width and height must be whole numbers.';
  }

  if (width < IMAGE_LIMITS.minDimension || width > IMAGE_LIMITS.maxDimension) {
    return `Width must be between ${IMAGE_LIMITS.minDimension} and ${IMAGE_LIMITS.maxDimension} pixels.`;
  }

  if (height < IMAGE_LIMITS.minDimension || height > IMAGE_LIMITS.maxDimension) {
    return `Height must be between ${IMAGE_LIMITS.minDimension} and ${IMAGE_LIMITS.maxDimension} pixels.`;
  }

  if (quality < IMAGE_LIMITS.minQuality || quality > IMAGE_LIMITS.maxQuality) {
    return `Quality must be between ${IMAGE_LIMITS.minQuality}% and ${IMAGE_LIMITS.maxQuality}%.`;
  }

  const megapixels = (width * height) / 1000000;
  if (megapixels > IMAGE_LIMITS.maxMegapixels) {
    return `Image dimensions are too large (${megapixels.toFixed(1)}MP). Keep it below ${IMAGE_LIMITS.maxMegapixels}MP.`;
  }

  return null;
}

export function parseIntegerInput(rawValue: string, options: { min: number; max: number; label: string }): { value: number | null; error: string | null } {
  const value = rawValue.trim();

  if (value.length === 0) {
    return { value: null, error: `${options.label} is required.` };
  }

  if (/[eE]/.test(value)) {
    return { value: null, error: `${options.label} cannot use scientific notation.` };
  }

  if (!/^\d+$/.test(value)) {
    return { value: null, error: `${options.label} must be a whole number.` };
  }

  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed)) {
    return { value: null, error: `${options.label} is too large.` };
  }

  if (parsed < options.min || parsed > options.max) {
    return { value: null, error: `${options.label} must be between ${options.min} and ${options.max}.` };
  }

  return { value: parsed, error: null };
}

export function clampInteger(value: number | undefined, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(value) || value === undefined) {
    return fallback;
  }

  const rounded = Math.round(value);
  if (rounded < min) {
    return min;
  }
  if (rounded > max) {
    return max;
  }
  return rounded;
}

export function sanitizeDownloadFilename(value: string, fallback: string): string {
  const trimmed = value.trim();
  const safe = (trimmed || fallback)
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, '-')
    .replace(/\s+/g, ' ')
    .replace(/^\.+/, '')
    .slice(0, 120)
    .trim();

  return safe || fallback;
}

export function sanitizeUserText(input: string, maxLength: number): string {
  return input
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
    .slice(0, maxLength);
}
