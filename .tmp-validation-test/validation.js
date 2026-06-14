"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TEXT_LIMITS = exports.PDF_LIMITS = exports.IMAGE_LIMITS = void 0;
exports.validateImageFile = validateImageFile;
exports.validatePdfFile = validatePdfFile;
exports.validateImageProcessingOptions = validateImageProcessingOptions;
exports.parseIntegerInput = parseIntegerInput;
exports.clampInteger = clampInteger;
exports.sanitizeDownloadFilename = sanitizeDownloadFilename;
exports.sanitizeUserText = sanitizeUserText;
const IMAGE_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const IMAGE_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'webp']);
const PDF_MIME_TYPES = new Set(['application/pdf']);
const PDF_EXTENSIONS = new Set(['pdf']);
exports.IMAGE_LIMITS = {
    minDimension: 1,
    maxDimension: 10000,
    minQuality: 5,
    maxQuality: 100,
    maxFileBytes: 20 * 1024 * 1024,
    maxMegapixels: 40,
};
exports.PDF_LIMITS = {
    maxFileBytes: 40 * 1024 * 1024,
    maxFilesInMerge: 20,
    maxTotalBytesInMerge: 120 * 1024 * 1024,
    maxPageSelection: 500,
};
exports.TEXT_LIMITS = {
    maxInputChars: 200000,
    maxJsonChars: 500000,
};
function getFileExtension(fileName) {
    const parts = fileName.toLowerCase().split('.');
    if (parts.length < 2) {
        return '';
    }
    return parts[parts.length - 1] ?? '';
}
async function readFileHeader(file, bytes = 16) {
    const buffer = await file.slice(0, bytes).arrayBuffer();
    return new Uint8Array(buffer);
}
function isJpegSignature(header) {
    return header.length >= 3 && header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff;
}
function isPngSignature(header) {
    return (header.length >= 8
        && header[0] === 0x89
        && header[1] === 0x50
        && header[2] === 0x4e
        && header[3] === 0x47
        && header[4] === 0x0d
        && header[5] === 0x0a
        && header[6] === 0x1a
        && header[7] === 0x0a);
}
function isWebpSignature(header) {
    if (header.length < 12) {
        return false;
    }
    const riff = String.fromCharCode(header[0], header[1], header[2], header[3]);
    const webp = String.fromCharCode(header[8], header[9], header[10], header[11]);
    return riff === 'RIFF' && webp === 'WEBP';
}
function isPdfSignature(header) {
    if (header.length < 5) {
        return false;
    }
    const value = String.fromCharCode(header[0], header[1], header[2], header[3], header[4]);
    return value === '%PDF-';
}
async function validateImageFile(file) {
    if (!file) {
        return 'Please choose an image file.';
    }
    if (file.size <= 0) {
        return 'The selected image file is empty.';
    }
    if (file.size > exports.IMAGE_LIMITS.maxFileBytes) {
        return `Image must be smaller than ${Math.round(exports.IMAGE_LIMITS.maxFileBytes / (1024 * 1024))}MB.`;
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
    }
    catch {
        return 'Could not inspect image file content. Please try another file.';
    }
    return null;
}
async function validatePdfFile(file) {
    if (!file) {
        return 'Please choose a PDF file.';
    }
    if (file.size <= 0) {
        return 'The selected PDF file is empty.';
    }
    if (file.size > exports.PDF_LIMITS.maxFileBytes) {
        return `PDF must be smaller than ${Math.round(exports.PDF_LIMITS.maxFileBytes / (1024 * 1024))}MB.`;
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
    }
    catch {
        return 'Could not inspect PDF file content. Please try another file.';
    }
    return null;
}
function validateImageProcessingOptions(width, height, quality) {
    if (!Number.isFinite(width) || !Number.isFinite(height) || !Number.isFinite(quality)) {
        return 'Width, height, and quality must be valid numbers.';
    }
    if (!Number.isInteger(width) || !Number.isInteger(height)) {
        return 'Width and height must be whole numbers.';
    }
    if (width < exports.IMAGE_LIMITS.minDimension || width > exports.IMAGE_LIMITS.maxDimension) {
        return `Width must be between ${exports.IMAGE_LIMITS.minDimension} and ${exports.IMAGE_LIMITS.maxDimension} pixels.`;
    }
    if (height < exports.IMAGE_LIMITS.minDimension || height > exports.IMAGE_LIMITS.maxDimension) {
        return `Height must be between ${exports.IMAGE_LIMITS.minDimension} and ${exports.IMAGE_LIMITS.maxDimension} pixels.`;
    }
    if (quality < exports.IMAGE_LIMITS.minQuality || quality > exports.IMAGE_LIMITS.maxQuality) {
        return `Quality must be between ${exports.IMAGE_LIMITS.minQuality}% and ${exports.IMAGE_LIMITS.maxQuality}%.`;
    }
    const megapixels = (width * height) / 1000000;
    if (megapixels > exports.IMAGE_LIMITS.maxMegapixels) {
        return `Image dimensions are too large (${megapixels.toFixed(1)}MP). Keep it below ${exports.IMAGE_LIMITS.maxMegapixels}MP.`;
    }
    return null;
}
function parseIntegerInput(rawValue, options) {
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
function clampInteger(value, min, max, fallback) {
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
function sanitizeDownloadFilename(value, fallback) {
    const trimmed = value.trim();
    const safe = (trimmed || fallback)
        .replace(/[<>:"/\\|?*\x00-\x1F]/g, '-')
        .replace(/\s+/g, ' ')
        .replace(/^\.+/, '')
        .slice(0, 120)
        .trim();
    return safe || fallback;
}
function sanitizeUserText(input, maxLength) {
    return input
        .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
        .slice(0, maxLength);
}
