import { describe, expect, it } from 'vitest';
import {
  getWorkflowConfigFromSearchParams,
  getWorkflowConfigFromSearchString,
  mergeWorkflowConfigs,
} from './workflow-query';
import type { Tool } from '@/lib/catalog';

describe('Workflow Query Param Parser', () => {
  const mockImageTool = {
    id: 'image-resizer',
    name: 'Image Resizer',
    description: 'Mock',
    category: 'image-tools',
    family: 'image',
    featured: true,
  } as Tool;

  const mockPdfTool = {
    id: 'pdf-merger',
    name: 'PDF Merger',
    description: 'Mock',
    category: 'pdf-tools',
    family: 'pdf',
    featured: false,
  } as Tool;

  it('returns null if searchParams is undefined', () => {
    expect(getWorkflowConfigFromSearchParams(mockImageTool, undefined)).toBeNull();
  });

  it('returns null if tool family is not image', () => {
    const params = { target: '50kb' };
    expect(getWorkflowConfigFromSearchParams(mockPdfTool, params)).toBeNull();
  });

  it('parses target string containing kb correctly', () => {
    const params = { target: '150kb' };
    const result = getWorkflowConfigFromSearchParams(mockImageTool, params);
    expect(result).not.toBeNull();
    expect(result?.maxKb).toBe(150);
  });

  it('handles empty or invalid inputs', () => {
    // Completely empty parameters
    expect(getWorkflowConfigFromSearchParams(mockImageTool, {})).toBeNull();

    // Invalid numbers should parse to undefined
    const invalidParams = { width: 'abc', height: '100px', quality: 'high', maxkb: '1.5mb' };
    expect(getWorkflowConfigFromSearchParams(mockImageTool, invalidParams)).toBeNull();
  });

  it('parses valid numeric options', () => {
    const params = {
      width: '800',
      height: ['600', '1000'], // Array version
      quality: '90',
      maxkb: '200',
    };
    const result = getWorkflowConfigFromSearchParams(mockImageTool, params);
    expect(result).toEqual({
      width: 800,
      height: 600,
      quality: 90,
      maxKb: 200,
      format: undefined,
      universalFormat: undefined,
    });
  });

  it('parses various image formats correctly', () => {
    const formats = [
      { param: 'jpg', expectedFormat: 'jpeg', expectedUniversal: 'jpeg' },
      { param: 'jpeg', expectedFormat: 'jpeg', expectedUniversal: 'jpeg' },
      { param: 'png', expectedFormat: 'png', expectedUniversal: 'png' },
      { param: 'webp', expectedFormat: 'webp', expectedUniversal: 'webp' },
      { param: 'avif', expectedFormat: undefined, expectedUniversal: 'avif' },
      { param: 'bmp', expectedFormat: undefined, expectedUniversal: 'bmp' },
      { param: 'tiff', expectedFormat: undefined, expectedUniversal: 'tiff' },
      { param: 'tif', expectedFormat: undefined, expectedUniversal: 'tiff' },
    ];

    for (const { param, expectedFormat, expectedUniversal } of formats) {
      const result = getWorkflowConfigFromSearchParams(mockImageTool, { format: param });
      if (expectedFormat === undefined) {
        expect(result).toBeNull();
      } else {
        expect(result).toEqual({
          width: undefined,
          height: undefined,
          quality: undefined,
          maxKb: undefined,
          format: expectedFormat,
          universalFormat: expectedUniversal,
        });
      }
    }
  });

  it('parses universal formats even when format is unsupported, if other parameters are set', () => {
    const params = { format: 'avif', width: '500' };
    const result = getWorkflowConfigFromSearchParams(mockImageTool, params);
    expect(result).toEqual({
      width: 500,
      height: undefined,
      quality: undefined,
      maxKb: undefined,
      format: undefined,
      universalFormat: 'avif',
    });
  });

  it('parses workflow config from raw URL search string and merges overrides cleanly', () => {
    const base = getWorkflowConfigFromSearchParams(mockImageTool, {
      from: 'jpg',
      format: 'png',
      quality: '80',
    });
    const urlOverride = getWorkflowConfigFromSearchString(
      mockImageTool,
      '?quality=92&width=640'
    );
    const merged = mergeWorkflowConfigs(base, urlOverride);

    expect(merged?.from).toBe('jpg');
    expect(merged?.format).toBe('png');
    expect(merged?.quality).toBe(92);
    expect(merged?.width).toBe(640);
  });
});
