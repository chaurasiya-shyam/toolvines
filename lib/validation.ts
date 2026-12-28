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

/** PDFs over this size still open, but the tools warn that they may be slow. */
export const LARGE_FILE_WARNING_BYTES = 25 * 1024 * 1024;

export const PDF_LIMITS = {
  // Same ceiling as the shared upload box: big scans can be tried after a warning.
  maxFileBytes: 100 * 1024 * 1024,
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
    // Every complete PDF ends with a "startxref" marker. Without one the download or copy was cut short.
    const tail = await file.slice(Math.max(0, file.size - 65_536)).arrayBuffer();
    if (!new TextDecoder('latin1').decode(tail).includes('startxref')) {
      return 'This PDF is damaged or incomplete. Please download or export it again.';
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

export interface FileValidationOptions {
  maxBytes?: number;
  allowedExtensions?: string[];
  allowedMimeTypes?: string[];
  required?: boolean;
}

export async function validateFile(file: File | undefined | null, options: FileValidationOptions = {}): Promise<string | null> {
  if (!file) {
    return options.required ? 'Please select a file.' : null;
  }

  if (file.size <= 0) {
    return 'The selected file is empty.';
  }

  if (options.maxBytes && file.size > options.maxBytes) {
    const sizeMb = Math.round(options.maxBytes / (1024 * 1024));
    return `File must be smaller than ${sizeMb}MB.`;
  }

  const extension = getFileExtension(file.name);
  
  if (options.allowedExtensions && options.allowedExtensions.length > 0) {
    const allowedSet = new Set(options.allowedExtensions.map((ext) => ext.toLowerCase().replace(/^\./, '')));
    if (!allowedSet.has(extension)) {
      return `File type is not supported. Allowed formats: ${options.allowedExtensions.join(', ')}`;
    }
  }

  if (options.allowedMimeTypes && options.allowedMimeTypes.length > 0) {
    const mime = file.type.toLowerCase();
    const allowedMimes = options.allowedMimeTypes.map((m) => m.toLowerCase());
    const match = allowedMimes.some((m) => {
      if (m.endsWith('/*')) {
        return mime.startsWith(m.replace('/*', '/'));
      }
      return mime === m;
    });
    if (!match) {
      return 'File content format is not supported.';
    }
  }

  return null;
}

export function validateRange(value: number, min: number, max: number, label: string): string | null {
  if (!Number.isFinite(value)) {
    return `${label} must be a valid number.`;
  }
  if (value < min || value > max) {
    return `${label} must be between ${min} and ${max}.`;
  }
  return null;
}

export interface NumberValidationOptions {
  min?: number;
  max?: number;
  allowDecimals?: boolean;
  label: string;
  required?: boolean;
}

export function validateNumber(value: number | string | undefined | null, options: NumberValidationOptions): { value: number | null; error: string | null } {
  if (value === undefined || value === null || String(value).trim() === '') {
    return {
      value: null,
      error: options.required ? `${options.label} is required.` : null,
    };
  }

  const rawStr = String(value).trim();
  if (/[eE]/.test(rawStr)) {
    return { value: null, error: `${options.label} cannot use scientific notation.` };
  }

  const hasDecimal = rawStr.includes('.');
  if (!options.allowDecimals && hasDecimal) {
    return { value: null, error: `${options.label} must be a whole number.` };
  }

  const numPattern = options.allowDecimals ? /^-?\d*(\.\d+)?$/ : /^-?\d+$/;
  if (!numPattern.test(rawStr)) {
    return { value: null, error: `${options.label} must be a valid number.` };
  }

  const parsed = Number(rawStr);
  if (!Number.isFinite(parsed)) {
    return { value: null, error: `${options.label} is not a valid number.` };
  }

  if (options.min !== undefined && parsed < options.min) {
    return { value: null, error: `${options.label} must be at least ${options.min}.` };
  }

  if (options.max !== undefined && parsed > options.max) {
    return { value: null, error: `${options.label} must be at most ${options.max}.` };
  }

  return { value: parsed, error: null };
}

export function validateUrl(value: string | undefined | null, options?: { protocols?: string[]; required?: boolean; label?: string }): string | null {
  const label = options?.label ?? 'URL';
  if (value === undefined || value === null || value.trim() === '') {
    return options?.required ? `${label} is required.` : null;
  }

  const trimmed = value.trim();
  try {
    const url = new URL(trimmed);
    if (options?.protocols && options.protocols.length > 0) {
      const allowedProtocols = options.protocols.map((p) => p.toLowerCase().replace(/:?$/, ':'));
      if (!allowedProtocols.includes(url.protocol.toLowerCase())) {
        return `${label} must use protocol: ${options.protocols.join(' or ')}.`;
      }
    }
    return null;
  } catch {
    return `${label} is not a valid URL.`;
  }
}

export function validateEmail(value: string | undefined | null, options?: { required?: boolean }): string | null {
  if (value === undefined || value === null || value.trim() === '') {
    return options?.required ? 'Email address is required.' : null;
  }

  const trimmed = value.trim();
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(trimmed)) {
    return 'Please enter a valid email address.';
  }

  return null;
}

const DECODABLE_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/bmp']);

/** Returns a message when the browser cannot open a common image format, or null when it can. */
export function checkImageReadable(file: File): Promise<string | null> {
  if (typeof createImageBitmap !== 'function' || !DECODABLE_IMAGE_TYPES.has(file.type.toLowerCase())) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    const finish = (message: string | null) => {
      clearTimeout(timer);
      URL.revokeObjectURL(url);
      resolve(message);
    };
    // Let a very slow device continue instead of refusing a good photo.
    const timer = setTimeout(() => finish(null), 15_000);
    image.onload = () => finish(null);
    image.onerror = () => finish(`"${file.name}" is damaged or is not really an image. Please try another file.`);
    image.src = url;
  });
}
