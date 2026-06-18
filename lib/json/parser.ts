export type JsonParseResult = {
  ok: true;
  value: unknown;
} | {
  ok: false;
  error: string;
  line?: number;
  column?: number;
};

function extractPosition(message: string) {
  const lineMatch = message.match(/line\s+(\d+)/i);
  const columnMatch = message.match(/column\s+(\d+)/i);

  return {
    line: lineMatch ? Number(lineMatch[1]) : undefined,
    column: columnMatch ? Number(columnMatch[1]) : undefined,
  };
}

export function parseJsonInput(input: string | undefined | null): JsonParseResult {
  if (input === undefined || input === null) {
    return {
      ok: false,
      error: 'Input is empty.',
    };
  }
  const trimmed = String(input).trim();
  if (!trimmed) {
    return {
      ok: false,
      error: 'Input is empty.',
    };
  }

  try {
    return {
      ok: true,
      value: JSON.parse(trimmed),
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Invalid JSON input.';
    const position = extractPosition(message);

    return {
      ok: false,
      error: message,
      line: position.line,
      column: position.column,
    };
  }
}

export function stringifyJson(input: unknown, indentation: number | '\t' = 2) {
  return JSON.stringify(input, null, indentation);
}
