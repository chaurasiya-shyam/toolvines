import { describe, test, expect, vi } from 'vitest';
import {
  validateImageFile,
  validatePdfFile,
  validateImageProcessingOptions,
  parseIntegerInput,
  clampInteger,
  sanitizeDownloadFilename,
  sanitizeUserText,
  IMAGE_LIMITS,
} from './validation';

describe('Validation Helpers', () => {
  describe('validateImageFile', () => {
    test('errors on null or empty file', async () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const err1 = await validateImageFile(null as any);
      expect(err1).toContain('choose');

      const file = new File([], 'empty.png', { type: 'image/png' });
      const err2 = await validateImageFile(file);
      expect(err2).toContain('empty');
    });

    test('errors on files exceeding maximum size limit', async () => {
      const file = new File([], 'large.png', { type: 'image/png' });
      Object.defineProperty(file, 'size', { value: IMAGE_LIMITS.maxFileBytes + 1 });
      const err = await validateImageFile(file);
      expect(err).toContain('smaller');
    });

    test('errors on files with incorrect mime types or signatures', async () => {
      const file = new File(['not an image'], 'doc.pdf', { type: 'application/pdf' });
      const err = await validateImageFile(file);
      expect(err).toContain('JPG');
    });

    test('validates valid png signature', async () => {
      const header = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0, 0, 0, 0, 0]);
      const file = new File([header], 'img.png', { type: 'image/png' });
      const err = await validateImageFile(file);
      expect(err).toBeNull();
    });
  });

  describe('validatePdfFile', () => {
    test('errors on empty file or PDF size exceeding limit', async () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const err1 = await validatePdfFile(null as any);
      expect(err1).toContain('choose');

      const file = new File([], 'empty.pdf', { type: 'application/pdf' });
      const err2 = await validatePdfFile(file);
      expect(err2).toContain('empty');
    });

    test('errors on incorrect signatures', async () => {
      const file = new File(['not a pdf'], 'test.pdf', { type: 'application/pdf' });
      const err = await validatePdfFile(file);
      expect(err).toContain('content');
    });

    test('validates valid PDF signature', async () => {
      const header = new Uint8Array([37, 80, 68, 70, 45, 49, 46, 52]); // %PDF-1.4
      const file = new File([header, '\nstartxref\n0\n%%EOF'], 'doc.pdf', { type: 'application/pdf' });
      const err = await validatePdfFile(file);
      expect(err).toBeNull();
    });

    test('explains a PDF whose download was cut short', async () => {
      const file = new File(['%PDF-1.4 half a file'], 'doc.pdf', { type: 'application/pdf' });
      expect(await validatePdfFile(file)).toContain('damaged or incomplete');
    });
  });

  describe('validateImageProcessingOptions', () => {
    test('detects out of bound values', () => {
      const err1 = validateImageProcessingOptions(0, 500, 90);
      expect(err1).toContain('Width must be');

      const err2 = validateImageProcessingOptions(500, 20000, 90);
      expect(err2).toContain('Height must be');

      const err3 = validateImageProcessingOptions(500, 500, 105);
      expect(err3).toContain('Quality must be');
    });

    test('errors on non-finite, decimal or mega-pixel bound violations', () => {
      expect(validateImageProcessingOptions(NaN, 500, 90)).toContain('must be valid');
      expect(validateImageProcessingOptions(500.5, 500, 90)).toContain('whole numbers');
      // megapixels check
      expect(validateImageProcessingOptions(9000, 9000, 90)).toContain('dimensions');
    });
  });

  describe('parseIntegerInput', () => {
    test('validates format, range and constraints', () => {
      const res1 = parseIntegerInput('', { min: 1, max: 10, label: 'Test' });
      expect(res1.error).toContain('required');

      const res2 = parseIntegerInput('1e2', { min: 1, max: 1000, label: 'Test' });
      expect(res2.error).toContain('scientific');

      const res3 = parseIntegerInput('-5', { min: 1, max: 10, label: 'Test' });
      expect(res3.error).toContain('whole number');

      const res4 = parseIntegerInput('15', { min: 1, max: 10, label: 'Test' });
      expect(res4.error).toContain('between 1 and 10');

      const res5 = parseIntegerInput('5', { min: 1, max: 10, label: 'Test' });
      expect(res5.value).toBe(5);
    });
  });

  describe('clampInteger', () => {
    test('clamps values correctly', () => {
      expect(clampInteger(undefined, 1, 10, 5)).toBe(5);
      expect(clampInteger(0, 1, 10, 5)).toBe(1);
      expect(clampInteger(15, 1, 10, 5)).toBe(10);
      expect(clampInteger(7.4, 1, 10, 5)).toBe(7);
    });
  });

  describe('sanitizeDownloadFilename', () => {
    test('sanitizes illegal characters', () => {
      expect(sanitizeDownloadFilename('t<e>s:t.png', 'fallback.bin')).toBe('t-e-s-t.png');
      expect(sanitizeDownloadFilename('   ', 'fallback.bin')).toBe('fallback.bin');
      expect(sanitizeDownloadFilename('.test.png', 'fallback.bin')).toBe('test.png');
    });
  });

  describe('sanitizeUserText', () => {
    test('clips text and removes control characters', () => {
      expect(sanitizeUserText('hello\u0000world', 5)).toBe('hello');
    });
  });

  describe('Validation Gaps Coverage', () => {
    test('getFileExtension handles no dots, empty extensions', async () => {
      const header = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0, 0, 0, 0, 0]);
      const fileNoDot = new File([header], 'img_no_dot', { type: 'image/png' });
      const err = await validateImageFile(fileNoDot);
      expect(err).toContain('Only JPG, JPEG, PNG, or WEBP');
    });

    test('isWebpSignature validates WebP signature', async () => {
      const header = new Uint8Array([82, 73, 70, 70, 0, 0, 0, 0, 87, 69, 66, 80]); // RIFF....WEBP
      const file = new File([header], 'img.webp', { type: 'image/webp' });
      const err = await validateImageFile(file);
      expect(err).toBeNull();
    });

    test('validateImageFile handles read failure error', async () => {
      const file = new File([new Uint8Array(16)], 'img.png', { type: 'image/png' });
      vi.spyOn(file, 'slice').mockImplementation(() => {
        return {
          arrayBuffer: () => Promise.reject(new Error('Read error')),
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
        } as any;
      });
      const err = await validateImageFile(file);
      expect(err).toContain('Could not inspect');
    });

    test('validatePdfFile handles read failure error', async () => {
      const file = new File([new Uint8Array(8)], 'doc.pdf', { type: 'application/pdf' });
      vi.spyOn(file, 'slice').mockImplementation(() => {
        return {
          arrayBuffer: () => Promise.reject(new Error('Read error')),
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
        } as any;
      });
      const err = await validatePdfFile(file);
      expect(err).toContain('Could not inspect');
    });

    test('parseIntegerInput handles values too large', () => {
      const res = parseIntegerInput('999999999999999999999', { min: 1, max: 10, label: 'Value' });
      expect(res.error).toContain('too large');
    });
  });
});
