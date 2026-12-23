import { getSearchTitle, trimDescription } from '@/lib/seo/search-text';
import { describe, test, expect } from 'vitest';
import { buildToolFamilySitemap } from '@/lib/seo/sitemap-helpers';
import {
  buildPageMetadata,
  buildToolMetadata,
  buildCategoryMetadata,
  buildListingMetadata,
  buildIntentRouteMetadata,
  buildNotFoundMetadata,
  getAbsoluteUrl,
} from '@/lib/seo/metadata';
import {
  buildFaqSchema,
  buildSoftwareApplicationSchema,
  buildHowToSchema,
  buildCollectionPageSchema,
} from '@/lib/seo/schema';
import { getToolById } from '@/lib/catalog/helpers';
import { getToolManifest } from '@/lib/catalog/manifests/registry';

describe('SEO & Integration Verification', () => {
  describe('Sitemap', () => {
    test('sitemap generation returns list of absolute urls with valid configuration', () => {
      const urls = buildToolFamilySitemap({}, { priority: 0.8, changeFrequency: 'weekly' });
      expect(urls.length).toBeGreaterThan(0);
      urls.forEach((entry) => {
        expect(entry.url).toContain('http');
        expect(entry.priority).toBeGreaterThanOrEqual(0.1);
        expect(entry.changeFrequency).toBeDefined();
      });
    });
  });

  describe('Metadata Builders', () => {
    test('buildPageMetadata returns correct fields and strips duplicate brand suffix', () => {
      const meta = buildPageMetadata({
        title: 'All Free Online Tools Directory | ToolVines',
        description: 'Desc',
        canonicalPath: '/path',
        ogAlt: 'Alt',
        keywords: ['k'],
      });
      expect(meta.title).toBe('All Free Online Tools Directory');
      expect(meta.description).toBe('Desc');
      expect(meta.alternates?.canonical).toBe('/path');
      expect(meta.openGraph?.title).toBe('All Free Online Tools Directory');
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      expect((meta.openGraph?.images as any)?.[0]).toEqual({
        url: 'https://toolvines.com/og-image.png',
        width: 1200,
        height: 630,
        alt: 'Alt',
      });
    });

    test('buildToolMetadata maps correct fields', () => {
      const tool = getToolById('json-formatter');
      if (tool) {
        const meta = buildToolMetadata(tool);
        expect(meta.title).toBe(getSearchTitle(tool));
        expect(meta.description).toBe(trimDescription(tool.fullDescription || tool.description));
        const expectedCanonical = `/tools/${tool.id}`;
        expect(meta.alternates?.canonical).toBe(expectedCanonical);
      }
    });

    test('buildCategoryMetadata maps correct fields', () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const category = { id: 'pdf-tools', name: 'PDF Tools', description: 'Desc' } as any;
      const meta = buildCategoryMetadata(category, 'Custom Desc');
      expect(meta.title).toBe('PDF Tools');
      expect(meta.description).toBe('Custom Desc');
      expect(meta.alternates?.canonical).toBe('/categories/pdf-tools');
    });

    test('buildListingMetadata builds correctly', () => {
      const meta = buildListingMetadata({
        title: 'Listing',
        description: 'Listing Desc',
        canonicalPath: '/listing',
        ogAlt: 'Listing Alt',
      });
      expect(meta.title).toBe('Listing');
    });

    test('buildIntentRouteMetadata handles template values', () => {
      const meta = buildIntentRouteMetadata({
        title: 'Intent',
        description: 'Intent Desc',
        routePath: '/image-to/jpg',
        canonicalPath: '/tools/universal-image-converter',
      });
      expect(meta.title).toBe('Intent');
      expect(meta.alternates?.canonical).toBe('/tools/universal-image-converter');
    });

    test('buildNotFoundMetadata maps correct fields', () => {
      const meta = buildNotFoundMetadata('Not Found', 'Not Found Desc');
      expect(meta.title).toBe('Not Found');
      expect(meta.description).toBe('Not Found Desc');
      expect(meta.robots).toEqual({ index: false, follow: false });
      expect(meta.alternates?.canonical).toBeNull();
    });

    test('getAbsoluteUrl prepends app URL', () => {
      const url = getAbsoluteUrl('/path');
      expect(url).toContain('/path');
      expect(url).toContain('http');
    });
  });

  describe('Schema Builders', () => {
    test('buildFaqSchema structures mainEntity mapping', () => {
      const faq = buildFaqSchema([{ question: 'Q', answer: 'A' }]);
      expect(faq['@type']).toBe('FAQPage');
      expect(faq.mainEntity[0].name).toBe('Q');
      expect(faq.mainEntity[0].acceptedAnswer.text).toBe('A');
    });

    test('buildSoftwareApplicationSchema maps tool parameters', () => {
      const tool = getToolById('json-formatter');
      if (tool) {
        const manifest = getToolManifest(tool.id);
        const schema = buildSoftwareApplicationSchema(tool, manifest);
        expect(schema['@type']).toBe('SoftwareApplication');
        expect(schema.name).toBe(tool.name);
        expect(schema.url).toContain(`/tools/${tool.id}`);
      }
    });

    test('buildHowToSchema structures steps', () => {
      const tool = getToolById('json-formatter')!;
      const howTo = buildHowToSchema(tool, [{ name: 'Step 1', text: 'Text 1' }]);
      expect(howTo).not.toBeNull();
      if (howTo) {
        expect(howTo['@type']).toBe('HowTo');
        expect(howTo.step[0].name).toBe('Step 1');
        expect(howTo.step[0].text).toBe('Text 1');
      }

      // Null case
      expect(buildHowToSchema(tool, [])).toBeNull();
    });

    test('buildCollectionPageSchema outputs correct structure', () => {
      const schema = buildCollectionPageSchema({
        name: 'Collection',
        description: 'Collection Desc',
        path: '/categories/pdf-tools',
      });
      expect(schema['@type']).toBe('CollectionPage');
      expect(schema.name).toBe('Collection');
      expect(schema.url).toContain('/categories/pdf-tools');
    });
  });
});
