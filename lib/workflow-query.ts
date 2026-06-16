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
  if (!searchParams || tool.family !== 'image') {
    return null;
  }

  const targetRaw = readString(searchParams.target)?.toLowerCase() ?? '';
  const targetMatch = targetRaw.match(/^(\d{1,4})kb$/);

  const formatParam = readString(searchParams.format)?.toLowerCase();
  const universalFormat = formatParam === 'jpg' || formatParam === 'jpeg'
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
        : undefined;

  const format = universalFormat === 'jpeg' || universalFormat === 'png' || universalFormat === 'webp'
    ? universalFormat
    : undefined;

  const workflowConfig: ToolAssistantSuggestion = {
    width: parseNumber(searchParams.width),
    height: parseNumber(searchParams.height),
    quality: parseNumber(searchParams.quality),
    maxKb: targetMatch ? Number(targetMatch[1]) : parseNumber(searchParams.maxkb),
    format,
    universalFormat,
  };

  if (!workflowConfig.width && !workflowConfig.height && !workflowConfig.quality && !workflowConfig.maxKb && !workflowConfig.format) {
    return null;
  }

  return workflowConfig;
}
