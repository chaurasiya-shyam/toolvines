import { describe, test, expect } from 'vitest';
import { generateMetadata, generateStaticParams } from '@/app/embed/[id]/page';

describe('Embed Page Routing & SEO', () => {
  test('generateStaticParams returns registered, non-hidden tools', () => {
    const params = generateStaticParams();
    expect(params.length).toBeGreaterThan(0);
    const hasCompoundInterest = params.some((p) => p.id === 'compound-interest-calculator');
    expect(hasCompoundInterest).toBe(true);
  });

  test('generateMetadata returns correct noindex robots and canonical tags', async () => {
    const meta = await generateMetadata({
      params: Promise.resolve({ id: 'compound-interest-calculator' }),
    });

    expect(meta.title).toContain('Compound Interest Calculator');
    expect(meta.alternates?.canonical).toBe('/tools/compound-interest-calculator');
    expect(meta.robots).toEqual({
      index: false,
      follow: true,
    });
  });

  test('generateMetadata returns correct fallback title for missing tools', async () => {
    const meta = await generateMetadata({
      params: Promise.resolve({ id: 'non-existent-tool-id-xyz' }),
    });

    expect(meta.title).toBe('Tool Not Found');
    expect(meta.robots).toEqual({
      index: false,
      follow: false,
    });
  });
});
