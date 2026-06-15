import type { Tool } from '@/lib/catalog/types';

export function isToolAccessible(tool: Tool | undefined | null): tool is Tool {
  return Boolean(tool && tool.available !== false && tool.hidden !== true);
}
