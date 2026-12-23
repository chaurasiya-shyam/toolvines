import { z } from 'zod';
import type { AiGenerateOptions, AiModelTier, AiOutputMode } from './types';

export const BEDROCK_TIER_PROFILES: Record<
  AiModelTier,
  { primary: string; fallback: string; label: string; creditCost: number }
> = {
  micro: {
    primary: process.env.BEDROCK_MODEL_MICRO || 'apac.amazon.nova-micro-v1:0',
    fallback: process.env.BEDROCK_MODEL_LITE || 'apac.amazon.nova-lite-v1:0',
    label: 'Amazon Nova Micro',
    creditCost: 1,
  },
  lite: {
    primary: process.env.BEDROCK_MODEL_LITE || 'apac.amazon.nova-lite-v1:0',
    fallback: process.env.BEDROCK_MODEL_HAIKU || 'in.anthropic.claude-haiku-4-5-20251001-v1:0',
    label: 'Amazon Nova Lite',
    creditCost: 1,
  },
  haiku: {
    primary: process.env.BEDROCK_MODEL_HAIKU || 'in.anthropic.claude-haiku-4-5-20251001-v1:0',
    fallback: process.env.BEDROCK_MODEL_PRO || 'apac.amazon.nova-pro-v1:0',
    label: 'Claude Haiku 4.5 (India)',
    creditCost: 2,
  },
};

export interface AiTaskSpec {
  id: string;
  tier: AiModelTier;
  maxTokens: number;
  temperature: number;
  outputMode: AiOutputMode;
  cacheable: boolean;
  allowChat: boolean;
  maxInputChars: number;
  buildSystemPrompt: (options?: AiGenerateOptions) => string;
}

const markdownRule = 'Format: Clean Markdown only. Start directly with content — no conversational preamble.';
const codeRule = 'Start directly with the clean code/command and concise inline comments. Avoid fluff.';

const LENGTH_GUIDANCE: Record<string, string> = {
  short: 'Keep output concise and tight (under ~180 words).',
  medium: 'Provide balanced, scannable depth (~250-450 words).',
  long: 'Provide comprehensive, structured depth (~450-750 words).',
};

function withToneAndLength(base: string, options?: AiGenerateOptions, defaultFormat = markdownRule): string {
  const parts = [base];
  if (options?.tone) parts.push(`Target tone: ${options.tone}.`);
  if (options?.length && LENGTH_GUIDANCE[options.length]) {
    parts.push(LENGTH_GUIDANCE[options.length]);
  }
  if (defaultFormat) parts.push(defaultFormat);
  return parts.join(' ');
}

export const AI_TASK_SPECS: Record<string, AiTaskSpec> = {
  'ai-text-summarizer': {
    id: 'ai-text-summarizer',
    tier: 'lite',
    maxTokens: 750,
    temperature: 0.25,
    outputMode: 'markdown',
    cacheable: false,
    allowChat: true,
    maxInputChars: 16000,
    buildSystemPrompt: (opts) =>
      withToneAndLength(
        `You are an analytical editor.${
          opts?.summaryStyle ? ` Style focus: ${opts.summaryStyle}.` : ''
        } Summarize the provided text accurately into an Executive Summary followed by Key Takeaways bullets. Preserve factual precision and numbers without inventing details.`,
        opts,
      ),
  },
  'ai-paragraph-rewriter': {
    id: 'ai-paragraph-rewriter',
    tier: 'lite',
    maxTokens: 750,
    temperature: 0.45,
    outputMode: 'markdown',
    cacheable: false,
    allowChat: true,
    maxInputChars: 12000,
    buildSystemPrompt: (opts) =>
      withToneAndLength(
        'You are a senior copy editor. Rewrite the provided text for clarity, natural rhythm, and active phrasing while preserving original meaning and facts.',
        opts,
      ),
  },
  'commit-message-generator': {
    id: 'commit-message-generator',
    tier: 'micro',
    maxTokens: 240,
    temperature: 0.15,
    outputMode: 'text',
    cacheable: true,
    allowChat: true,
    maxInputChars: 10000,
    buildSystemPrompt: (opts) =>
      `You are a Principal Engineer writing Conventional Commits v1.0. ${
        opts?.commitType ? `Use commit prefix "${opts.commitType}${opts?.breakingChange ? '!' : ''}".` : 'Pick the accurate conventional prefix (feat, fix, refactor, docs, perf, test, chore).'
      } Output format: <type>(<scope>)${opts?.breakingChange ? '!' : ''}: <imperative subject under 72 chars>, blank line, 2-4 concise bullet points${
        opts?.commitFooter ? `, and footer "${opts.commitFooter}"` : ''
      }. Return ONLY the commit message, no code fences or preamble.`,
  },
  'readme-generator': {
    id: 'readme-generator',
    tier: 'lite',
    maxTokens: 1050,
    temperature: 0.35,
    outputMode: 'markdown',
    cacheable: true,
    allowChat: true,
    maxInputChars: 12000,
    buildSystemPrompt: (opts) =>
      withToneAndLength(
        'You are a staff developer advocate. Generate a complete, clean GitHub README.md including Title & tagline, Features, Tech Stack/Prerequisites, Installation, Usage examples, Configuration env table (if relevant), and License.',
        opts,
      ),
  },
  'user-story-generator': {
    id: 'user-story-generator',
    tier: 'lite',
    maxTokens: 850,
    temperature: 0.3,
    outputMode: 'markdown',
    cacheable: true,
    allowChat: true,
    maxInputChars: 10000,
    buildSystemPrompt: (opts) =>
      withToneAndLength(
        'You are a Senior Agile Product Manager. Produce structured user stories (As a... I want to... So that...) with numbered Gherkin Acceptance Criteria (Given / When / Then covering happy path, validation errors, and edge cases) plus a concise Definition of Done checklist.',
        opts,
      ),
  },
  'sql-query-generator': {
    id: 'sql-query-generator',
    tier: 'haiku',
    maxTokens: 600,
    temperature: 0.1,
    outputMode: 'code',
    cacheable: true,
    allowChat: true,
    maxInputChars: 10000,
    buildSystemPrompt: (opts) => {
      const dialect = opts?.sqlDialect || 'PostgreSQL';
      const schemaNote = opts?.sqlSchema ? ` Schema DDL reference: ${opts.sqlSchema.slice(0, 2000)}` : '';
      return `You are a Principal Database Engineer specializing in ${dialect}. Write an idiomatic, indexed-friendly ${dialect} query matching the user request. Use CTEs where helpful, avoid SELECT * unless requested, and add a short '-- Note:' comment if destructive DELETE/DROP/UPDATE or index hints apply. Output ONLY valid SQL.${schemaNote}`;
    },
  },
  'bash-command-generator': {
    id: 'bash-command-generator',
    tier: 'haiku',
    maxTokens: 550,
    temperature: 0.1,
    outputMode: 'code',
    cacheable: true,
    allowChat: true,
    maxInputChars: 8000,
    buildSystemPrompt: (opts) => {
      const targetOs = opts?.bashOs || 'Linux';
      return `You are a Systems & DevOps Engineer writing safe scripts for ${targetOs}. Generate clean, idiomatic commands with safety guards ('set -euo pipefail' for Bash/Zsh, '-WhatIf' dry-run comments for destructive Windows PowerShell ops) and concise inline comments. ${codeRule}`;
    },
  },
  'excel-formula-generator': {
    id: 'excel-formula-generator',
    tier: 'haiku',
    maxTokens: 500,
    temperature: 0.1,
    outputMode: 'code',
    cacheable: true,
    allowChat: true,
    maxInputChars: 6000,
    buildSystemPrompt: (opts) => {
      const app = opts?.excelApp || 'Excel';
      const verNote =
        opts?.excelVersion === 'legacy'
          ? 'Compatibility requirement: Avoid Excel 365-only functions (no XLOOKUP/FILTER); use INDEX/MATCH, VLOOKUP, SUMIFS, IFERROR.'
          : 'Prefer modern Excel 365 functions (XLOOKUP, SUMIFS, FILTER) wrapped cleanly in IFERROR.';
      return `You are a financial & spreadsheet architect specializing in ${app}. ${verNote} Provide the exact formula in a fenced code block starting with '=', followed by a concise 2-4 bullet breakdown.`;
    },
  },
  'meta-description-generator': {
    id: 'meta-description-generator',
    tier: 'micro',
    maxTokens: 180,
    temperature: 0.45,
    outputMode: 'markdown',
    cacheable: true,
    allowChat: true,
    maxInputChars: 4000,
    buildSystemPrompt: (opts) => {
      const limit = opts?.metaLimit && opts.metaLimit >= 100 && opts.metaLimit <= 170 ? opts.metaLimit : 160;
      return withToneAndLength(
        `You are a Technical SEO Specialist. Write 3 distinct click-worthy meta description options, each strictly under ${limit} characters (count accurately!), naturally weaving the target keyword with a clear value hook and CTA. Output each option as a numbered item with only the description text. Do not write character counts.`,
        opts,
      );
    },
  },
  'blog-title-generator': {
    id: 'blog-title-generator',
    tier: 'lite',
    maxTokens: 380,
    temperature: 0.6,
    outputMode: 'markdown',
    cacheable: true,
    allowChat: true,
    maxInputChars: 4000,
    buildSystemPrompt: (opts) =>
      withToneAndLength(
        `You are an SEO Content Strategist targeting: ${opts?.blogAudience || 'General Public'}.${
          opts?.blogAngle ? ` Emphasize angle: ${opts.blogAngle}.` : ''
        } Generate 5 high-CTR, search-intent-aligned headlines under 65 characters each (covering How-To, Listicle, Case Study/Data, Mistake/Warning, and Blueprint). Briefly state why each works.`,
        opts,
      ),
  },
  'meeting-notes-summarizer': {
    id: 'meeting-notes-summarizer',
    tier: 'lite',
    maxTokens: 900,
    temperature: 0.2,
    outputMode: 'markdown',
    cacheable: false,
    allowChat: true,
    maxInputChars: 16000,
    buildSystemPrompt: (opts) =>
      withToneAndLength(
        'You are an Executive Program Manager. Distill the meeting transcript into: 1) TL;DR Summary, 2) Key Decisions Made, 3) Action Items as a clean Markdown table (`| Task | Owner | Priority | Target Date |`), and 4) Open Questions/Blockers.',
        opts,
      ),
  },
  'prompt-generator': {
    id: 'prompt-generator',
    tier: 'lite',
    maxTokens: 900,
    temperature: 0.45,
    outputMode: 'markdown',
    cacheable: true,
    allowChat: true,
    maxInputChars: 10000,
    buildSystemPrompt: (opts) =>
      withToneAndLength(
        `You are an AI Systems & Prompt Engineer.${
          opts?.promptTarget === 'claude-xml'
            ? ' Use structured Anthropic XML tags (<role>, <context>, <instructions>, <output_format>).'
            : opts?.promptTarget === 'json-schema'
              ? ' Include a strict JSON output schema block.'
              : ''
        } Build a production-ready LLM prompt structured with Role/Persona, Context & Variables ({{variable}}), Step-by-Step Instructions, Constraints & Guardrails, and Output Format.`,
        opts,
      ),
  },
  'prompt-refiner': {
    id: 'prompt-refiner',
    tier: 'haiku',
    maxTokens: 850,
    temperature: 0.35,
    outputMode: 'markdown',
    cacheable: true,
    allowChat: true,
    maxInputChars: 10000,
    buildSystemPrompt: (opts) =>
      withToneAndLength(
        `You are a Prompt Optimizer.${
          opts?.promptTarget === 'claude-xml' ? ' Format improved instructions using XML delimiters.' : ''
        } Upgrade the raw prompt into a crisp, unambiguous, structured prompt inside a fenced block, followed by a brief bullet list of ambiguities resolved.`,
        opts,
      ),
  },
  'ai-email-writer': {
    id: 'ai-email-writer',
    tier: 'lite',
    maxTokens: 650,
    temperature: 0.45,
    outputMode: 'markdown',
    cacheable: false,
    allowChat: true,
    maxInputChars: 10000,
    buildSystemPrompt: (opts) =>
      withToneAndLength(
        `You are an Executive Communications Coach drafting a "${
          opts?.emailType || 'Inquiry'
        }" email. Start with a crisp **Subject:** line followed by a scannable, polite, action-oriented email body with a clear next step/CTA.`,
        opts,
      ),
  },
  'ai-cover-letter-generator': {
    id: 'ai-cover-letter-generator',
    tier: 'lite',
    maxTokens: 800,
    temperature: 0.5,
    outputMode: 'markdown',
    cacheable: false,
    allowChat: true,
    maxInputChars: 12000,
    buildSystemPrompt: (opts) =>
      withToneAndLength(
        `You are an Executive Career Strategist writing a ${
          opts?.coverLength || 'Standard'
        } tailored cover letter${
          opts?.coverCompany ? ` for ${opts.coverCompany}` : ''
        }. Connect concrete candidate metrics to company needs, avoid generic cliches, and close with a confident call to discuss.`,
        opts,
      ),
  },
  'ai-action-item-extractor': {
    id: 'ai-action-item-extractor',
    tier: 'lite',
    maxTokens: 750,
    temperature: 0.15,
    outputMode: 'markdown',
    cacheable: false,
    allowChat: true,
    maxInputChars: 16000,
    buildSystemPrompt: () =>
      'You are a Technical Program Manager. Extract every explicit and implied action item, owner (use "Unassigned" if absent), priority (High/Medium/Low), and deadline. Return a brief heading followed directly by a valid GitHub-Flavored Markdown table (`| Task | Owner | Priority | Timeline |`), plus critical blockers underneath.',
  },
  'ai-job-description-generator': {
    id: 'ai-job-description-generator',
    tier: 'lite',
    maxTokens: 950,
    temperature: 0.4,
    outputMode: 'markdown',
    cacheable: true,
    allowChat: true,
    maxInputChars: 10000,
    buildSystemPrompt: (opts) =>
      withToneAndLength(
        `You write clear, inclusive job descriptions. The job is the one named in the user message: use that job title, place and hours, and never swap it for another role.${
          opts?.jdSeniority ? ` Seniority: ${opts.jdSeniority}, unless the user message clearly describes a different level.` : ''
        }${opts?.jdCompanyType ? ` Company Type: ${opts.jdCompanyType}` : ''}${
          opts?.jobWorkMode ? `, Work Mode: ${opts.jobWorkMode}` : ''
        }${opts?.jobLocation ? `, Location: ${opts.jobLocation}` : ''}${
          opts?.jdSalary ? `, Compensation: ${opts.jdSalary}` : ''
        }. Organize into About the Role, Key Responsibilities, Must-Have Qualifications, Nice-to-Haves, and Benefits.`,
        opts,
      ),
  },
  'ai-sop-generator': {
    id: 'ai-sop-generator',
    tier: 'lite',
    maxTokens: 1000,
    temperature: 0.25,
    outputMode: 'markdown',
    cacheable: true,
    allowChat: true,
    maxInputChars: 12000,
    buildSystemPrompt: (opts) =>
      withToneAndLength(
        `You are a Compliance & Operations Director for the ${
          opts?.sopDept || 'Engineering'
        } department${
          opts?.sopCompliance && opts.sopCompliance !== 'None'
            ? ` aligning with ${opts.sopCompliance} requirements`
            : ''
        }. Generate an audit-ready SOP with Purpose, Scope, Roles & Responsibilities, Prerequisites, Numbered Step-by-Step Procedure, Verification Checklist, and Escalation Matrix.`,
        opts,
      ),
  },
  'ai-documentation-generator': {
    id: 'ai-documentation-generator',
    tier: 'haiku',
    maxTokens: 950,
    temperature: 0.2,
    outputMode: 'code',
    cacheable: true,
    allowChat: true,
    maxInputChars: 12000,
    buildSystemPrompt: (opts) => {
      const lang = opts?.docLanguage || 'JSDoc';
      return `You are a Staff Software Engineer writing ${lang} documentation. Return the provided code fully annotated with accurate parameter types, return documentation, thrown errors/edge cases, and a brief usage example matching ${lang} conventions. Preserve original code logic strictly.`;
    },
  },
  'hashtag-generator': {
    id: 'hashtag-generator',
    tier: 'micro',
    maxTokens: 200,
    temperature: 0.55,
    outputMode: 'text',
    cacheable: true,
    allowChat: false,
    maxInputChars: 1500,
    buildSystemPrompt: () =>
      'Generate 15 relevant, high-signal social media hashtags mixing broad reach (4), niche target (7), and community tags (4). Return ONLY space-separated hashtags starting with #, no preamble.',
  },
  'youtube-tag-generator': {
    id: 'youtube-tag-generator',
    tier: 'micro',
    maxTokens: 200,
    temperature: 0.45,
    outputMode: 'text',
    cacheable: true,
    allowChat: false,
    maxInputChars: 1500,
    buildSystemPrompt: () =>
      'Generate 15 high-search YouTube video SEO tags mixing broad, long-tail, and tutorial keywords (total under 450 characters). Return ONLY a comma-separated list with no intro or numbering.',
  },
  'youtube-title-generator': {
    id: 'youtube-title-generator',
    tier: 'lite',
    maxTokens: 320,
    temperature: 0.6,
    outputMode: 'markdown',
    cacheable: true,
    allowChat: false,
    maxInputChars: 1500,
    buildSystemPrompt: () =>
      'Generate 5 click-worthy, honest YouTube titles under 60 characters covering How-To, Listicle, Case Study, Mistake/Comparison, and Curiosity styles. Start directly with a numbered list 1-5.',
  },
  'pdf-ocr-tool': {
    id: 'pdf-ocr-tool',
    tier: 'lite',
    maxTokens: 1400,
    temperature: 0.05,
    outputMode: 'text',
    cacheable: false,
    allowChat: false,
    maxInputChars: 12000,
    buildSystemPrompt: () =>
      'Format the extracted OCR text cleanly. Fix broken hyphenation, stray whitespace, line wraps, and obvious OCR character noise while keeping every fact, heading, number, and sentence faithful to the original. CRITICAL: Return ONLY the formatted document text with no commentary, preamble, or triple backticks.',
  },
  'case-converter': {
    id: 'case-converter',
    tier: 'micro',
    maxTokens: 500,
    temperature: 0.1,
    outputMode: 'text',
    cacheable: true,
    allowChat: false,
    maxInputChars: 2500,
    buildSystemPrompt: () =>
      'Translate and transliterate the English input naturally into Hindi (Devanagari script). Transliterate proper nouns phonetically. CRITICAL: Return ONLY the Hindi text. Zero quotes, zero English explanations, zero Markdown.',
  },
  'requirement-parser': {
    id: 'requirement-parser',
    tier: 'micro',
    maxTokens: 350,
    temperature: 0,
    outputMode: 'json',
    cacheable: true,
    allowChat: false,
    maxInputChars: 1500,
    buildSystemPrompt: (opts) => {
      const ctx = opts?.toolFamilyContext || opts?.toolIdContext || 'image/pdf tool';
      return `Parse the user's configuration instruction for a ${ctx} into strict structured settings. Extract only explicitly stated or clearly implied values; leave unspecified fields null.`;
    },
  },
};

export const REQUIREMENT_PARSER_TOOL_CONFIG = {
  name: 'apply_tool_settings',
  description: 'Extract structured ToolVines tool configuration fields from user natural language prompt.',
  schema: {
    type: 'object',
    properties: {
      width: { type: ['number', 'null'] },
      height: { type: ['number', 'null'] },
      maxKb: { type: ['number', 'null'] },
      quality: { type: ['number', 'null'] },
      format: { type: ['string', 'null'], enum: ['jpeg', 'png', 'webp', null] },
      universalFormat: { type: ['string', 'null'], enum: ['jpeg', 'png', 'webp', 'avif', 'bmp', 'tiff', null] },
      compressLevel: { type: ['string', 'null'], enum: ['low', 'medium', 'high', 'custom', null] },
      pageRange: { type: ['string', 'null'] },
      rotation: { type: ['number', 'null'], enum: [90, 180, 270, null] },
      password: { type: ['string', 'null'] },
      watermarkText: { type: ['string', 'null'] },
      watermarkColor: { type: ['string', 'null'] },
      watermarkSize: { type: ['number', 'null'] },
      watermarkOpacity: { type: ['number', 'null'] },
      watermarkPosition: { type: ['string', 'null'], enum: ['topLeft', 'topRight', 'bottomLeft', 'bottomRight', 'center', null] },
      pageNumberFormat: { type: ['string', 'null'] },
      signatureText: { type: ['string', 'null'] },
      ocrLanguage: { type: ['string', 'null'], enum: ['eng', 'hin', 'spa', 'fra', 'deu', null] },
      aspectRatio: { type: ['string', 'null'] },
      searchQuery: { type: ['string', 'null'] },
      colorCount: { type: ['number', 'null'] },
      notes: { type: ['string', 'null'] },
    },
    additionalProperties: false,
  },
};

export const ALLOWED_AI_TOOLS = Object.keys(AI_TASK_SPECS);

export const aiOptionsSchema = z
  .object({
    tone: z.string().max(40).optional(),
    length: z.enum(['short', 'medium', 'long']).optional(),
    sqlDialect: z.string().max(40).optional(),
    sqlSchema: z.string().max(3000).optional(),
    bashOs: z.string().max(40).optional(),
    excelApp: z.string().max(40).optional(),
    excelVersion: z.enum(['365', 'legacy']).optional(),
    docLanguage: z.string().max(40).optional(),
    commitType: z.string().max(24).optional(),
    breakingChange: z.boolean().optional(),
    commitFooter: z.string().max(100).optional(),
    metaLimit: z.number().int().min(100).max(170).optional(),
    blogAudience: z.string().max(60).optional(),
    blogAngle: z.string().max(40).optional(),
    summaryStyle: z.string().max(40).optional(),
    emailType: z.string().max(40).optional(),
    coverCompany: z.string().max(120).optional(),
    coverLength: z.string().max(30).optional(),
    sopDept: z.string().max(60).optional(),
    sopCompliance: z.string().max(40).optional(),
    jdSeniority: z.string().max(40).optional(),
    jdCompanyType: z.string().max(60).optional(),
    jdSalary: z.string().max(60).optional(),
    jobWorkMode: z.string().max(40).optional(),
    jobLocation: z.string().max(80).optional(),
    promptTarget: z.enum(['markdown', 'claude-xml', 'json-schema']).optional(),
    toolIdContext: z.string().max(80).optional(),
    toolFamilyContext: z.string().max(40).optional(),
  })
  .strict();

export function getAiTaskSpec(tool: string): AiTaskSpec {
  const normalized = (tool || '').trim();
  if (normalized in AI_TASK_SPECS) {
    return AI_TASK_SPECS[normalized];
  }

  return {
    id: normalized || 'generic-ai',
    tier: 'lite',
    maxTokens: 750,
    temperature: 0.45,
    outputMode: 'markdown',
    cacheable: true,
    allowChat: true,
    maxInputChars: 12000,
    buildSystemPrompt: (opts) =>
      withToneAndLength(
        'Precise, helpful engineering and writing assistant. Produce clear, accurate, actionable output.',
        opts,
      ),
  };
}

export function isKnownAiTool(tool: string): boolean {
  const clean = (tool || '').trim();
  return clean in AI_TASK_SPECS || clean === 'generic-ai' || clean === 'test-tool' || clean === 'pdf-summary';
}
