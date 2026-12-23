import type { AiChatMessage, AiGenerateOptions } from '@/lib/ai/types';
import { splitTextIntoFormattingChunks } from '@/lib/ai/ocr-formatter';

/** Everything the browser sends to the AI. `aiProcessRequestSchema` on the server refuses anything else. */
export interface AiRequest {
  tool: string;
  prompt: string;
  messages?: AiChatMessage[];
  options?: AiGenerateOptions;
  mode?: 'generate' | 'chat' | 'json';
}

export interface AiCredits {
  remaining: number;
  limit: number;
}

export interface AiResult {
  text: string;
  /** The answer was cut off at the length limit. */
  truncated: boolean;
  credits: AiCredits | null;
  structuredData?: Record<string, unknown>;
}

interface AiPayload {
  text?: unknown;
  data?: unknown;
  message?: unknown;
  truncated?: unknown;
  quotaRemaining?: unknown;
  quotaLimit?: unknown;
  structuredData?: Record<string, unknown>;
}

const NO_CONNECTION = 'Could not reach the AI service. Check your connection and try again.';

export function buildAiRequestBody(request: AiRequest): AiRequest {
  const { tool, prompt, messages, options, mode } = request;
  return {
    tool,
    prompt,
    mode: mode ?? (messages?.length ? 'chat' : 'generate'),
    ...(options && Object.keys(options).length > 0 ? { options } : {}),
    ...(messages?.length ? { messages } : {}),
  };
}

function readCredits(payload: AiPayload): AiCredits | null {
  const { quotaRemaining, quotaLimit } = payload;
  return typeof quotaRemaining === 'number' && typeof quotaLimit === 'number'
    ? { remaining: quotaRemaining, limit: quotaLimit }
    : null;
}

async function postToAi(path: 'process' | 'stream', request: AiRequest, signal?: AbortSignal): Promise<Response> {
  let response: Response;
  try {
    response = await fetch(`/api/ai/${path}`, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(buildAiRequestBody(request)),
      signal,
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new Error(NO_CONNECTION);
  }
  if (!response.ok) {
    const payload = (await response.json().catch(() => ({}))) as AiPayload;
    throw new Error(
      typeof payload.message === 'string' ? payload.message : `The AI service returned an error (${response.status}).`,
    );
  }
  return response;
}

/** Asks for a whole answer at once. Throws with a message fit to show when there is no answer. */
export async function callAi(request: AiRequest): Promise<AiResult> {
  const response = await postToAi('process', request);
  const payload = (await response.json()) as AiPayload;
  return {
    text: typeof payload.data === 'string' ? payload.data : '',
    truncated: false,
    credits: readCredits(payload),
    structuredData: payload.structuredData,
  };
}

/** Asks for an answer and hands over the text so far as it arrives. */
export async function streamAi(
  request: AiRequest,
  { onText, signal }: { onText: (textSoFar: string) => void; signal?: AbortSignal },
): Promise<AiResult> {
  const response = await postToAi('stream', request, signal);
  if (!response.body) throw new Error(NO_CONNECTION);

  const result: AiResult = { text: '', truncated: false, credits: null };
  let finished = false;

  const handleEvent = (block: string) => {
    const lines = block.split('\n');
    const name = lines.find((line) => line.startsWith('event:'))?.slice(6).trim();
    const data = lines.filter((line) => line.startsWith('data:')).map((line) => line.slice(5).trim()).join('');
    if (!data) return;

    const payload = JSON.parse(data) as AiPayload;
    result.credits = readCredits(payload) ?? result.credits;
    if (name === 'delta' && typeof payload.text === 'string') {
      result.text += payload.text;
      onText(result.text);
    } else if (name === 'done') {
      finished = true;
      if (typeof payload.text === 'string' && payload.text) result.text = payload.text;
      result.truncated = Boolean(payload.truncated);
    } else if (name === 'error') {
      throw new Error(typeof payload.message === 'string' ? payload.message : NO_CONNECTION);
    }
  };

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  try {
    for (;;) {
      const { value, done } = await reader.read();
      buffer += done ? decoder.decode() : decoder.decode(value, { stream: true });
      const blocks = buffer.split('\n\n');
      buffer = done ? '' : (blocks.pop() ?? '');
      blocks.filter((block) => block.trim()).forEach(handleEvent);
      if (done) break;
    }
  } finally {
    reader.releaseLock();
  }

  if (!finished) throw new Error('The answer stopped part way. Please try again.');
  return result;
}

/** Tidies long extracted text section by section, so the last pages are never dropped. */
export async function formatExtractedTextChunked(
  rawText: string,
  onProgress?: (current: number, total: number) => void,
): Promise<string> {
  const chunks = splitTextIntoFormattingChunks(rawText);
  const formatted: string[] = [];
  for (const [index, chunk] of chunks.entries()) {
    onProgress?.(index + 1, chunks.length);
    const { text } = await callAi({ tool: 'pdf-ocr-tool', prompt: chunk });
    formatted.push((text || chunk).trim());
  }
  return formatted.join('\n\n');
}

/** Reads today's remaining credits without using any. */
export async function fetchAiCredits(): Promise<AiCredits | null> {
  try {
    const response = await fetch('/api/ai/status', { credentials: 'same-origin', cache: 'no-store' });
    if (!response.ok) return null;
    const { quota } = (await response.json()) as { quota?: AiCredits };
    return quota ? { remaining: quota.remaining, limit: quota.limit } : null;
  } catch {
    return null;
  }
}
