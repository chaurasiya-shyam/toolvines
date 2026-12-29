import { describe, expect, it } from 'vitest';
import { tools } from '@/lib/catalog';
import { getDataHandling } from '@/lib/catalog/data-handling';
import { generateToolContent } from '@/lib/seo/content-generator';
import { TOOL_GUIDES } from '@/lib/seo/tool-guides';

const pages = tools.map((tool) => ({ tool, content: generateToolContent(tool) }));

describe('tool page text', () => {
  it('only has guides for tools that exist', () => {
    const ids = new Set(tools.map((tool) => tool.id));
    expect(Object.keys(TOOL_GUIDES).filter((id) => !ids.has(id))).toEqual([]);
  });

  it('never repeats an introduction or an answer across tools', () => {
    const seen = new Map<string, string>();
    const repeated: string[] = [];
    for (const { tool, content } of pages) {
      const privacyAnswer = getDataHandling(tool).detail;
      const texts = [content.introduction, ...content.faqs.map((faq) => faq.answer).filter((a) => a !== privacyAnswer)];
      for (const text of texts) {
        const key = text.split(tool.name).join('');
        const owner = seen.get(key);
        if (owner && owner !== tool.id) repeated.push(`${tool.id} = ${owner}: ${text.slice(0, 80)}`);
        seen.set(key, tool.id);
      }
    }
    expect(repeated).toEqual([]);
  });

  it('never promises local processing for a tool that uses a server or network', () => {
    const promise = /never leaves?|never sent|not sent to|no server|100% (local|private|client)|entirely (in|inside|within) your browser|runs? offline|works? offline|not uploaded/i;
    const wrong: string[] = [];
    for (const { tool, content } of pages) {
      const handling = getDataHandling(tool);
      // Some tools download an engine or data, but the visitor's file really stays put.
      if (handling.kind === 'local' || handling.detail.includes('is not uploaded')) continue;
      for (const text of [content.introduction, ...content.howToUse.map((s) => s.text), ...content.faqs.map((f) => f.answer)]) {
        if (text !== handling.detail && promise.test(text)) wrong.push(`${tool.id}: ${text}`);
      }
    }
    expect(wrong).toEqual([]);
  });
});
