import { describe, test, expect } from 'vitest';
import { generateHeuristicFallback } from './heuristics';

describe('Heuristic Fallback Engine', () => {
  test('generates action items table from text input', () => {
    const input = 'We need to deploy the migration by Friday @alex\nFix the memory leak in worker';
    const output = generateHeuristicFallback('ai-action-item-extractor', input);
    expect(output).toContain('Extracted Action Items');
    expect(output).toContain('alex');
    expect(output).toContain('Fix the memory leak');
  });

  test('generates professional email for ai-email-writer', () => {
    const input = 'Schedule Q3 roadmap sync meeting with engineering team';
    const output = generateHeuristicFallback('ai-email-writer', input);
    expect(output).toContain('Subject:');
    expect(output).toContain('Dear');
    expect(output).toContain('Best regards');
  });

  test('generates structured cover letter for ai-cover-letter-generator', () => {
    const input = 'Applying for Senior Frontend Engineer at TechCorp with 5 years React experience';
    const output = generateHeuristicFallback('ai-cover-letter-generator', input);
    expect(output).toContain('Dear Hiring Manager');
    expect(output).toContain('Sincerely');
  });

  test('generates comprehensive job description for ai-job-description-generator', () => {
    const input = 'Product Designer for B2B SaaS platform';
    const output = generateHeuristicFallback('ai-job-description-generator', input);
    expect(output).toContain('Key Responsibilities');
    expect(output).toContain('Required Qualifications & Skills');
  });

  test('generates clean code documentation for ai-documentation-generator', () => {
    const input = 'function calculateTotal(items, taxRate) { return items.reduce((acc, i) => acc + i.price, 0) * (1 + taxRate); }';
    const output = generateHeuristicFallback('ai-documentation-generator', input);
    expect(output).toContain('/**');
    expect(output).toContain('@param');
    expect(output).toContain('@returns');
  });

  test('generates SQL query for sql-query-generator', () => {
    const input = 'find top 10 users ordered by created_at descending';
    const output = generateHeuristicFallback('sql-query-generator', input);
    expect(output).toContain('SELECT');
    expect(output).toContain('ORDER BY');
    expect(output).toContain('LIMIT');
  });

  test('generates conventional commit message for commit-message-generator', () => {
    const input = 'fix 502 bad gateway error on AI routes';
    const output = generateHeuristicFallback('commit-message-generator', input);
    expect(output).toMatch(/^(fix|feat|chore|refactor)\(.*\):/);
  });
});
