import { describe, it, expect } from 'vitest';
import { extractJsonFromAiResponse } from './json-extractor';

describe('extractJsonFromAiResponse', () => {
  it('parses raw valid JSON strings', () => {
    const input = '{"width": 300, "height": 400, "format": "jpg"}';
    const result = extractJsonFromAiResponse(input);
    expect(result).toEqual({ width: 300, height: 400, format: 'jpg' });
  });

  it('parses JSON wrapped in markdown code blocks with conversational intro ("Here is a...")', () => {
    const input = `Here is the requested specification:
\`\`\`json
{
  "width": 100,
  "height": 120,
  "maxSizeBytes": 51200,
  "outputFormat": "jpg"
}
\`\`\``;
    const result = extractJsonFromAiResponse(input);
    expect(result).toEqual({ width: 100, height: 120, maxSizeBytes: 51200, outputFormat: 'jpg' });
  });

  it('parses JSON with markdown headings ("### SSC 20...")', () => {
    const input = `### SSC 2024 Exam Requirements
Extracting requested details:
{
  "targetWidthPx": 350,
  "targetHeightPx": 450,
  "targetKb": 50,
  "format": "jpg"
}
Hope this helps!`;
    const result = extractJsonFromAiResponse(input);
    expect(result).toEqual({ targetWidthPx: 350, targetHeightPx: 450, targetKb: 50, format: 'jpg' });
  });

  it('handles JSON arrays embedded in text', () => {
    const input = `Below are the matching presets:
[
  {"name": "Passport", "width": 600, "height": 600},
  {"name": "Visa", "width": 400, "height": 500}
]`;
    const result = extractJsonFromAiResponse(input);
    expect(result).toHaveLength(2);
    expect(result[0].name).toBe('Passport');
  });

  it('cleans trailing commas in AI responses', () => {
    const input = `{"width": 200, "height": 200,}`;
    const result = extractJsonFromAiResponse(input);
    expect(result).toEqual({ width: 200, height: 200 });
  });
});
