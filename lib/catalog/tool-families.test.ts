import { describe, expect, test } from 'vitest';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { categories, tools } from '@/lib/catalog/data';
import retiredTools from '@/lib/catalog/retired-tools.json';
import { TOOL_FAMILIES, getToolFamilyMenu } from '@/lib/catalog/tool-families';

const toolIds = new Set(tools.map((tool) => tool.id));

function componentFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return componentFiles(path);
    return path.endsWith('.tsx') && !path.endsWith('.test.tsx') ? [path] : [];
  });
}

describe('tool switcher families', () => {
  test('every tool belongs to exactly one family', () => {
    const listed = TOOL_FAMILIES.flatMap((family) => family.groups.flatMap(([, ids]) => ids));
    expect(listed.filter((id, index) => listed.indexOf(id) !== index)).toEqual([]);
    expect(listed.filter((id) => !toolIds.has(id))).toEqual([]);
    expect([...toolIds].filter((id) => !listed.includes(id))).toEqual([]);
  });

  test('the menu contains the tool the visitor is on', () => {
    const menu = getToolFamilyMenu('ai-email-writer');
    expect(menu?.groups.flatMap((group) => group.items.map((item) => item.id))).toContain('ai-email-writer');
  });

  test('tool components do not draw their own menu of other tools', () => {
    const offenders = componentFiles('components/tools').filter((file) =>
      /TAB_ROUTES|router\.push\(['"`]\/tools\//.test(readFileSync(file, 'utf8')),
    );
    expect(offenders).toEqual([]);
  });
});

describe('retired tools', () => {
  test('point straight at a page that exists and are gone from the catalogue', () => {
    expect(existsSync('lib/catalog/retired-tools.json')).toBe(true);
    const categoryIds = new Set(categories.map((category) => category.id));
    for (const [id, destination] of Object.entries(retiredTools)) {
      expect(toolIds.has(id), id).toBe(false);
      const [, kind, target] = destination.split('?')[0].split('/');
      expect(kind === 'tools' ? toolIds.has(target) : categoryIds.has(target), `${id} -> ${destination}`).toBe(true);
    }
  });
});
