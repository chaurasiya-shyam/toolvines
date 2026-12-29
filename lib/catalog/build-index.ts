import { isToolAccessible } from '@/lib/catalog/availability';
import { tools } from '@/lib/catalog/data';
import { toolIntentAliases } from '@/lib/catalog/tool-intent-aliases';
import { lightToolHasCategory, toLightTool, type LightTool } from '@/lib/catalog/light-tool';

/** Build-time only: these read the full catalogue. */
export function buildLightCatalog(): LightTool[] {
  return tools.filter(isToolAccessible).map(toLightTool);
}

const MENU_CATEGORIES = ['pdf-tools', 'image-tools', 'annotation-tools', 'document-tools', 'developer-tools', 'calculators', 'utilities'];

const PINNED_TOOLS: Record<string, string[]> = {
  'pdf-tools': ['pdf-merger', 'pdf-page-extractor', 'pdf-splitter'],
  'image-tools': ['qr-code-generator', 'image-resizer', 'image-compressor', 'universal-image-converter'],
  'annotation-tools': ['annotation-viewer'],
  'document-tools': ['word-counter-pro', 'doc-text-cleaner', 'case-converter', 'text-diff-checker'],
  'developer-tools': ['json-formatter', 'json-validator', 'jwt-decoder', 'base64-encoder-decoder'],
  calculators: ['age-calculator', 'bmi-calculator', 'pregnancy-due-date-calculator'],
  utilities: ['unix-timestamp-converter', 'world-clock', 'days-countdown-timer', 'business-days-calculator'],
};

const FOOTER_TOOLS = [
  'json-formatter', 'pdf-merger', 'image-compressor', 'age-calculator', 'qr-code-generator',
  'case-converter', 'pdf-to-images', 'image-to-pdf', 'base64-encoder-decoder', 'url-encoder',
];

/** The few tool names and links the header and footer show on every page. */
export function buildShellIndex() {
  const light = buildLightCatalog();
  const link = ({ id, name, beta }: LightTool) => ({ id, name, beta });
  return {
    subdomains: Object.fromEntries(light.filter((tool) => tool.subdomainSlug).map((tool) => [tool.id, tool.subdomainSlug!])),
    menu: MENU_CATEGORIES.map((id) => {
      const pinned = PINNED_TOOLS[id] ?? [];
      return {
        id,
        tools: light
          .filter((tool) => lightToolHasCategory(tool, id))
          .sort((a, b) => Number(pinned.includes(b.id)) - Number(pinned.includes(a.id)) || a.name.localeCompare(b.name))
          .slice(0, 4)
          .map(link),
      };
    }),
    footer: FOOTER_TOOLS.flatMap((id) => light.filter((tool) => tool.id === id)).map(link),
  };
}

export function buildSearchKeywords(): Record<string, string[]> {
  return Object.fromEntries(
    tools.filter(isToolAccessible).map((tool) => [tool.id, [...new Set(tool.keywords.map((k) => k.toLowerCase()))]]),
  );
}

export function buildSearchAliases() {
  return toolIntentAliases.map(({ slug, title, description, canonicalToolId }) => ({
    slug,
    title,
    description,
    toolId: canonicalToolId,
  }));
}
