import { describe, expect, test } from 'vitest';
import { aiProcessRequestSchema } from './http-security';
import { aiOptionsSchema, MAX_AI_MESSAGE_CHARS } from './task-specs';
import { categorySchema, toolManifestSchema } from '../catalog/schemas';

describe('Zod v4 runtime schema compatibility', () => {
  test('preserves AI option strictness and UTF-16 input limits', () => {
    expect(aiOptionsSchema.safeParse({ tone: 'friendly', length: 'short' }).success).toBe(true);
    expect(aiOptionsSchema.safeParse({ unknownOption: true }).success).toBe(false);
    const request = { tool: 'ai-email-writer', prompt: 'नमस्ते', mode: 'generate' };
    expect(aiProcessRequestSchema.safeParse(request).success).toBe(true);
    expect(aiProcessRequestSchema.safeParse({ ...request, tool: 'invalid-tool' }).success).toBe(false);
    expect(aiProcessRequestSchema.safeParse({ ...request, messages: [{ role: 'user', content: 'क'.repeat(MAX_AI_MESSAGE_CHARS+1) }] }).success).toBe(false);
  });
  test('retains readable issue paths and rejects missing catalog fields', () => {
    const malformed = categorySchema.safeParse({ id: '', name: 'x', icon: 'x', description: 'x' });
    expect(malformed.success).toBe(false);
    if (!malformed.success) expect(malformed.error.issues[0].path).toEqual(['id']);
    expect(toolManifestSchema.safeParse({ toolId: 'pdf-merger', assistant: null }).success).toBe(true);
    expect(toolManifestSchema.safeParse({ assistant: null }).success).toBe(false);
  });
});
