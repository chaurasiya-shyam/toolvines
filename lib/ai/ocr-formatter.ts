import type { AiProviderType } from './types';

const DEFAULT_CHUNK_MAX_CHARS = 5500;

/**
 * Splits long extracted PDF/OCR text along paragraph boundaries so large multi-page documents
 * are formatted without silently dropping pages past single-turn payload limits.
 */
export function splitTextIntoFormattingChunks(
  rawText: string,
  maxChunkChars = DEFAULT_CHUNK_MAX_CHARS,
): string[] {
  const normalized = (rawText || '').replace(/\r\n/g, '\n').trim();
  if (!normalized) return [];
  if (normalized.length <= maxChunkChars) return [normalized];

  const paragraphs = normalized.split(/\n{2,}/);
  const chunks: string[] = [];
  let current = '';

  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (!trimmed) continue;

    if (trimmed.length > maxChunkChars) {
      if (current) {
        chunks.push(current.trim());
        current = '';
      }
      // Split oversized single block on sentence/line boundaries
      for (let i = 0; i < trimmed.length; i += maxChunkChars) {
        chunks.push(trimmed.slice(i, i + maxChunkChars));
      }
      continue;
    }

    const candidate = current ? `${current}\n\n${trimmed}` : trimmed;
    if (candidate.length > maxChunkChars && current) {
      chunks.push(current.trim());
      current = trimmed;
    } else {
      current = candidate;
    }
  }

  if (current.trim()) {
    chunks.push(current.trim());
  }

  return chunks;
}

export interface FormattedOcrResult {
  formattedText: string;
  provider?: string;
  providerType?: AiProviderType;
  model?: string;
  chunksProcessed: number;
}
