import { describe, expect, it } from 'vitest';
import {
  analyzeMarkdownMetrics,
  htmlToMarkdown,
  markdownToHtml,
  wrapFullHtmlDocument,
} from './markdown-html-converter';

describe('markdownToHtml', () => {
  it('renders headings, bold, italic, strikethrough, task lists, and links without JSX className leaks', () => {
    const md = [
      '# Release Guide',
      '',
      'Use **GFM** with *emphasis*, ~~legacy~~, and `inline()`.',
      '',
      '- [x] Completed step',
      '- [ ] Pending step',
      '',
      'Visit [ToolVines](https://toolvines.com "Home") for more.',
    ].join('\n');

    const html = markdownToHtml(md);
    expect(html).not.toContain('className=');
    expect(html).toContain('<h1 id="release-guide">Release Guide</h1>');
    expect(html).toContain('<strong>GFM</strong>');
    expect(html).toContain('<em>emphasis</em>');
    expect(html).toContain('<del>legacy</del>');
    expect(html).toContain('<code>inline()</code>');
    expect(html).toContain('<input type="checkbox" checked disabled /> Completed step');
    expect(html).toContain('<input type="checkbox" disabled /> Pending step');
    expect(html).toContain('href="https://toolvines.com"');
  });

  it('preserves literal markdown inside fenced code blocks and renders GFM tables with alignment', () => {
    const md = [
      '```ts',
      'const notHeading = "# stay literal";',
      'const stars = "**keep**";',
      '```',
      '',
      '| Name | Score | Ratio |',
      '| :--- | :---: | ---: |',
      '| Alpha | 100 | 1.0 |',
    ].join('\n');

    const html = markdownToHtml(md);
    expect(html).toContain('<pre><code class="language-ts">');
    expect(html).toContain('const stars = &quot;**keep**&quot;;');
    expect(html).not.toContain('<strong>keep</strong>');
    expect(html).toContain('<table><thead><tr>');
    expect(html).toContain('<th style="text-align: center">Score</th>');
    expect(html).toContain('<td style="text-align: right">1.0</td>');
  });

  it('neutralizes javascript: URLs in markdown links and images', () => {
    const html = markdownToHtml('[click](javascript:alert(1)) and ![pic](javascript:evil())');
    expect(html).not.toContain('javascript:');
    expect(html).toContain('click');
  });
});

describe('htmlToMarkdown', () => {
  it('converts headings, nested lists, code blocks, links, entities, and strips scripts', () => {
    const html = `
      <script>alert("xss")</script>
      <style>body { color: red; }</style>
      <h1>Main Title</h1>
      <p>Read <strong>bold</strong> &amp; <em>italic</em> docs at <a href="https://example.com">Example</a>.</p>
      <ul>
        <li>Parent
          <ul>
            <li>Child item</li>
          </ul>
        </li>
      </ul>
      <ol>
        <li>First</li>
        <li>Second</li>
      </ol>
      <pre><code class="language-js">const x = 1;</code></pre>
    `;

    const md = htmlToMarkdown(html);
    expect(md).not.toContain('alert("xss")');
    expect(md).not.toContain('color: red');
    expect(md).toContain('# Main Title');
    expect(md).toContain('**bold** & *italic*');
    expect(md).toContain('[Example](https://example.com)');
    expect(md).toContain('- Parent');
    expect(md).toContain('  - Child item');
    expect(md).toContain('1. First');
    expect(md).toContain('2. Second');
    expect(md).toContain('```js\nconst x = 1;\n```');
  });

  it('converts HTML tables into aligned GFM tables', () => {
    const html = `
      <table>
        <thead>
          <tr><th align="left">Col A</th><th align="center">Col B</th><th align="right">Col C</th></tr>
        </thead>
        <tbody>
          <tr><td>One</td><td>Two</td><td>Three</td></tr>
        </tbody>
      </table>
    `;

    const md = htmlToMarkdown(html);
    expect(md).toContain('| Col A | Col B | Col C |');
    expect(md).toContain('| :--- | :---: | ---: |');
    expect(md).toContain('| One | Two | Three |');
  });
});

describe('wrapFullHtmlDocument and analyzeMarkdownMetrics', () => {
  it('wraps HTML fragment into full document and calculates metrics accurately', () => {
    const doc = wrapFullHtmlDocument('<h1>Hello</h1>', 'My Title & Notes');
    expect(doc).toContain('<!DOCTYPE html>');
    expect(doc).toContain('<title>My Title &amp; Notes</title>');
    expect(doc).toContain('<h1>Hello</h1>');

    const stats = analyzeMarkdownMetrics('# H1\n## H2\n\nWord1 Word2 [L](https://a.co)\n\n```js\ncode\n```\n');
    expect(stats.headings).toBe(2);
    expect(stats.links).toBe(1);
    expect(stats.codeBlocks).toBe(1);
    expect(stats.words).toBeGreaterThanOrEqual(6);
  });
});
