import type { Tool } from '@/lib/catalog';
import type { ToolAssistantSuggestion } from '@/lib/tool-types';

type QueryValue = string | string[] | undefined;

function readString(value: QueryValue) {
  if (!value) {
    return undefined;
  }

  return Array.isArray(value) ? value[0] : value;
}

function parseNumber(value: QueryValue) {
  const raw = readString(value);
  if (!raw) {
    return undefined;
  }

  const parsed = Number(raw);
  if (Number.isNaN(parsed)) {
    return undefined;
  }

  return parsed;
}

export function getWorkflowConfigFromSearchParams(
  tool: Tool,
  searchParams?: Record<string, QueryValue>
): ToolAssistantSuggestion | null {
  if (!searchParams) {
    return null;
  }

  const isImage = tool.family === 'image';

  const targetRaw = readString(searchParams.target)?.toLowerCase() ?? '';
  const targetMatch = targetRaw.match(/^(\d{1,4})kb$/);

  const formatParam = (readString(searchParams.format) || readString(searchParams.to))?.toLowerCase();
  const universalFormat = isImage && (formatParam === 'jpg' || formatParam === 'jpeg'
    ? 'jpeg'
    : formatParam === 'png'
      ? 'png'
      : formatParam === 'webp'
        ? 'webp'
        : formatParam === 'avif'
          ? 'avif'
          : formatParam === 'bmp'
            ? 'bmp'
            : formatParam === 'tif' || formatParam === 'tiff'
              ? 'tiff'
        : undefined);

  const format = universalFormat === 'jpeg' || universalFormat === 'png' || universalFormat === 'webp'
    ? universalFormat
    : undefined;

  const workflowConfig: ToolAssistantSuggestion = {
    width: isImage ? parseNumber(searchParams.width) : undefined,
    height: isImage ? parseNumber(searchParams.height) : undefined,
    quality: isImage ? parseNumber(searchParams.quality) : undefined,
    maxKb: isImage ? (targetMatch ? Number(targetMatch[1]) : parseNumber(searchParams.maxKb ?? searchParams.maxkb)) : undefined,
    format,
    universalFormat: universalFormat || undefined,
    country: readString(searchParams.country),
    to: isImage ? readString(searchParams.to) : undefined,
    from: isImage ? readString(searchParams.from) : undefined,
  };

  const hasAnyConfig =
    workflowConfig.width !== undefined ||
    workflowConfig.height !== undefined ||
    workflowConfig.quality !== undefined ||
    workflowConfig.maxKb !== undefined ||
    workflowConfig.format !== undefined ||
    workflowConfig.country !== undefined ||
    workflowConfig.to !== undefined ||
    workflowConfig.from !== undefined;

  if (!hasAnyConfig) {
    return null;
  }

  return workflowConfig;
}

export function getWorkflowConfigFromSearchString(
  tool: Tool,
  searchString: string
): ToolAssistantSuggestion | null {
  if (!searchString) {
    return null;
  }

  const params = new URLSearchParams(searchString);
  const record: Record<string, string> = {};
  params.forEach((value, key) => {
    if (!(key in record)) {
      record[key] = value;
    }
  });

  return getWorkflowConfigFromSearchParams(tool, record);
}

export function mergeWorkflowConfigs(
  base?: ToolAssistantSuggestion | null,
  override?: ToolAssistantSuggestion | null
): ToolAssistantSuggestion | null {
  if (!base && !override) {
    return null;
  }
  if (!base) {
    return override ?? null;
  }
  if (!override) {
    return base;
  }

  const merged: ToolAssistantSuggestion = { ...base };
  for (const [key, value] of Object.entries(override) as [
    keyof ToolAssistantSuggestion,
    ToolAssistantSuggestion[keyof ToolAssistantSuggestion],
  ][]) {
    if (value !== undefined) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (merged as any)[key] = value;
    }
  }

  return merged;
}
