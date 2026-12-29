import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { tools } from '@/lib/catalog';
import { getDataHandling } from './data-handling';

describe('getDataHandling', () => {
  it('never describes an AI tool as local', () => {
    for (const tool of tools.filter((t) => t.categoryId === 'ai-tools')) expect(getDataHandling(tool).kind).toBe('ai');
  });

  it('only lists tools that exist', () => {
    const source = readFileSync('lib/catalog/data-handling.ts', 'utf8');
    const ids = [...source.matchAll(/^ {2}'([a-z0-9-]+)':/gm)].map((match) => match[1]);
    const known = new Set(tools.map((tool) => tool.id));
    expect(ids.length).toBeGreaterThan(10);
    expect(ids.filter((id) => !known.has(id))).toEqual([]);
  });

  it('keeps ordinary file tools local', () => {
    const merger = tools.find((tool) => tool.id === 'pdf-merger')!;
    expect(getDataHandling(merger).kind).toBe('local');
  });
});
