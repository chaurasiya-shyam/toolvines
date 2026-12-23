import { describe, expect, test } from 'vitest';
import { aiToolRenderers } from '@/components/tools/ai/registry';
import {
  AI_TOOLS,
  buildChangeRequest,
  buildToolRequest,
  findFormProblem,
  initialValues,
} from '@/components/tools/ai/ai-tools';
import { cleanTranscript, findDanger, firstCodeBlock, gitCommitCommand, plainText, readMetaDescriptions } from '@/components/tools/ai/ai-output';
import { buildAiRequestBody, type AiRequest } from '@/lib/ai-service';
import { aiProcessRequestSchema } from '@/lib/ai/http-security';
import { AI_TASK_SPECS, BEDROCK_TIER_PROFILES, aiOptionsSchema } from '@/lib/ai/task-specs';
import { tools } from '@/lib/catalog/data';

/** Null when the server would accept the request, otherwise its reason. */
function refusal(request: AiRequest): string | null {
  const result = aiProcessRequestSchema.safeParse(buildAiRequestBody(request));
  return result.success ? null : JSON.stringify(result.error.issues);
}

describe('AI tool forms match the server', () => {
  test('every AI tool in the catalogue has a form and a renderer', () => {
    const aiPages = tools.filter((tool) => tool.id in AI_TASK_SPECS && tool.id in aiToolRenderers).map((tool) => tool.id);
    expect(Object.keys(AI_TOOLS).sort()).toEqual(aiPages.sort());
    expect(Object.keys(aiToolRenderers).sort()).toEqual(aiPages.sort());
  });

  test.each(Object.entries(AI_TOOLS))('%s sends only requests the server accepts', (toolId, config) => {
    const example = { ...initialValues(config), ...config.example };
    expect(findFormProblem(toolId, example)).toBeNull();
    expect(refusal(buildToolRequest(toolId, example))).toBeNull();
    expect(refusal(buildChangeRequest(toolId, example, 'An earlier answer.', config.changes[0]))).toBeNull();

    for (const field of config.fields) {
      const samples =
        field.type === 'select'
          ? field.choices!.map(([value]) => value)
          : field.type === 'checkbox'
            ? ['yes', '']
            : field.option
              ? ['x', 'word '.repeat(field.maxLength! / 5)]
              : [];
      if (field.option) expect(Object.keys(aiOptionsSchema.shape)).toContain(field.option);
      for (const value of samples) {
        expect(refusal(buildToolRequest(toolId, { ...example, [field.id]: value })), `${field.id} = ${value}`).toBeNull();
      }
    }
  });

  test.each(Object.entries(AI_TOOLS))('%s tells the truth about limits and credits', (toolId, config) => {
    const spec = AI_TASK_SPECS[toolId];
    expect(config.maxChars).toBe(spec.maxInputChars);
    expect(config.credits).toBe(BEDROCK_TIER_PROFILES[spec.tier].creditCost);
  });

  test('the longest text a form allows still fits after asking for a change', () => {
    const values = { ...initialValues(AI_TOOLS['ai-text-summarizer']), text: 'word '.repeat(3199) };
    expect(findFormProblem('ai-text-summarizer', values)).toBeNull();
    expect(refusal(buildChangeRequest('ai-text-summarizer', values, 'long '.repeat(4000), 'Make it shorter'))).toBeNull();
  });

  test('unused options are never sent', () => {
    const request = buildToolRequest('excel-formula-generator', { ...initialValues(AI_TOOLS['excel-formula-generator']), task: 'Sum column A' });
    expect(request).toEqual({ tool: 'excel-formula-generator', prompt: 'Sum column A', options: { excelApp: 'Excel', excelVersion: '365' } });
  });

  test('missing and overlong text is caught before sending', () => {
    const values = initialValues(AI_TOOLS['ai-email-writer']);
    expect(findFormProblem('ai-email-writer', values)?.fieldId).toBe('details');
    expect(findFormProblem('ai-email-writer', { ...values, details: 'word '.repeat(3000) })?.message).toContain('10,000');
  });
});

describe('AI answers', () => {
  test('captions become readable speech', () => {
    const vtt = 'WEBVTT\n\n1\n00:00:01.000 --> 00:00:04.000\n<v Priya>Ship it on Friday.</v>\n\n2\n00:00:05.000 --> 00:00:06.000\nArjun: Agreed.';
    expect(cleanTranscript(vtt)).toBe('Priya: Ship it on Friday.\nArjun: Agreed.');
    expect(cleanTranscript('2026\nPlain notes')).toBe('2026\nPlain notes');
  });

  test('dangerous code is flagged and safe code is not', () => {
    expect(findDanger('sql-query-generator', '```sql\nDELETE FROM users;\n```')).toMatch(/every row/);
    expect(findDanger('sql-query-generator', 'UPDATE users SET a = 1; SELECT 1 WHERE 1 = 1')).toMatch(/every row/);
    expect(findDanger('sql-query-generator', 'DROP TABLE users')).toMatch(/deletes a whole table/);
    expect(findDanger('sql-query-generator', 'DELETE FROM users WHERE id = 3')).toBeNull();
    expect(findDanger('bash-command-generator', 'sudo rm -rf /var/log')).toMatch(/deletes/);
    expect(findDanger('bash-command-generator', 'find . -name "*.log" -delete')).toMatch(/deletes/);
    expect(findDanger('bash-command-generator', 'ls -la')).toBeNull();
  });

  test('emails are copied without Markdown marks', () => {
    expect(plainText('**Subject:** Quote\n\n---\n\n## Details\n* 500 bags\n- __Pune__')).toBe('Subject: Quote\n\nDetails\n- 500 bags\n- Pune');
  });

  test('code, commit commands and meta descriptions are read correctly', () => {
    expect(firstCodeBlock('Here:\n```sql\nSELECT 1;\n```\nDone')).toBe('SELECT 1;');
    expect(gitCommitCommand("fix: don't crash\n\n- one\n- two")).toBe("git commit -m 'fix: don'\\''t crash' -m '- one\n- two'");
    expect(readMetaDescriptions('1. **"First one"**\n2) Second\n3. (148) "Third!" 🔋\nnot an option')).toEqual(['First one', 'Second', 'Third!']);
  });
});
