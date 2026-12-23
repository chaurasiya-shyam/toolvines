import { getSearchTitle, trimDescription } from '@/lib/seo/search-text';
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
      expect(toolMetadata.title).toBe(getSearchTitle(tool));
      expect(toolMetadata.description).toBe(trimDescription(tool.fullDescription || tool.description));
      const expectedCanonical = tool.subdomainSlug === 'image-resizer'
        ? 'https://image-resizer.toolvines.com/'
        : `/tools/${toolId}`;
      expect(toolMetadata.alternates?.canonical).toBe(expectedCanonical);
      expect(toolMetadata.openGraph?.url?.toString()).toContain(
        tool.subdomainSlug === 'image-resizer' ? 'image-resizer.toolvines.com' : expectedCanonical
      );
    }
  });
}
