import { test, expect } from 'vitest';
import { getToolById } from '@/lib/catalog/helpers';
import { buildToolMetadata } from '@/lib/seo/metadata';

export function runToolSeoTests(toolId: string) {
  test('passes SEO quality checks', () => {
    const tool = getToolById(toolId);
    if (tool) {
      // Basic text checks
      expect(tool.name).toBeTruthy();
      expect(tool.description).toBeTruthy();
      expect(tool.keywords).toBeInstanceOf(Array);
      expect(tool.keywords.length).toBeGreaterThan(0);

      // Metadata builder tests
      const toolMetadata = buildToolMetadata(tool);
      expect(toolMetadata).toBeDefined();
      expect(toolMetadata.title).toContain(tool.name);
      expect(toolMetadata.description).toBe(tool.description);
      expect(toolMetadata.alternates?.canonical).toBe(`/tools/${toolId}`);
      expect(toolMetadata.openGraph?.url?.toString()).toContain(`/tools/${toolId}`);
    }
  });
}
