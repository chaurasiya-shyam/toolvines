import { test, expect } from 'vitest';
import { getToolById } from '@/lib/catalog/helpers';
import { categories } from '@/lib/catalog/data';

const VALID_FAMILIES = new Set(['image', 'pdf', 'document', 'ai', 'calculator', 'utility', 'developer']);

export function runToolValidationTests(toolId: string) {
  test('has valid metadata and catalog schema properties', () => {
    const tool = getToolById(toolId);
    expect(tool, `Tool ${toolId} not found in catalog.`).toBeDefined();

    if (tool) {
      expect(tool.name.length).toBeGreaterThanOrEqual(3);
      expect(tool.description.length).toBeGreaterThanOrEqual(20);
      expect(tool.fullDescription.length).toBeGreaterThanOrEqual(40);
      expect(VALID_FAMILIES.has(tool.family)).toBe(true);

      const category = categories.find((c) => c.id === tool.categoryId);
      expect(category, `Category ${tool.categoryId} not found.`).toBeDefined();
      if (category) {
        expect(tool.category).toBe(category.name);
      }

      expect(tool.rating).toBeGreaterThanOrEqual(0);
      expect(tool.rating).toBeLessThanOrEqual(5);
      expect(Number.isInteger(tool.reviews)).toBe(true);
      expect(tool.keywords.length).toBeGreaterThan(0);
    }
  });
}
