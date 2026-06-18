import { parseJsonInput } from '@/lib/json/parser';

export type JsonValidation = {
  valid: boolean;
  reason?: string;
  line?: number;
  column?: number;
  suggestions: string[];
};

export function validateJsonInput(input: string | undefined | null): JsonValidation {
  const parsed = parseJsonInput(input);

  if (parsed.ok) {
    return {
      valid: true,
      suggestions: [
        'JSON is valid and ready to process.',
      ],
    };
  }

  return {
    valid: false,
    reason: parsed.error,
    line: parsed.line,
    column: parsed.column,
    suggestions: [
      'Check for trailing commas in arrays and objects.',
      'Ensure all keys and string values use double quotes.',
      'Confirm braces and brackets are balanced.',
    ],
  };
}
