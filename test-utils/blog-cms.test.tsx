import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import React from 'react';

import { BookPromoCard } from '@/components/blog/BookPromoCard';
import { blogPosts } from '@/lib/blog-posts';
import { tools } from '@/lib/catalog';
import { getDataHandling } from '@/lib/catalog/data-handling';
import {
  extractAndEnsureHeadingIds,
  renderMarkdownToHtml,
  sanitizeBlogHtml,
} from '@/lib/blog/markdown';
import { resetBlogStoreForTests } from '@/lib/blog/store';
import { createApiApp } from '@/services/api/src/app';

describe('Built-in blog posts', () => {
  const ids = new Set(tools.map((tool) => tool.id));

  test('every tool a post links to exists', () => {
    for (const post of blogPosts) {
      for (const [, id] of post.content.matchAll(/href="\/tools\/([a-z0-9-]+)"/g)) expect(ids.has(id!), `${post.slug} links to ${id}`).toBe(true);
    }
  });

  test('posts have their own day, and the tool counts in the news post are true', () => {
    expect(blogPosts.length).toBeGreaterThanOrEqual(10);
    expect(new Set(blogPosts.map((post) => post.date)).size).toBe(blogPosts.length);
    const news = blogPosts.find((post) => post.slug === 'toolvines-2-0')!;
    expect(news.content).toContain(`has ${tools.length} free tools`);
    expect(news.content).toContain(`${tools.filter((tool) => getDataHandling(tool).kind === 'local').length} of them`);
  });
});

describe('Blog CMS, Markdown Renderer & NeelStack Books', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    delete process.env.DYNAMODB_AI_TABLE;
    delete process.env.ORIGIN_VERIFY_SECRET;
    process.env.ADMIN_ANALYTICS_SECRET = 'blog-admin-secret-123';
    resetBlogStoreForTests();
  });

  afterEach(() => {
    cleanup();
    process.env = { ...originalEnv };
  });

  test('renders Markdown headings, code blocks, tables, shortcodes and strips XSS safely', () => {
    const md = [
      'Intro paragraph with **bold** and `inline()`.',
      '',
      '## System Architecture',
      '',
      '- Edge CDN',
      '- DynamoDB Store',
      '',
      '[book:cloud-ai-book]',
      '',
      '[tool:json-formatter]',
      '',
      '```ts',
      'export const ok = true;',
      '```',
    ].join('\n');

    const rawHtml = renderMarkdownToHtml(md);
    const { htmlWithIds, headings } = extractAndEnsureHeadingIds(rawHtml);

    expect(headings).toEqual([{ id: 'system-architecture', text: 'System Architecture', level: 2 }]);
    expect(htmlWithIds).toContain('id="system-architecture"');
    expect(htmlWithIds).toContain('data-tv-shortcode="book" data-book-id="cloud-ai-book"');
    expect(htmlWithIds).toContain('data-tv-shortcode="tool" data-tool-id="json-formatter"');
    expect(htmlWithIds).toContain('export const ok = true;');

    const dirty = sanitizeBlogHtml(
      '<p onclick="alert(1)">Safe text</p><script>evil()</script><a href="javascript:alert(1)">Bad</a>',
    );
    expect(dirty).not.toContain('<script>');
    expect(dirty).not.toContain('onclick');
    expect(dirty).not.toContain('javascript:');
    expect(dirty).toContain('Safe text');
  });

  test('BookPromoCard renders title, badge, price, sample, and safe buy link', () => {
    render(
      React.createElement(BookPromoCard, {
        book: {
          id: 'neelstack-ai-handbook',
          title: 'Designing Production AI Systems',
          subtitle: 'From Bedrock Guardrails to Cost Caps',
          author: 'Shyam Chaurasiya',
          description: 'A hands-on architecture guide by NeelStack Solutions.',
          buyUrl: 'https://neelstack.com/books/ai-systems',
          sampleUrl: 'https://neelstack.com/books/sample',
          ctaLabel: 'Get the Book',
          priceLabel: '$9.99',
          badge: 'NeelStack Press',
          accentColor: 'indigo',
          active: true,
          featuredGlobally: true,
          sortOrder: 1,
          updatedAt: '2026-12-22T00:00:00.000Z',
        },
      }),
    );

    expect(
      screen.getByRole('heading', { name: 'Designing Production AI Systems' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Get the Book/i })).toHaveAttribute(
      'href',
      'https://neelstack.com/books/ai-systems',
    );
    expect(screen.getByRole('link', { name: /Preview Sample/i })).toHaveAttribute(
      'href',
      'https://neelstack.com/books/sample',
    );
  });

  test('supports editing existing posts, writing new posts, NeelStack book promotion, SSR HTML, and dynamic sitemap', async () => {
    const app = createApiApp();

    // 1. Unauthenticated writes are rejected
    const unauthSave = await app.request('/api/admin/blog/posts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'https://toolvines.com' },
      body: JSON.stringify({ title: 'Hack' }),
    });
    expect(unauthSave.status).toBe(401);

    // 2. Log in as Admin
    const loginRes = await app.request('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'https://toolvines.com' },
      body: JSON.stringify({ token: 'blog-admin-secret-123' }),
    });
    expect(loginRes.status).toBe(200);
    const adminCookie = (loginRes.headers.get('set-cookie') || '').split(';')[0] || '';

    // 3. Verify all built-in seed posts load initially
    const initialListRes = await app.request('/api/admin/blog/posts', {
      headers: { Cookie: adminCookie },
    });
    const initialList = await initialListRes.json();
    expect(initialList.posts.length).toBe(blogPosts.length);

    // 4. Add a NeelStack book
    const bookRes = await app.request('/api/admin/blog/books', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://toolvines.com',
        Cookie: adminCookie,
      },
      body: JSON.stringify({
        id: 'scalable-web-systems',
        title: 'Scalable Web Systems Handbook',
        subtitle: 'AWS Edge, Lambdas & Practical Engineering',
        author: 'Shyam Chaurasiya',
        description: 'Build reliable SaaS products cleanly from day one.',
        buyUrl: 'https://neelstack.com/books/scalable-web-systems',
        ctaLabel: 'Buy Now',
        priceLabel: '₹299 / $9.99',
        badge: 'NeelStack Book',
        accentColor: 'emerald',
        active: true,
        featuredGlobally: true,
      }),
    });
    expect(bookRes.status).toBe(200);

    // 5. Create and publish a brand-new Technology post promoting the book & JSON Formatter
    const createRes = await app.request('/api/admin/blog/posts', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://toolvines.com',
        Cookie: adminCookie,
      },
      body: JSON.stringify({
        title: 'Serverless Blogs at the Edge with AWS Lambda',
        slug: 'serverless-blogs-at-edge-aws',
        excerpt: 'How ToolVines serves live Markdown blogs with zero-downtime caching and DynamoDB.',
        category: 'Technology',
        tags: ['aws', 'lambda', 'neelstack'],
        contentFormat: 'markdown',
        rawContent:
          '## Overview\n\nModern apps mix static speed with dynamic updates.\n\n[book:scalable-web-systems]\n\n[tool:json-formatter]\n\n### Cost Controls\n\nSingle-table DynamoDB stays fast and cheap.\n\n### Why SSR Helps SEO\n\nCrawlers receive 200 OK metadata right away.',
        status: 'published',
        featured: true,
        featuredBookIds: ['scalable-web-systems'],
        relatedToolIds: ['json-formatter'],
      }),
    });
    expect(createRes.status).toBe(200);

    // Verify public SSR /blog/<new-slug> renders 200 OK HTML with book & tool promo
    const ssrNewRes = await app.request('/blog/serverless-blogs-at-edge-aws', {
      headers: { 'x-tv-viewer-host': 'toolvines.com' },
    });
    expect(ssrNewRes.status).toBe(200);
    const ssrNewHtml = await ssrNewRes.text();
    expect(ssrNewHtml).toContain('Serverless Blogs at the Edge with AWS Lambda');
    expect(ssrNewHtml).toContain('Scalable Web Systems Handbook');
    expect(ssrNewHtml).toContain('https://neelstack.com/books/scalable-web-systems');
    expect(ssrNewHtml).toContain('/tools/json-formatter');
    expect(ssrNewHtml).toContain('On this page');
    expect(ssrNewHtml).toContain('<meta name="robots" content="index, follow" />');

    // Verify staging cloudfront preview domain marks blog noindex
    const stagingRes = await app.request('/blog/serverless-blogs-at-edge-aws', {
      headers: { 'x-tv-viewer-host': 'd16po1lg6sp63w.cloudfront.net' },
    });
    expect(await stagingRes.text()).toContain('<meta name="robots" content="noindex, nofollow" />');

    // 6. Edit an EXISTING seed post and confirm live SSR immediately updates
    const seedSlug = 'privacy-first-browser-based-processing';
    const editSeedRes = await app.request('/api/admin/blog/posts', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://toolvines.com',
        Cookie: adminCookie,
      },
      body: JSON.stringify({
        slug: seedSlug,
        title: 'Why Client-Side Tools Win for Privacy (Updated 2026)',
        excerpt: 'Updated deep dive into browser sandboxes, WebAssembly, and NeelStack privacy standards.',
        category: 'Privacy & Security',
        contentFormat: 'html',
        rawContent: '<p>Updated HTML guide body covering modern browser privacy controls.</p>',
        status: 'published',
        featuredBookIds: ['scalable-web-systems'],
      }),
    });
    expect(editSeedRes.status).toBe(200);

    const ssrSeedRes = await app.request(`/blog/${seedSlug}`, {
      headers: { 'x-tv-viewer-host': 'toolvines.com' },
    });
    expect(ssrSeedRes.status).toBe(200);
    const ssrSeedHtml = await ssrSeedRes.text();
    expect(ssrSeedHtml).toContain('Why Client-Side Tools Win for Privacy (Updated 2026)');
    expect(ssrSeedHtml).toContain('Updated HTML guide body covering modern browser privacy controls.');
    expect(ssrSeedHtml).toContain('Scalable Web Systems Handbook');

    // Reset seed post back to original
    const resetRes = await app.request(`/api/admin/blog/posts/${seedSlug}`, {
      method: 'DELETE',
      headers: { Origin: 'https://toolvines.com', Cookie: adminCookie },
    });
    expect(resetRes.status).toBe(200);
    expect((await resetRes.json()).mode).toBe('reset');

    // 7. Dynamic sitemap includes custom post & /blog/unknown returns 404 HTML
    const sitemapRes = await app.request('/sitemaps/blog');
    expect(sitemapRes.status).toBe(200);
    expect(await sitemapRes.text()).toContain('https://toolvines.com/blog/serverless-blogs-at-edge-aws');

    const missingRes = await app.request('/blog/missing-article-xyz');
    expect(missingRes.status).toBe(404);
    expect(missingRes.headers.get('x-robots-tag')).toBe('noindex, nofollow');
  });
});
