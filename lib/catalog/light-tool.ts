import type { Tool } from '@/lib/catalog/types';

/** What a link, card or search result needs, and nothing more. */
export type LightTool = Pick<
  Tool,
  | 'id'
  | 'name'
  | 'description'
  | 'categoryId'
  | 'secondaryCategoryIds'
  | 'category'
  | 'icon'
  | 'featured'
  | 'beta'
  | 'tags'
  | 'subdomainSlug'
>;

/** Drops the long texts, so passing a tool to browser code stays cheap. Empty fields are left out. */
export function toLightTool(tool: LightTool): LightTool {
  return {
    id: tool.id,
    name: tool.name,
    description: tool.description,
    categoryId: tool.categoryId,
    category: tool.category,
    icon: tool.icon,
    ...(tool.secondaryCategoryIds?.length ? { secondaryCategoryIds: tool.secondaryCategoryIds } : {}),
    ...(tool.featured ? { featured: true } : {}),
    ...(tool.beta ? { beta: true } : {}),
    ...(tool.tags?.length ? { tags: tool.tags } : {}),
    ...(tool.subdomainSlug ? { subdomainSlug: tool.subdomainSlug } : {}),
  };
}

export function lightToolHasCategory(tool: Pick<LightTool, 'categoryId' | 'secondaryCategoryIds'>, categoryId: string) {
  return tool.categoryId === categoryId || Boolean(tool.secondaryCategoryIds?.includes(categoryId));
}
