import { categories, tools } from '@/lib/catalog/data';
import type { Tool } from '@/lib/catalog/types';

export const navCategoryIds = categories.map((category) => category.id);

export function getCategoryById(id: string) {
  return categories.find((category) => category.id === id);
}

export function isToolAvailable(tool: Tool) {
  return tool.available !== false;
}

export function getToolById(id: string) {
  return tools.find((tool) => tool.id === id);
}

export function getRelatedTools(tool: Tool, size = 3) {
  return tools.filter((item) => item.categoryId === tool.categoryId && item.id !== tool.id).slice(0, size);
}

export function getToolsByCategory(categoryId: string) {
  return tools.filter((tool) => tool.categoryId === categoryId);
}
