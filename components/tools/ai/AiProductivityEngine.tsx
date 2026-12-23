'use client';

import { useState, useMemo, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';
import { formatAiProviderLabel, streamAi } from '@/lib/ai-service';
import type { ToolRendererProps } from '@/components/tools/registry-types';
import { useAiSettings } from '@/hooks/useAiSettings';
import { useToast } from '@/lib/hooks/useToast';
import { AlertTriangle, Download, FileUp, History, RotateCcw, ShieldAlert, Sparkles, Copy, Terminal } from 'lucide-react';
import AiChatThread from '@/components/tools/ai/AiChatThread';
import AiSettingsPanel from '@/components/tools/ai/AiSettingsPanel';
import { triggerNavigationProgress } from '@/components/navigation-progress';
import { generateHeuristicFallback } from '@/lib/ai/heuristics';
import { triggerDownload } from '@/lib/tool-utils';
import type { AiGenerateOptions } from '@/lib/ai/types';

type AiTab =
  | 'readme-generator' | 'user-story-generator' | 'sql-query-generator'
  | 'bash-command-generator' | 'excel-formula-generator' | 'meta-description-generator' | 'blog-title-generator'
  | 'ai-text-summarizer' | 'ai-paragraph-rewriter' | 'commit-message-generator'
  | 'meeting-notes-summarizer' | 'prompt-generator' | 'prompt-refiner'
  | 'ai-email-writer' | 'ai-cover-letter-generator' | 'ai-action-item-extractor'
  | 'ai-job-description-generator' | 'ai-sop-generator' | 'ai-documentation-generator';

const systemPrompts: Record<AiTab, string> = {
  'readme-generator': 'You are a software documentation assistant. Generate a professional markdown README based on the project title, keywords, and key details provided.',
  'user-story-generator': 'You are an Agile Product Owner. Generate structured agile user stories with Gherkin-style Acceptance Criteria (Given/When/Then) based on the feature description.',
  'sql-query-generator': 'You are an expert database administrator. Translate the user\'s natural language request into a clean SQL query (using MySQL/PostgreSQL best practices).',
  'bash-command-generator': 'You are a Linux shell expert. Translate the user\'s request into a clean bash command or script with brief inline explanations.',
  'excel-formula-generator': 'You are a spreadsheet expert. Generate clean Excel / Google Sheets formulas for the user\'s request.',
  'meta-description-generator': 'You are an SEO expert. Write an optimized SEO meta description (keep it under 160 characters) based on the user\'s topic and keywords.',
  'blog-title-generator': 'You are a content marketer. Generate 5 catchy, click-worthy, SEO-optimized blog titles based on the user\'s topic and keywords.',
  'ai-text-summarizer': 'You are a professional summarizer. Condense the provided text into a clear, concise summary highlighting only the most important points and key takeaways.',
  'ai-paragraph-rewriter': 'You are a professional editor. Rewrite the provided paragraph for improved clarity, flow, and readability. Maintain the original meaning while improving structure and tone.',
  'commit-message-generator': 'You are a professional conventional git commit message generator. Generate a clean, conventional commit message based on the user\'s input code changes or diff details. Format it with a type(scope): description headline followed by bullet points if necessary.',
  'meeting-notes-summarizer': 'You are an administrative assistant. Summarize meeting transcripts into clean bulleted notes, highlighting key decisions, objectives, and Action Items.',
  'prompt-generator': 'You are a prompt engineering expert. Generate a highly structured, effective prompt (including roles, instructions, and output format) based on the user\'s requirements.',
  'prompt-refiner': 'You are a prompt optimizer. Refine the user\'s raw prompt into a structured, highly clear, and optimized version.',
  'ai-email-writer': 'You are a professional business writer. Draft a polished, structured email based on the user\'s topic and details.',
  'ai-cover-letter-generator': 'You are a career consultant. Write a professional, personalized cover letter based on the candidate\'s achievements, job title, and details.',
  'ai-action-item-extractor': 'You are a project manager. Extract all action items, owners, and due dates from the text. Format them as a clean Markdown table with columns: Task, Owner, Priority, Timeline.',
  'ai-job-description-generator': 'You are a recruiting specialist. Write a comprehensive job description (including roles, responsibilities, and requirements) based on the title and skills.',
  'ai-sop-generator': 'You are a operations manager. Write a detailed Standard Operating Procedure (SOP) with objectives and numbered step-by-step procedures.',
  'ai-documentation-generator': 'You are a senior engineer. Generate professional inline code documentation/docstrings (e.g. JSDoc/Docstring format) for the provided code snippet.',
};

const PROMPT_TEMPLATES = [
  {
    category: 'Writing & Editorial',
    title: 'SEO Blog Outline',
    desc: 'Create search outlines with target questions.',
    prompt: 'Draft a comprehensive SEO outline for an article titled "10 Next.js Performance Hacks". Include target keywords (lighthouse, SSR, image optimization), structure with clear H2/H3 tags, and outline brief paragraph goals.',
  },
  {
    category: 'Software Engineering',
    title: 'Unit Test Suite',
    desc: 'Write vitest test suites with mocks.',
    prompt: 'Write clean React component unit tests using vitest and testing-library. Test a custom theme switch toggle. Cover rendering, click events, localStorage syncing, and state changes.',
  },
  {
    category: 'Product Marketing',
    title: 'LinkedIn Launch Hook',
    desc: 'Engaging, metric-driven product release hooks.',
    prompt: 'Write 3 variation hooks for a social media launch post about our new developer toolbox toolvines.com. Highlight that it runs 100% in-browser, is zero-install, and saves developers 4 hours/week.',
  },
];

interface TabMetadata {
  titleLabel: string;
  titlePlaceholder: string;
  detailsLabel: string;
  detailsPlaceholder: string;
}

const tabMetadata: Record<AiTab, TabMetadata> = {
  'readme-generator': {
    titleLabel: 'Project Title',
    titlePlaceholder: 'e.g. ToolVines Toolbox',
    detailsLabel: 'Project Description & Features',
    detailsPlaceholder: 'e.g. A fast developer utility toolbox featuring SEO audits, unit testing bridges, and image compression tools.',
  },
  'user-story-generator': {
    titleLabel: 'Feature Title',
    titlePlaceholder: 'e.g. User Profile Edit Page',
    detailsLabel: 'Feature Description & Goal',
    detailsPlaceholder: 'e.g. Users should be able to update their profile picture, display name, and bio. Changes must save immediately.',
  },
  'sql-query-generator': {
    titleLabel: 'Database Topic',
    titlePlaceholder: 'e.g. Active Users Retrieval',
    detailsLabel: 'Query Description',
    detailsPlaceholder: 'e.g. Find all users who registered in the last 30 days and have made at least 3 successful payments, ordered by spending.',
  },
  'bash-command-generator': {
    titleLabel: 'Script Topic',
    titlePlaceholder: 'e.g. Log Cleanup Automation',
    detailsLabel: 'Shell Task Description',
    detailsPlaceholder: 'e.g. Find and delete all log files older than 7 days in the logs directory recursively, then restart the pm2 process.',
  },
  'excel-formula-generator': {
    titleLabel: 'Spreadsheet Task',
    titlePlaceholder: 'e.g. Overdue Invoices Check',
    detailsLabel: 'Formula Objective Description',
    detailsPlaceholder: 'e.g. If column A status is "Pending" and column B due date is in the past, return "Overdue", else return "Pending Review".',
  },
  'meta-description-generator': {
    titleLabel: 'Page Subject',
    titlePlaceholder: 'e.g. Ev Charging Cost Calculator Page',
    detailsLabel: 'Target Content & Focus Keywords',
    detailsPlaceholder: 'e.g. Learn how to calculate electric vehicle charging costs online. Keywords: EV charging, fuel costs, electricity bill.',
  },
  'blog-title-generator': {
    titleLabel: 'Blog Niche',
    titlePlaceholder: 'e.g. Next.js performance tips',
    detailsLabel: 'Article Concept & Core Keywords',
    detailsPlaceholder: 'e.g. 10 tips to optimize Next.js rendering speed, SSR caching, and image resizing. Keywords: speed, lighthouse, web-vitals.',
  },
  'ai-text-summarizer': {
    titleLabel: 'Content Title / Topic',
    titlePlaceholder: 'e.g. Q3 Financial Report Summary',
    detailsLabel: 'Text to Summarize',
    detailsPlaceholder: 'e.g. Paste the long-form article, report, or notes you want condensed into key points...',
  },
  'ai-paragraph-rewriter': {
    titleLabel: 'Paragraph Context / Goal',
    titlePlaceholder: 'e.g. Product description rewrite for clarity',
    detailsLabel: 'Paragraph to Rewrite',
    detailsPlaceholder: 'e.g. Paste the paragraph you want improved. The AI will rewrite it with better clarity and flow.',
  },
  'ai-email-writer': {
    titleLabel: 'Email Topic',
    titlePlaceholder: 'e.g. Follow-up after interview',
    detailsLabel: 'Key Details & Tone Notes',
    detailsPlaceholder: 'e.g. Thank the hiring manager for their time. Reiterate interest in the senior frontend engineer position.',
  },
  'meeting-notes-summarizer': {
    titleLabel: 'Meeting Topic',
    titlePlaceholder: 'e.g. Q3 Roadmap Review',
    detailsLabel: 'Raw Meeting Transcript',
    detailsPlaceholder: 'e.g. Speaker 1: We need to ship the SEO crawler by next Friday. Speaker 2: I will finish the metadata schemas by Wednesday...',
  },
  'prompt-generator': {
    titleLabel: 'Prompt Goal',
    titlePlaceholder: 'e.g. Code Review Assistant',
    detailsLabel: 'Requirements & Expected Behavior',
    detailsPlaceholder: 'e.g. Create a prompt for an AI to act as a senior code reviewer. It should focus on performance, memory leaks, and readability.',
  },
  'prompt-refiner': {
    titleLabel: 'Original Prompt',
    titlePlaceholder: 'e.g. write a nodejs server',
    detailsLabel: 'Raw Prompt to Optimize',
    detailsPlaceholder: 'e.g. Write a nodejs server that reads a file and serves it on port 3000. Make it fast and handle errors.',
  },
  'ai-cover-letter-generator': {
    titleLabel: 'Target Job Title',
    titlePlaceholder: 'e.g. Lead Software Engineer',
    detailsLabel: 'Candidate Experience & Skills Highlights',
    detailsPlaceholder: 'e.g. 8 years experience in React/Node. Designed architecture for high-traffic SaaS systems.',
  },
  'ai-action-item-extractor': {
    titleLabel: 'Meeting/Conversation Title',
    titlePlaceholder: 'e.g. Sync Call June 21',
    detailsLabel: 'Transcript or Notes Text',
    detailsPlaceholder: 'e.g. Dev agreed to fix the signup bug by Monday. QA lead will write regression tests. PM will update board EOD.',
  },
  'ai-job-description-generator': {
    titleLabel: 'Job Role / Title',
    titlePlaceholder: 'e.g. Senior UX/UI Designer',
    detailsLabel: 'Key Responsibilities & Skills',
    detailsPlaceholder: 'e.g. 5+ years experience, Figma proficiency, component library design, collaboration with frontend teams.',
  },
  'ai-sop-generator': {
    titleLabel: 'Procedure Goal',
    titlePlaceholder: 'e.g. Evaporative cooling checklist',
    detailsLabel: 'Process Steps & Rules',
    detailsPlaceholder: 'e.g. Inspect filters for dust, clean the reservoir tank, verify water pump voltage, test fan speed settings.',
  },
  'ai-documentation-generator': {
    titleLabel: 'Function/Module Name',
    titlePlaceholder: 'e.g. calculateInterestRates',
    detailsLabel: 'Source Code Snippet',
    detailsPlaceholder: 'e.g. function calc(p, r, t) { return p * Math.pow(1 + r, t); }',
  },
  'commit-message-generator': {
    titleLabel: 'Scope / Affected Module',
    titlePlaceholder: 'e.g. auth, api, ui',
    detailsLabel: 'Git Diff / Code Changes',
    detailsPlaceholder: 'e.g. Refactor inputs verification logic, clean up error boundaries inside auth callbacks.',
  },
};

const TAB_CATEGORIES: Record<AiTab, 'dev' | 'writing' | 'business'> = {
  'readme-generator': 'dev',
  'sql-query-generator': 'dev',
  'bash-command-generator': 'dev',
  'excel-formula-generator': 'dev',
  'ai-documentation-generator': 'dev',
  'commit-message-generator': 'dev',
  'meta-description-generator': 'writing',
  'blog-title-generator': 'writing',
  'ai-text-summarizer': 'writing',
  'ai-paragraph-rewriter': 'writing',
  'ai-email-writer': 'writing',
  'prompt-generator': 'writing',
  'prompt-refiner': 'writing',
  'user-story-generator': 'business',
  'meeting-notes-summarizer': 'business',
  'ai-cover-letter-generator': 'business',
  'ai-action-item-extractor': 'business',
  'ai-job-description-generator': 'business',
  'ai-sop-generator': 'business',
};

const CATEGORIES = [
  { id: 'all', label: 'All AI Tools' },
  { id: 'dev', label: '💻 Developer' },
  { id: 'writing', label: '✍️ Writing & SEO' },
  { id: 'business', label: '💼 Business & PM' },
];

const OPTIONAL_TITLE_TABS = new Set<AiTab>([
  'ai-text-summarizer',
  'ai-paragraph-rewriter',
  'ai-action-item-extractor',
  'meeting-notes-summarizer',
  'sql-query-generator',
  'bash-command-generator',
  'excel-formula-generator',
  'commit-message-generator',
  'ai-documentation-generator',
  'prompt-refiner',
]);

const CODE_ONLY_TABS = new Set<AiTab>([
  'sql-query-generator',
  'bash-command-generator',
  'excel-formula-generator',
  'commit-message-generator',
  'ai-documentation-generator',
]);

function stripTranscriptTimestamps(raw: string): string {
  const lines = raw.split(/\r?\n/);
  const cleaned: string[] = [];
  for (const line of lines) {
    const t = line.trim();
    if (!t || /^WEBVTT\b/i.test(t) || /^\d+$/.test(t) || /-->/.test(t)) continue;
    const voiceFormatted = t.replace(/<v\s+([^>]+)>(.*?)(<\/v>)?/gi, '$1: $2').replace(/<[^>]+>/g, '');
    cleaned.push(voiceFormatted.trim());
  }
  return cleaned.join('\n');
}

function detectDestructiveSql(output: string): string | null {
  const trimmed = output.trim();
  if (/\b(DROP\s+(?:TABLE|DATABASE|SCHEMA)|TRUNCATE\s+TABLE)\b/i.test(trimmed)) {
    return 'Destructive DDL statement detected (DROP / TRUNCATE). Verify target environment and backup before running.';
  }
  if (/\bDELETE\s+FROM\b/i.test(trimmed) && !/\bWHERE\b/i.test(trimmed)) {
    return 'Unfiltered DELETE FROM statement detected without a WHERE clause.';
  }
  if (/\bUPDATE\b[\s\S]+\bSET\b/i.test(trimmed) && !/\bWHERE\b/i.test(trimmed)) {
    return 'Unfiltered UPDATE statement detected without a WHERE clause.';
  }
  return null;
}

function detectUnsafeBash(output: string): string | null {
  if (/\brm\s+-[a-z]*[rf]{2}[a-z]*\s+[/$*~]/i.test(output) || /\b(mkfs|dd\s+if=|chmod\s+-R\s+777)\b/i.test(output)) {
    return 'Potentially destructive shell command detected (rm -rf / mkfs / dd / chmod 777). Review paths carefully before executing.';
  }
  return null;
}

function extractMetaSnippet(output: string): string {
  const firstCandidate = output
    .split(/\r?\n/)
    .map((l) => l.trim())
    .find((l) => l && !l.startsWith('---') && !l.startsWith('*Length:') && !l.startsWith('*('));
  if (!firstCandidate) return '';
  return firstCandidate
    .replace(/^\d+\.\s*(?:\(\d+\s*chars\)\s*)?/i, '')
    .replace(/^["'`]|["'`]$/g, '')
    .trim();
}

const AI_TAB_ITEMS: readonly (readonly [AiTab, string])[] = [
  ['readme-generator', '📖 README Gen'],
  ['user-story-generator', '🙋 User Story'],
  ['sql-query-generator', '📊 SQL Query'],
  ['bash-command-generator', '🐚 Bash Script'],
  ['excel-formula-generator', '📈 Excel Formula'],
  ['commit-message-generator', '💾 Commit Msg'],
  ['ai-documentation-generator', '📄 Code Doc'],
  ['meta-description-generator', '🏷️ Meta Desc'],
  ['blog-title-generator', '📰 Blog Headline'],
  ['ai-email-writer', '✉️ Smart Email'],
  ['ai-text-summarizer', '⚡ Text Summary'],
  ['ai-paragraph-rewriter', '✍️ Rewriter'],
  ['meeting-notes-summarizer', '📝 Notes Summary'],
  ['prompt-generator', '🧠 Prompt Pro'],
  ['prompt-refiner', '🎛️ Refine Prompt'],
  ['ai-cover-letter-generator', '✉️ Cover Letter'],
  ['ai-action-item-extractor', '📋 Action Tasks'],
  ['ai-job-description-generator', '🏢 Job Post'],
  ['ai-sop-generator', '📚 SOP Template'],
];

const HIST_KEY = 'tv_ai_history';

interface HistoryEntry {
  id: string;
  tab: AiTab;
  tabLabel: string;
  title: string;
  inputText?: string;
  inputKeywords?: string;
  output: string;
  providerLabel?: string;
  timestamp: number;
}

export default function AiProductivityEngine({ tool }: ToolRendererProps) {
  const { success } = useToast();
  const router = useRouter();
  
  const [prevToolId, setPrevToolId] = useState(tool?.id);
  const [activeTab, setActiveTab] = useState<AiTab>(() => {
    if (!tool?.id) return 'readme-generator';
    return tool.id as AiTab;
  });

  const [selectedCategory, setSelectedCategory] = useState<'all' | 'dev' | 'writing' | 'business'>('all');
  const [tabPage, setTabPage] = useState(1);

  const filteredTabs = useMemo(() => {
    return AI_TAB_ITEMS.filter(
      ([tab]) => selectedCategory === 'all' || TAB_CATEGORIES[tab] === selectedCategory,
    );
  }, [selectedCategory]);

  const pageSize = 9;

  const [prevActiveTab, setPrevActiveTab] = useState<AiTab>(activeTab);
  const [prevCategory, setPrevCategory] = useState(selectedCategory);

  // Sync category and page automatically when activeTab changes (e.g. direct URL navigation or tool click)
  if (activeTab !== prevActiveTab) {
    const tabCat = TAB_CATEGORIES[activeTab];
    if (tabCat && selectedCategory !== tabCat) {
      setSelectedCategory(tabCat);
    }
  }

  if (activeTab !== prevActiveTab || selectedCategory !== prevCategory) {
    setPrevActiveTab(activeTab);
    setPrevCategory(selectedCategory);
    const idx = filteredTabs.findIndex(([tab]) => tab === activeTab);
    if (idx !== -1) {
      setTabPage(Math.floor(idx / pageSize) + 1);
    } else {
      setTabPage(1);
    }
  }

  const paginatedTabs = useMemo(() => {
    // If a specific category filter is active (e.g. 'writing', 'dev', 'business'), show all tools in that category without hiding them across pages
    if (selectedCategory !== 'all') {
      return filteredTabs;
    }
    const start = (tabPage - 1) * pageSize;
    return filteredTabs.slice(start, start + pageSize);
  }, [filteredTabs, tabPage, selectedCategory]);


  const [inputText, setInputText] = useState<string>('');
  const [inputTitle, setInputTitle] = useState<string>('');
  const [inputKeywords, setInputKeywords] = useState<string>('');
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [isAiOffline, setIsAiOffline] = useState<boolean>(false);
  const [generatedOutput, setGeneratedOutput] = useState<string>('');
  const [streamingDraft, setStreamingDraft] = useState<string>('');
  const [providerLabel, setProviderLabel] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [jdSeniority, setJdSeniority] = useState<string>('');
  const [jdCompanyType, setJdCompanyType] = useState<string>('');

  // Tone & Length states
  const [tone, setTone] = useState<string>('professional');
  const [lengthLimit, setLengthLimit] = useState<string>('medium');

  // Per-tool enhancement states
  const [sqlDialect, setSqlDialect] = useState<string>('PostgreSQL');
  const [sqlSchema, setSqlSchema] = useState<string>('');
  const [bashOs, setBashOs] = useState<string>('Linux');
  const [excelApp, setExcelApp] = useState<string>('Excel');
  const [excelVersion, setExcelVersion] = useState<string>('Microsoft 365 (XLOOKUP)');
  const [docLanguage, setDocLanguage] = useState<string>('JSDoc');
  const [commitType, setCommitType] = useState<string>('feat');
  const [breakingChange, setBreakingChange] = useState<boolean>(false);
  const [commitFooter, setCommitFooter] = useState<string>('');
  const [metaLimit, setMetaLimit] = useState<number>(160);
  const [blogAudience, setBlogAudience] = useState<string>('General Public');
  const [blogAngle, setBlogAngle] = useState<string>('How-To Guide');
  const [summaryStyle, setSummaryStyle] = useState<string>('Executive Bullets');
  const [promptTarget, setPromptTarget] = useState<string>('Claude / Bedrock XML');
  const [emailType, setEmailType] = useState<string>('Inquiry');
  const [coverCompany, setCoverCompany] = useState<string>('');
  const [coverLength, setCoverLength] = useState<string>('Standard');
  const [sopDept, setSopDept] = useState<string>('Engineering');
  const [sopCompliance, setSopCompliance] = useState<string>('None');
  const [jdSalary, setJdSalary] = useState<string>('');
  const [jobWorkMode, setJobWorkMode] = useState<string>('Hybrid');
  const [jobLocation, setJobLocation] = useState<string>('');

  if (tool?.id && tool.id !== prevToolId) {
    setPrevToolId(tool.id);
    setActiveTab(tool.id as AiTab);
    setInputText('');
    setInputTitle('');
    setInputKeywords('');
    setGeneratedOutput('');
    setStreamingDraft('');
    setProviderLabel('');
    setError('');
    setSqlDialect('PostgreSQL');
    setSqlSchema('');
    setBashOs('Linux');
    setExcelApp('Excel');
    setExcelVersion('Microsoft 365 (XLOOKUP)');
    setDocLanguage('JSDoc');
    setCommitType('feat');
    setBreakingChange(false);
    setCommitFooter('');
    setMetaLimit(160);
    setBlogAudience('General Public');
    setBlogAngle('How-To Guide');
    setSummaryStyle('Executive Bullets');
    setPromptTarget('Claude / Bedrock XML');
    setEmailType('Inquiry');
    setCoverCompany('');
    setCoverLength('Standard');
    setSopDept('Engineering');
    setSopCompliance('None');
    setJdSalary('');
    setJobWorkMode('Hybrid');
    setJobLocation('');
  }

  const settings = useAiSettings();

  // Generation history
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [showHistory, setShowHistory] = useState(false);

  // Load history from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(HIST_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setHistory(parsed);
      }
    } catch { /* ignore */ }
  }, []);

  const currentAiOptions = useMemo<AiGenerateOptions>(
    () => ({
      tone,
      length: lengthLimit as 'short' | 'medium' | 'long',
      sqlDialect,
      ...(sqlSchema.trim() ? { sqlSchema: sqlSchema.trim() } : {}),
      bashOs,
      excelApp,
      excelVersion,
      docLanguage,
      commitType,
      breakingChange,
      ...(commitFooter.trim() ? { commitFooter: commitFooter.trim() } : {}),
      metaLimit,
      blogAudience,
      blogAngle,
      summaryStyle,
      promptTarget,
      emailType,
      ...(coverCompany ? { coverCompany } : {}),
      coverLength,
      sopDept,
      sopCompliance,
      jdSeniority,
      jdCompanyType,
      ...(jdSalary ? { jdSalary } : {}),
      jobWorkMode,
      ...(jobLocation.trim() ? { jobLocation: jobLocation.trim() } : {}),
    }),
    [
      tone,
      lengthLimit,
      sqlDialect,
      sqlSchema,
      bashOs,
      excelApp,
      excelVersion,
      docLanguage,
      commitType,
      breakingChange,
      commitFooter,
      metaLimit,
      blogAudience,
      blogAngle,
      summaryStyle,
      promptTarget,
      emailType,
      coverCompany,
      coverLength,
      sopDept,
      sopCompliance,
      jdSeniority,
      jdCompanyType,
      jdSalary,
      jobWorkMode,
      jobLocation,
    ],
  );

  const saveToHistory = useCallback(
    (tab: AiTab, title: string, output: string, label?: string, details?: string, keywords?: string) => {
      const tabInfo = AI_TAB_ITEMS.find(([t]) => t === tab);
      const entry: HistoryEntry = {
        id: Date.now().toString(),
        tab,
        tabLabel: tabInfo?.[1] ?? tab,
        title: title || tab,
        inputText: details,
        inputKeywords: keywords,
        output,
        providerLabel: label,
        timestamp: Date.now(),
      };
      setHistory((prev) => {
        const next = [entry, ...prev].slice(0, 10);
        try {
          localStorage.setItem(HIST_KEY, JSON.stringify(next));
        } catch {
          /* ignore */
        }
        return next;
      });
    },
    [],
  );


  const meta = useMemo(() => {
    return tabMetadata[activeTab] || {
      titleLabel: 'Topic / Title',
      titlePlaceholder: 'e.g. Auth Module Refresh',
      detailsLabel: 'Key Details / Source Code / Objectives',
      detailsPlaceholder: 'e.g. Refactored login module, optimized validation callbacks. Added clean error boundary wrapper.'
    };
  }, [activeTab]);

  const generateOutput = async () => {
    setError('');
    setGeneratedOutput('');
    setStreamingDraft('');
    setProviderLabel('');

    const isTitleOptional = OPTIONAL_TITLE_TABS.has(activeTab);
    if (!isTitleOptional && !inputTitle.trim()) {
      setError(`${meta.titleLabel} required: Please enter a subject or title to guide the AI generation.`);
      return;
    }
    if (!inputText.trim()) {
      setError(`${meta.detailsLabel} required: Please enter details or requirements so the AI has information to draft from.`);
      return;
    }

    setIsGenerating(true);

    const getLocalStaticFallback = () => {
      const compositeInput = [inputTitle.trim(), inputKeywords.trim(), inputText.trim()]
        .filter(Boolean)
        .join('\n');
      let res = generateHeuristicFallback(activeTab, compositeInput);
      if (activeTab === 'sql-query-generator') {
        res = `-- SQL Dialect: ${sqlDialect}\n${res}`;
      } else if (activeTab === 'commit-message-generator') {
        const scope = inputTitle.trim()
          ? `(${inputTitle.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '')})`
          : '(core)';
        const bang = breakingChange ? '!' : '';
        const headline =
          inputText.trim().split('\n')[0]?.slice(0, 64).toLowerCase() || 'update module';
        const footerPart = commitFooter.trim() ? `\n\n${commitFooter.trim()}` : '';
        res = `${commitType}${scope}${bang}: ${headline}\n\n- ${inputText
          .trim()
          .split('\n')
          .slice(0, 3)
          .join('\n- ')}${footerPart}`;
      }
      return res;
    };

    if (settings.hasAiSupport) {
      try {
        let sysPrompt = `${systemPrompts[activeTab]} Tone: ${tone}. Length: ${lengthLimit}.`;
        let usrPrompt = `Title: ${inputTitle}\nKeywords: ${inputKeywords}\nTone: ${tone}\nLength: ${lengthLimit}\nInput:\n${inputText}`;

        if (activeTab === 'sql-query-generator') {
          sysPrompt = `You are an expert database administrator. Translate the user's natural language request into a clean SQL query using the ${sqlDialect} database dialect. Return SQL directly.`;
          usrPrompt = `Request: ${inputText}\n${sqlSchema.trim() ? `Schema / DDL:\n${sqlSchema.trim()}\n` : ''}Context / Keywords: ${inputKeywords}`;
        } else if (activeTab === 'bash-command-generator') {
          sysPrompt = `You are a Linux and terminal shell command expert. Generate clean script commands for the target OS: ${bashOs}.`;
          usrPrompt = `Objective: ${inputText}\nTitle Context: ${inputTitle}`;
        } else if (activeTab === 'excel-formula-generator') {
          sysPrompt = `You are a spreadsheet formula assistant. Generate a clean formula for ${excelApp} (${excelVersion}).`;
          usrPrompt = `Goal: ${inputText}`;
        } else if (activeTab === 'ai-documentation-generator') {
          sysPrompt = `You are a senior engineer. Generate professional inline code documentation in the ${docLanguage} standard format.`;
          usrPrompt = `Module Name: ${inputTitle}\nCode Snippet:\n${inputText}`;
        } else if (activeTab === 'commit-message-generator') {
          sysPrompt = `You are a conventional git commit generator. Draft a clean message using prefix: ${commitType}${breakingChange ? '!' : ''}.`;
          usrPrompt = `Affected Scope: ${inputTitle}\n${commitFooter.trim() ? `Footer: ${commitFooter.trim()}\n` : ''}Keywords: ${inputKeywords}\nDiff Changes:\n${inputText}`;
        } else if (activeTab === 'blog-title-generator') {
          sysPrompt = `You are a content writer. Generate 5 high-CTR ${blogAngle} titles targeting: ${blogAudience}.`;
          usrPrompt = `Niche: ${inputTitle}\nKeywords: ${inputKeywords}\nContext:\n${inputText}`;
        } else if (activeTab === 'ai-text-summarizer') {
          sysPrompt = `You are a professional summarizer. Format output as ${summaryStyle}.`;
          usrPrompt = `Topic: ${inputTitle}\nText:\n${inputText}`;
        } else if (activeTab === 'prompt-generator' || activeTab === 'prompt-refiner') {
          sysPrompt = `You are a prompt architect. Output structured prompt formatted for ${promptTarget}.`;
          usrPrompt = `Goal: ${inputTitle}\nRequirements:\n${inputText}`;
        } else if (activeTab === 'ai-email-writer') {
          sysPrompt = `You are a business communicator. Write a professional email of type: ${emailType}.`;
          usrPrompt = `Subject: ${inputTitle}\nDetails Context:\n${inputText}`;
        } else if (activeTab === 'ai-cover-letter-generator') {
          sysPrompt = `You are a career consultant. Write a professional, personalized cover letter for ${coverCompany || 'the hiring company'} at a ${coverLength} length.`;
          usrPrompt = `Job Title: ${inputTitle}\nCandidate Experience Highlights:\n${inputText}\nKeywords: ${inputKeywords}`;
        } else if (activeTab === 'ai-sop-generator') {
          sysPrompt = `Write a detailed Standard Operating Procedure (SOP) for the ${sopDept} department complying with ${sopCompliance} guidelines.`;
          usrPrompt = `Goal: ${inputTitle}\nSteps: ${inputText}`;
        } else if (activeTab === 'ai-job-description-generator') {
          sysPrompt = `You are an expert recruitment advisor. Generate a structured Job Description in markdown. Seniority: ${jdSeniority || 'match the job title'}, Company Type: ${jdCompanyType || 'not specified'}, Work Mode: ${jobWorkMode}, Location: ${jobLocation || 'Flexible'}, Salary: ${jdSalary || 'Competitive'}. Tone: ${tone}. Length: ${lengthLimit}.`;
          usrPrompt = `Job Title: ${inputTitle}\nSeniority: ${jdSeniority || 'match the job title'}\nCompany Type: ${jdCompanyType || 'not specified'}\nWork Mode: ${jobWorkMode}\nLocation: ${jobLocation || 'Flexible'}\nSalary Range: ${jdSalary || 'Competitive'}\nKey Skills: ${inputKeywords}\nPrimary Role Specifications:\n${inputText}`;
        }

        let liveModelLabel = 'AWS Bedrock';
        const result = await streamAi(
          {
            apiKey: settings.effectiveApiKey || undefined,
            model: settings.model,
            temperature: settings.temperature,
            systemPrompt: sysPrompt,
            userPrompt: usrPrompt,
            options: currentAiOptions,
            mode: 'generate',
            tool: activeTab,
          },
          {
            onMeta: (meta) => {
              liveModelLabel = formatAiProviderLabel(meta);
              setProviderLabel(liveModelLabel);
              settings.updateQuotaRemaining(
                meta.quotaRemaining,
                meta.quotaLimit,
                meta.budgetShieldActive,
              );
            },
            onDelta: (partial) => {
              setStreamingDraft(partial);
            },
          },
        );

        const resolvedLabel = formatAiProviderLabel(result);
        const offline = result.providerType === 'heuristic';
        setStreamingDraft('');
        setGeneratedOutput(result.text);
        setProviderLabel(resolvedLabel);
        setIsAiOffline(offline);
        settings.updateQuotaRemaining(
          result.quotaRemaining,
          result.quotaLimit,
          result.budgetShieldActive,
        );
        saveToHistory(activeTab, inputTitle, result.text, resolvedLabel, inputText, inputKeywords);
      } catch (caughtError: unknown) {
        setStreamingDraft('');
        const fallback = getLocalStaticFallback();
        setIsAiOffline(true);
        setProviderLabel('Offline Deterministic Engine');
        setGeneratedOutput(fallback);
        saveToHistory(
          activeTab,
          inputTitle,
          fallback,
          'Offline Deterministic Engine',
          inputText,
          inputKeywords,
        );
        if (caughtError instanceof Error && /limit|busy|large|quota|429/i.test(caughtError.message)) {
          setError(caughtError.message);
        }
      } finally {
        setIsGenerating(false);
      }
    } else {
      // Intelligent Local Engine Generation
      setTimeout(() => {
        setIsGenerating(false);
        setIsAiOffline(true);
        setProviderLabel('Offline Deterministic Engine');
        const fallback = getLocalStaticFallback();
        setGeneratedOutput(fallback);
        saveToHistory(
          activeTab,
          inputTitle,
          fallback,
          'Offline Deterministic Engine',
          inputText,
          inputKeywords,
        );
      }, 150);
    }
  };

  const handleSelectTemplate = (templateTitle: string, templatePrompt: string) => {
    setInputTitle(templateTitle);
    setInputText(templatePrompt);
  };

  return (
    <div className="space-y-6">
      {/* Category Filter */}
      <div className="flex flex-wrap gap-1.5 p-1 bg-slate-100/80 rounded-xl border border-slate-200/50 self-start no-print">
        {CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => {
              setSelectedCategory(cat.id as any);
              setTabPage(1);
            }}
            className={`py-1 px-3 text-xs font-bold rounded-lg transition-all cursor-pointer ${
              selectedCategory === cat.id
                ? 'bg-white text-indigo-700 shadow-xs'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Selector Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-1.5 p-1.5 bg-slate-100 rounded-2xl no-print">
        {paginatedTabs.map(([tab, label]) => (
          <button
            key={tab}
            onClick={() => {
              triggerNavigationProgress('Opening...');
              router.push(`/tools/${tab}`);
              setGeneratedOutput('');
              setError('');
            }}
            className={`py-2 px-1 text-center text-xs font-bold rounded-xl transition-all ${
              activeTab === tab
                ? 'bg-white text-indigo-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Dynamic Pagination Controls */}
      {filteredTabs.length > pageSize && (
        <div className="flex justify-center items-center gap-3 mt-1 no-print">
          <button
            type="button"
            disabled={tabPage === 1}
            onClick={() => setTabPage(prev => Math.max(1, prev - 1))}
            className={`px-3 py-1.5 text-xs font-bold rounded-xl transition-all ${
              tabPage === 1
                ? 'bg-slate-100 text-slate-400 cursor-not-allowed border border-transparent'
                : 'bg-white text-indigo-750 hover:bg-indigo-50 border border-slate-200 hover:border-indigo-200 shadow-xs'
            }`}
          >
            ← Previous Page
          </button>
          <span className="text-xs text-slate-500 font-mono font-bold bg-slate-100/50 px-2.5 py-1 rounded-lg border border-slate-200/30">
            Page {tabPage} / {Math.ceil(filteredTabs.length / pageSize)}
          </span>
          <button
            type="button"
            disabled={tabPage === Math.ceil(filteredTabs.length / pageSize)}
            onClick={() => setTabPage(prev => Math.min(Math.ceil(filteredTabs.length / pageSize), prev + 1))}
            className={`px-3 py-1.5 text-xs font-bold rounded-xl transition-all ${
              tabPage === Math.ceil(filteredTabs.length / pageSize)
                ? 'bg-slate-100 text-slate-400 cursor-not-allowed border border-transparent'
                : 'bg-white text-indigo-750 hover:bg-indigo-50 border border-slate-200 hover:border-indigo-200 shadow-xs'
            }`}
          >
            Next Page →
          </button>
        </div>
      )}



      <AiSettingsPanel settings={settings} />

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Inputs Panel */}
        <div className="lg:col-span-6 space-y-5 rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
              Generator Variables
            </h3>
          </div>

          <div className="space-y-4">
            {activeTab === 'ai-job-description-generator' ? (
              // Custom Job Description Generator Mode
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="tv-label" htmlFor="jd-title-input">Job Title</label>
                    <input
                      id="jd-title-input"
                      type="text"
                      value={inputTitle}
                      onChange={(e) => setInputTitle(e.target.value)}
                      className="tv-input mt-1"
                      placeholder="e.g. Frontend Engineer"
                      disabled={isGenerating}
                    />
                  </div>
                  <div>
                    <label className="tv-label" htmlFor="jd-skills-input">Required Skills</label>
                    <input
                      id="jd-skills-input"
                      type="text"
                      value={inputKeywords}
                      onChange={(e) => setInputKeywords(e.target.value)}
                      className="tv-input mt-1"
                      placeholder="e.g. React, Next.js, CSS"
                      disabled={isGenerating}
                    />
                  </div>
                </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="tv-label" htmlFor="jd-seniority-select">Seniority Level</label>
                      <select
                        id="jd-seniority-select"
                        value={jdSeniority}
                        onChange={(e) => setJdSeniority(e.target.value)}
                        className="tv-input mt-1"
                        disabled={isGenerating}
                      >
                        <option value="">Match the job title</option>
                        <option value="Junior">Junior (1-2 years exp)</option>
                        <option value="Mid-Level">Mid-Level (3-5 years exp)</option>
                        <option value="Senior">Senior (5-8 years exp)</option>
                        <option value="Lead / Principal">Lead / Principal (8+ years exp)</option>
                        <option value="Manager / Director">Manager / Director</option>
                      </select>
                    </div>
                    <div>
                      <label className="tv-label" htmlFor="jd-company-select">Company Type</label>
                      <select
                        id="jd-company-select"
                        value={jdCompanyType}
                        onChange={(e) => setJdCompanyType(e.target.value)}
                        className="tv-input mt-1"
                        disabled={isGenerating}
                      >
                        <option value="">Not specified</option>
                        <option value="Fast-growing Startup">Fast-growing Startup</option>
                        <option value="Venture-Backed Business">Venture-Backed Business</option>
                        <option value="Mid-Sized Enterprise">Mid-Sized Enterprise</option>
                        <option value="Fortune 500 Corporation">Fortune 500 Corporation</option>
                        <option value="Creative / Tech Agency">Creative / Tech Agency</option>
                        <option value="Non-Profit Organization">Non-Profit Organization</option>
                      </select>
                    </div>
                    <div>
                      <label className="tv-label" htmlFor="jd-work-mode-select">Work Mode</label>
                      <select
                        id="jd-work-mode-select"
                        value={jobWorkMode}
                        onChange={(e) => setJobWorkMode(e.target.value)}
                        className="tv-input mt-1"
                        disabled={isGenerating}
                      >
                        <option value="Hybrid">Hybrid</option>
                        <option value="Remote">Remote</option>
                        <option value="On-site">On-site</option>
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="tv-label" htmlFor="jd-location-input">Location (optional)</label>
                      <input
                        id="jd-location-input"
                        type="text"
                        value={jobLocation}
                        onChange={(e) => setJobLocation(e.target.value)}
                        className="tv-input mt-1"
                        placeholder="e.g. Bengaluru / US Remote"
                        disabled={isGenerating}
                      />
                    </div>
                    <div>
                      <label className="tv-label" htmlFor="jd-salary-input">Salary Range (optional)</label>
                      <input
                        id="jd-salary-input"
                        type="text"
                        value={jdSalary}
                        onChange={(e) => setJdSalary(e.target.value)}
                        className="tv-input mt-1"
                        placeholder="e.g. $100k - $120k"
                        disabled={isGenerating}
                      />
                    </div>
                  </div>

                <div>
                  <label className="tv-label" htmlFor="jd-details-input">Key Responsibilities / Role Context</label>
                  <textarea
                    id="jd-details-input"
                    rows={6}
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    className="tv-textarea mt-1 font-sans text-xs"
                    placeholder="e.g. Design responsive UI layouts, coordinate with backend APIs, optimize Web Vitals..."
                    disabled={isGenerating}
                  />
                  <div className="mt-1 flex items-center justify-between">
                    <span className="text-[11px] text-slate-400">
                      {inputText.length.toLocaleString('en-US')} chars
                    </span>
                    {(inputTitle.length > 0 || inputText.length > 0 || inputKeywords.length > 0) && (
                      <button
                        type="button"
                        disabled={isGenerating}
                        onClick={() => {
                          setInputTitle('');
                          setInputText('');
                          setInputKeywords('');
                          setGeneratedOutput('');
                          setError('');
                        }}
                        className="rounded-lg px-2 py-0.5 text-[11px] font-semibold text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 disabled:opacity-50"
                      >
                        Clear all
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              // Default Variables Mode
              <>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="tv-label" htmlFor="project-title-input">
                      {meta.titleLabel}{' '}
                      {OPTIONAL_TITLE_TABS.has(activeTab) && (
                        <span className="font-normal text-slate-400">(optional)</span>
                      )}
                    </label>
                    <input
                      id="project-title-input"
                      type="text"
                      value={inputTitle}
                      onChange={(e) => setInputTitle(e.target.value)}
                      className="tv-input mt-1"
                      placeholder={meta.titlePlaceholder}
                      disabled={isGenerating}
                    />
                  </div>
                  <div>
                    <label className="tv-label" htmlFor="project-keywords-input">Keywords (comma list)</label>
                    <input
                      id="project-keywords-input"
                      type="text"
                      value={inputKeywords}
                      onChange={(e) => setInputKeywords(e.target.value)}
                      className="tv-input mt-1"
                      placeholder="e.g. login, validation, auth"
                      disabled={isGenerating}
                    />
                  </div>
                </div>

                {/* Custom Options Grid based on activeTab */}
                {(activeTab === 'sql-query-generator' ||
                  activeTab === 'bash-command-generator' ||
                  activeTab === 'excel-formula-generator' ||
                  activeTab === 'ai-documentation-generator' ||
                  activeTab === 'commit-message-generator' ||
                  activeTab === 'blog-title-generator' ||
                  activeTab === 'ai-text-summarizer' ||
                  activeTab === 'prompt-generator' ||
                  activeTab === 'prompt-refiner' ||
                  activeTab === 'ai-email-writer' ||
                  activeTab === 'ai-cover-letter-generator' ||
                  activeTab === 'meta-description-generator' ||
                  activeTab === 'ai-sop-generator') && (
                  <div className="grid grid-cols-2 gap-4 border-t border-slate-100 pt-3">
                    {activeTab === 'sql-query-generator' && (
                      <>
                        <div className="col-span-2 sm:col-span-1">
                          <label className="tv-label" htmlFor="sql-dialect-select">SQL Dialect</label>
                          <select
                            id="sql-dialect-select"
                            value={sqlDialect}
                            onChange={(e) => setSqlDialect(e.target.value)}
                            className="tv-input mt-1"
                            disabled={isGenerating}
                          >
                            <option value="PostgreSQL">PostgreSQL</option>
                            <option value="MySQL">MySQL</option>
                            <option value="SQLite">SQLite</option>
                            <option value="Microsoft SQL Server">Microsoft SQL Server</option>
                            <option value="Oracle">Oracle</option>
                            <option value="BigQuery">BigQuery</option>
                          </select>
                        </div>
                        <div className="col-span-2">
                          <label className="tv-label" htmlFor="sql-schema-input">
                            Table Schema / DDL <span className="font-normal text-slate-400">(optional)</span>
                          </label>
                          <textarea
                            id="sql-schema-input"
                            rows={2}
                            value={sqlSchema}
                            onChange={(e) => setSqlSchema(e.target.value)}
                            className="tv-textarea mt-1 font-mono text-[11px]"
                            placeholder="e.g. users(id, email, created_at), orders(id, user_id, total_cents, status)"
                            disabled={isGenerating}
                          />
                        </div>
                      </>
                    )}

                    {activeTab === 'bash-command-generator' && (
                      <div className="col-span-2 sm:col-span-1">
                        <label className="tv-label" htmlFor="bash-os-select">Target Operating System</label>
                        <select
                          id="bash-os-select"
                          value={bashOs}
                          onChange={(e) => setBashOs(e.target.value)}
                          className="tv-input mt-1"
                          disabled={isGenerating}
                        >
                          <option value="Linux">Linux / Bash</option>
                          <option value="macOS">macOS / Zsh</option>
                          <option value="Windows PowerShell">Windows PowerShell</option>
                        </select>
                      </div>
                    )}

                    {activeTab === 'excel-formula-generator' && (
                      <>
                        <div className="col-span-2 sm:col-span-1">
                          <label className="tv-label" htmlFor="excel-app-select">Spreadsheet Application</label>
                          <select
                            id="excel-app-select"
                            value={excelApp}
                            onChange={(e) => setExcelApp(e.target.value)}
                            className="tv-input mt-1"
                            disabled={isGenerating}
                          >
                            <option value="Excel">Microsoft Excel</option>
                            <option value="Google Sheets">Google Sheets</option>
                          </select>
                        </div>
                        <div className="col-span-2 sm:col-span-1">
                          <label className="tv-label" htmlFor="excel-version-select">Compatibility Mode</label>
                          <select
                            id="excel-version-select"
                            value={excelVersion}
                            onChange={(e) => setExcelVersion(e.target.value)}
                            className="tv-input mt-1"
                            disabled={isGenerating}
                          >
                            <option value="Microsoft 365 (XLOOKUP)">Excel 365 (XLOOKUP / Dynamic Arrays)</option>
                            <option value="Legacy Excel 2016 (INDEX/MATCH)">Legacy Excel (INDEX / MATCH / VLOOKUP)</option>
                          </select>
                        </div>
                      </>
                    )}

                    {activeTab === 'ai-documentation-generator' && (
                      <div className="col-span-2 sm:col-span-1">
                        <label className="tv-label" htmlFor="doc-lang-select">Documentation Standard</label>
                        <select
                          id="doc-lang-select"
                          value={docLanguage}
                          onChange={(e) => setDocLanguage(e.target.value)}
                          className="tv-input mt-1"
                          disabled={isGenerating}
                        >
                          <option value="JSDoc">JSDoc</option>
                          <option value="TSDoc">TSDoc</option>
                          <option value="Python Docstring">Python Docstring</option>
                          <option value="Go Doc">Go Doc</option>
                          <option value="JavaDoc">JavaDoc</option>
                          <option value="RustDoc">RustDoc</option>
                        </select>
                      </div>
                    )}

                    {activeTab === 'commit-message-generator' && (
                      <>
                        <div className="col-span-2 sm:col-span-1">
                          <label className="tv-label" htmlFor="commit-type-select">Commit Type</label>
                          <select
                            id="commit-type-select"
                            value={commitType}
                            onChange={(e) => setCommitType(e.target.value)}
                            className="tv-input mt-1"
                            disabled={isGenerating}
                          >
                            <option value="feat">feat (New Feature)</option>
                            <option value="fix">fix (Bug Fix)</option>
                            <option value="docs">docs (Documentation)</option>
                            <option value="style">style (Formatting/Clean)</option>
                            <option value="refactor">refactor (Code Restructure)</option>
                            <option value="perf">perf (Performance)</option>
                            <option value="test">test (Testing Suite)</option>
                            <option value="chore">chore (Build/Tooling)</option>
                          </select>
                        </div>
                        <div className="col-span-2 sm:col-span-1">
                          <label className="tv-label" htmlFor="commit-footer-input">Issue / Ticket Footer</label>
                          <input
                            id="commit-footer-input"
                            type="text"
                            value={commitFooter}
                            onChange={(e) => setCommitFooter(e.target.value)}
                            className="tv-input mt-1"
                            placeholder="e.g. Closes #142"
                            disabled={isGenerating}
                          />
                        </div>
                        <div className="col-span-2 flex items-center gap-2">
                          <input
                            id="commit-breaking-check"
                            type="checkbox"
                            checked={breakingChange}
                            onChange={(e) => setBreakingChange(e.target.checked)}
                            className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                            disabled={isGenerating}
                          />
                          <label htmlFor="commit-breaking-check" className="text-xs font-semibold text-slate-700 cursor-pointer">
                            Mark as BREAKING CHANGE (`!`)
                          </label>
                        </div>
                      </>
                    )}

                    {activeTab === 'blog-title-generator' && (
                      <>
                        <div className="col-span-2 sm:col-span-1">
                          <label className="tv-label" htmlFor="blog-audience-select">Target Audience</label>
                          <select
                            id="blog-audience-select"
                            value={blogAudience}
                            onChange={(e) => setBlogAudience(e.target.value)}
                            className="tv-input mt-1"
                            disabled={isGenerating}
                          >
                            <option value="General Public">General Public</option>
                            <option value="Developers">Developers</option>
                            <option value="Business Leaders">Business Leaders</option>
                            <option value="Marketers">Marketers</option>
                            <option value="Students">Students</option>
                          </select>
                        </div>
                        <div className="col-span-2 sm:col-span-1">
                          <label className="tv-label" htmlFor="blog-angle-select">Headline Angle</label>
                          <select
                            id="blog-angle-select"
                            value={blogAngle}
                            onChange={(e) => setBlogAngle(e.target.value)}
                            className="tv-input mt-1"
                            disabled={isGenerating}
                          >
                            <option value="How-To Guide">How-To Guide</option>
                            <option value="Listicle">Numbered Listicle</option>
                            <option value="Case Study">Case Study / Metrics</option>
                            <option value="Contrarian">Contrarian Take</option>
                            <option value="Comparison">Comparison / Vs</option>
                          </select>
                        </div>
                      </>
                    )}

                    {activeTab === 'ai-text-summarizer' && (
                      <div className="col-span-2 sm:col-span-1">
                        <label className="tv-label" htmlFor="summary-style-select">Summary Structure</label>
                        <select
                          id="summary-style-select"
                          value={summaryStyle}
                          onChange={(e) => setSummaryStyle(e.target.value)}
                          className="tv-input mt-1"
                          disabled={isGenerating}
                        >
                          <option value="Executive Bullets">Executive Bullets</option>
                          <option value="Single TL;DR Paragraph">Single TL;DR Paragraph</option>
                          <option value="Key Insights & Risks">Key Insights &amp; Risks</option>
                        </select>
                      </div>
                    )}

                    {(activeTab === 'prompt-generator' || activeTab === 'prompt-refiner') && (
                      <div className="col-span-2 sm:col-span-1">
                        <label className="tv-label" htmlFor="prompt-target-select">Target Model Syntax</label>
                        <select
                          id="prompt-target-select"
                          value={promptTarget}
                          onChange={(e) => setPromptTarget(e.target.value)}
                          className="tv-input mt-1"
                          disabled={isGenerating}
                        >
                          <option value="Claude / Bedrock XML">Claude / Bedrock (XML Tags)</option>
                          <option value="OpenAI Markdown / JSON">OpenAI GPT (Markdown + Schema)</option>
                          <option value="Universal Portable">Universal Portable</option>
                        </select>
                      </div>
                    )}

                    {activeTab === 'ai-email-writer' && (
                      <div className="col-span-2 sm:col-span-1">
                        <label className="tv-label" htmlFor="email-type-select">Email Purpose Preset</label>
                        <select
                          id="email-type-select"
                          value={emailType}
                          onChange={(e) => setEmailType(e.target.value)}
                          className="tv-input mt-1"
                          disabled={isGenerating}
                        >
                          <option value="Inquiry">General Inquiry</option>
                          <option value="Follow-up">Follow-up sync</option>
                          <option value="Apology">Apology details</option>
                          <option value="Announcement">Team Announcement</option>
                          <option value="Pitch">Product/Service Pitch</option>
                          <option value="Formal Request">Formal request</option>
                        </select>
                      </div>
                    )}

                    {activeTab === 'ai-cover-letter-generator' && (
                      <>
                        <div className="col-span-2 sm:col-span-1">
                          <label className="tv-label" htmlFor="cover-company-input">Target Company Name</label>
                          <input
                            id="cover-company-input"
                            type="text"
                            value={coverCompany}
                            onChange={(e) => setCoverCompany(e.target.value)}
                            className="tv-input mt-1"
                            placeholder="e.g. NeelStack Solutions"
                            disabled={isGenerating}
                          />
                        </div>
                        <div className="col-span-2 sm:col-span-1">
                          <label className="tv-label" htmlFor="cover-length-select">Cover Letter Length</label>
                          <select
                            id="cover-length-select"
                            value={coverLength}
                            onChange={(e) => setCoverLength(e.target.value)}
                            className="tv-input mt-1"
                            disabled={isGenerating}
                          >
                            <option value="Short">Short (1-2 brief paragraphs)</option>
                            <option value="Standard">Standard (3 detailed paragraphs)</option>
                            <option value="Detailed">Detailed (Comprehensive profile)</option>
                          </select>
                        </div>
                      </>
                    )}

                    {activeTab === 'meta-description-generator' && (
                      <div className="col-span-2 sm:col-span-1">
                        <label className="tv-label" htmlFor="meta-limit-input">Max Character Target ({metaLimit} chars)</label>
                        <input
                          id="meta-limit-input"
                          type="range"
                          min={120}
                          max={160}
                          value={metaLimit}
                          onChange={(e) => setMetaLimit(Number(e.target.value))}
                          className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600 mt-3"
                          disabled={isGenerating}
                        />
                      </div>
                    )}

                    {activeTab === 'ai-sop-generator' && (
                      <>
                        <div className="col-span-2 sm:col-span-1">
                          <label className="tv-label" htmlFor="sop-dept-select">Target Department</label>
                          <select
                            id="sop-dept-select"
                            value={sopDept}
                            onChange={(e) => setSopDept(e.target.value)}
                            className="tv-input mt-1"
                            disabled={isGenerating}
                          >
                            <option value="Engineering">Engineering</option>
                            <option value="Product">Product Development</option>
                            <option value="Operations">Operations</option>
                            <option value="HR / People">HR / People</option>
                            <option value="Sales / Marketing">Sales / Marketing</option>
                            <option value="Finance / Compliance">Finance & Compliance</option>
                          </select>
                        </div>
                        <div className="col-span-2 sm:col-span-1">
                          <label className="tv-label" htmlFor="sop-compliance-select">Compliance Target Standard</label>
                          <select
                            id="sop-compliance-select"
                            value={sopCompliance}
                            onChange={(e) => setSopCompliance(e.target.value)}
                            className="tv-input mt-1"
                            disabled={isGenerating}
                          >
                            <option value="None">None (General Standard)</option>
                            <option value="ISO 9001">ISO 9001 quality check</option>
                            <option value="OSHA">OSHA safety rules</option>
                            <option value="GDPR">GDPR privacy checks</option>
                            <option value="HIPAA">HIPAA medical compliance</option>
                          </select>
                        </div>
                      </>
                    )}
                  </div>
                )}


                <div>
                  <div className="flex items-center justify-between gap-2">
                    <label className="tv-label" htmlFor="project-details-input">{meta.detailsLabel}</label>
                    {(activeTab === 'meeting-notes-summarizer' || activeTab === 'ai-action-item-extractor') && (
                      <label className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 hover:text-indigo-700 cursor-pointer">
                        <FileUp className="h-3.5 w-3.5" />
                        <span>Upload .txt/.vtt/.srt</span>
                        <input
                          type="file"
                          accept=".txt,.vtt,.srt,.md"
                          className="sr-only"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            const raw = await file.text();
                            const cleaned = stripTranscriptTimestamps(raw).slice(0, 12000);
                            if (!inputTitle.trim()) {
                              setInputTitle(file.name.replace(/\.[^.]+$/, ''));
                            }
                            setInputText(cleaned);
                            success(`Loaded transcript from ${file.name}`);
                            e.target.value = '';
                          }}
                        />
                      </label>
                    )}
                  </div>
                  <textarea
                    id="project-details-input"
                    rows={6}
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    className="tv-textarea mt-1 font-mono text-xs"
                    placeholder={meta.detailsPlaceholder}
                    disabled={isGenerating}
                  />
                  <div className="mt-1 flex items-center justify-between">
                    <span className="text-[11px] text-slate-400">
                      {inputText.length.toLocaleString('en-US')} chars
                    </span>
                    {(inputTitle.length > 0 || inputText.length > 0 || inputKeywords.length > 0) && (
                      <button
                        type="button"
                        disabled={isGenerating}
                        onClick={() => {
                          setInputTitle('');
                          setInputText('');
                          setInputKeywords('');
                          setGeneratedOutput('');
                          setError('');
                        }}
                        className="rounded-lg px-2 py-0.5 text-[11px] font-semibold text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 disabled:opacity-50"
                      >
                        Clear all
                      </button>
                    )}
                  </div>
                </div>
              </>
            )}

            {/* Global configurations dropdowns (omitted on strict code syntax tools and duplicate length tabs) */}
            {!CODE_ONLY_TABS.has(activeTab) && (
              <div className="grid grid-cols-2 gap-4 border-t border-slate-100 pt-3">
                <div>
                  <label className="tv-label" htmlFor="ai-tone-select">Tone Preference</label>
                  <select
                    id="ai-tone-select"
                    value={tone}
                    onChange={(e) => setTone(e.target.value)}
                    className="tv-input mt-1"
                    disabled={isGenerating}
                  >
                    <option value="professional">Professional</option>
                    <option value="casual">Casual</option>
                    <option value="creative">Creative</option>
                    <option value="technical">Technical</option>
                  </select>
                </div>
                {activeTab !== 'ai-cover-letter-generator' && activeTab !== 'meta-description-generator' && (
                  <div>
                    <label className="tv-label" htmlFor="ai-length-select">Target Length</label>
                    <select
                      id="ai-length-select"
                      value={lengthLimit}
                      onChange={(e) => setLengthLimit(e.target.value)}
                      className="tv-input mt-1"
                      disabled={isGenerating}
                    >
                      <option value="short">Short</option>
                      <option value="medium">Medium</option>
                      <option value="long">Long</option>
                    </select>
                  </div>
                )}
              </div>
            )}

            {/* Prompt Builder Presets layout cards */}
            {(activeTab === 'prompt-generator' || activeTab === 'prompt-refiner') && (
              <div className="border-t border-slate-100 pt-4 space-y-3">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">
                  Prompt Builder Layout Templates
                </span>
                <div className="grid gap-2.5">
                  {PROMPT_TEMPLATES.map((tmpl) => (
                    <div key={tmpl.title} className="border border-slate-100 rounded-xl p-3 bg-slate-50/50 hover:bg-slate-50 transition text-xs flex flex-col justify-between gap-2">
                      <div>
                        <div className="flex justify-between items-center">
                          <span className="font-bold text-slate-700">{tmpl.title}</span>
                          <span className="text-[9px] font-bold text-indigo-500 uppercase">{tmpl.category}</span>
                        </div>
                        <p className="text-[10px] text-slate-400 mt-1">{tmpl.desc}</p>
                      </div>
                      <div className="flex gap-2 justify-end mt-1">
                        <button
                          type="button"
                          onClick={() => handleSelectTemplate(tmpl.title, tmpl.prompt)}
                          className="px-2.5 py-1 bg-white border border-slate-200 text-slate-600 rounded-lg font-bold hover:bg-slate-100 flex items-center gap-1 transition"
                        >
                          Use Preset
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(tmpl.prompt);
                            success(`Copied: ${tmpl.title}`);
                          }}
                          className="p-1 bg-white border border-slate-200 text-slate-600 rounded-lg hover:bg-slate-100"
                          title="Copy text template"
                          aria-label="Copy preset prompt"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
              >
                <AlertTriangle className="h-4 w-4 shrink-0 text-rose-500 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {/* Main execution button located at the bottom of input section */}
            <div className="pt-4 border-t border-slate-100 flex justify-end no-print">
              <button
                disabled={isGenerating}
                onClick={generateOutput}
                className="group inline-flex items-center justify-center gap-2 rounded-xl font-black bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white border-2 border-[#1e3a8a] dark:border-[#38bdf8] shadow-[4px_4px_0px_0px_#172554] dark:shadow-[4px_4px_0px_0px_#0369a1,0_0_20px_rgba(6,182,212,0.45)] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[6px_6px_0px_0px_#172554] dark:hover:shadow-[6px_6px_0px_0px_#0369a1,0_0_28px_rgba(6,182,212,0.65)] active:translate-x-0.5 active:translate-y-0.5 active:shadow-[1px_1px_0px_0px_#172554] dark:active:shadow-[1px_1px_0px_0px_#0369a1] transition-all duration-150 py-3 px-7 text-sm w-full sm:w-auto cursor-pointer disabled:opacity-50 disabled:pointer-events-none"
              >
                <Sparkles className="h-4 w-4 animate-pulse" />
                <span>{isGenerating ? 'Generating Draft...' : 'Generate AI Draft'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right Output Panel */}
        <div className="lg:col-span-6 space-y-4">
          <AiChatThread
            systemPrompt={systemPrompts[activeTab] || 'You are a helpful assistant.'}
            toolName={activeTab}
            initialDraft={generatedOutput}
            externalStreamingText={streamingDraft}
            options={currentAiOptions}
            providerLabel={providerLabel}
            onQuotaUpdate={settings.updateQuotaRemaining}
            placeholder={`Ask follow-up questions or requests regarding your draft...`}
          />
          {activeTab === 'sql-query-generator' && generatedOutput && (
            <div className="space-y-2">
              {detectDestructiveSql(generatedOutput) && (
                <div className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-800">
                  <ShieldAlert className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
                  <span>{detectDestructiveSql(generatedOutput)}</span>
                </div>
              )}
              <button
                type="button"
                onClick={() =>
                  triggerDownload(
                    new Blob([generatedOutput], { type: 'application/sql;charset=utf-8' }),
                    'query.sql',
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" /> Download query.sql
              </button>
            </div>
          )}
          {activeTab === 'bash-command-generator' && generatedOutput && (
            <div className="space-y-2">
              {detectUnsafeBash(generatedOutput) && (
                <div className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-800">
                  <ShieldAlert className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
                  <span>{detectUnsafeBash(generatedOutput)}</span>
                </div>
              )}
              <button
                type="button"
                onClick={() => {
                  const ext = bashOs === 'Windows PowerShell' ? 'ps1' : 'sh';
                  triggerDownload(
                    new Blob([generatedOutput], { type: 'text/plain;charset=utf-8' }),
                    `automation.${ext}`,
                  );
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" /> Download{' '}
                {bashOs === 'Windows PowerShell' ? 'automation.ps1' : 'automation.sh'}
              </button>
            </div>
          )}
          {activeTab === 'commit-message-generator' && generatedOutput && (
            <button
              type="button"
              onClick={() => {
                const escaped = generatedOutput.trim().replace(/"/g, '\\"');
                navigator.clipboard?.writeText(`git commit -m "${escaped}"`).catch(() => {});
                success('Copied git commit command');
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <Terminal className="h-3.5 w-3.5" /> Copy `git commit -m` command
            </button>
          )}
          {activeTab === 'meta-description-generator' && generatedOutput && (() => {
            const snippet = extractMetaSnippet(generatedOutput);
            const charLen = snippet.length;
            const withinBudget = charLen > 0 && charLen <= metaLimit;
            return (
              <div className="rounded-xl border border-slate-200 bg-white p-3.5 text-xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-700">Live Google SERP Preview</span>
                  <span
                    className={`font-mono font-bold px-2 py-0.5 rounded-full text-[11px] ${
                      withinBudget ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    {charLen} / {metaLimit} chars
                  </span>
                </div>
                <div className="rounded-lg bg-slate-50 p-3 border border-slate-100 space-y-0.5">
                  <p className="text-[11px] text-slate-500 truncate">
                    https://toolvines.com › tools › {(inputTitle || 'page').toLowerCase().replace(/[^a-z0-9]+/g, '-')}
                  </p>
                  <p className="text-sm font-medium text-blue-700 truncate">
                    {inputTitle || 'Your Page Title'}
                  </p>
                  <p className="text-xs text-slate-600 leading-snug line-clamp-2">
                    {snippet || 'Preview snippet will appear here.'}
                  </p>
                </div>
              </div>
            );
          })()}
        </div>
      </div>
      {isAiOffline && generatedOutput && !isGenerating && (() => {
        const isQuotaOrPoolFull = Boolean(
          settings.serverStatus?.budgetShieldActive ||
          (settings.serverStatus?.quota && settings.serverStatus.quota.remaining <= 0),
        );
        return (
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 dark:border-amber-900/60 dark:bg-amber-950/40 p-3.5 text-xs text-amber-900 dark:text-amber-300 animate-in fade-in">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
            <div className="space-y-0.5">
              <p className="font-bold">
                {isQuotaOrPoolFull
                  ? 'Thank you for using ToolVines AI today!'
                  : 'Operating in offline deterministic engine mode.'}
              </p>
              <p className="text-[11px] text-amber-800/90 dark:text-amber-400 leading-relaxed">
                {isQuotaOrPoolFull
                  ? "Our free daily cloud AI capacity is full right now and resets at 00:00 UTC. You're still all set with the instant offline draft above — please come back tomorrow for cloud AI or enter your own OpenAI key in AI Runtime above."
                  : 'Generated structured output instantly in your browser without cloud credits. Add a custom OpenAI key in AI Runtime above anytime for personal cloud runs.'}
              </p>
            </div>
          </div>
        );
      })()}
      {generatedOutput && !isGenerating && !error && !isAiOffline && (
        <StatusBadge type="success">
          Generated via {providerLabel || 'AWS Bedrock'}.
        </StatusBadge>
      )}

      {/* Generation History Panel */}
      {history.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-slate-50 overflow-hidden no-print">
          <button
            type="button"
            onClick={() => setShowHistory(h => !h)}
            className="w-full flex items-center justify-between px-4 py-3 text-xs font-bold text-slate-600 hover:bg-slate-100 transition cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <History className="h-4 w-4 text-slate-400" />
              <span>Recent Generations</span>
              <span className="rounded-full bg-indigo-100 text-indigo-700 text-[10px] font-black px-1.5 py-0.5">{history.length}</span>
            </div>
            <span className="text-slate-400">{showHistory ? '▲ Hide' : '▼ Show'}</span>
          </button>
          {showHistory && (
            <div className="divide-y divide-slate-200 border-t border-slate-200">
              {history.map((entry) => (
                <div key={entry.id} className="flex items-center justify-between gap-3 px-4 py-2.5 bg-white hover:bg-slate-50 transition">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold text-indigo-600 shrink-0">{entry.tabLabel}</span>
                      <span className="text-xs text-slate-700 font-medium truncate">{entry.title}</span>
                    </div>
                    <span className="text-[10px] text-slate-400">
                      {new Date(entry.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} · {entry.output.length.toLocaleString('en-US')} chars
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab(entry.tab);
                      if (entry.title) setInputTitle(entry.title);
                      if (entry.inputText !== undefined) setInputText(entry.inputText);
                      if (entry.inputKeywords !== undefined) setInputKeywords(entry.inputKeywords);
                      setGeneratedOutput(entry.output);
                      if (entry.providerLabel) setProviderLabel(entry.providerLabel);
                      success('Generation restored from history');
                    }}
                    className="shrink-0 flex items-center gap-1 px-2 py-1 rounded-lg border border-slate-200 text-[10px] font-bold text-slate-600 hover:bg-indigo-50 hover:border-indigo-200 transition"
                    aria-label="Restore generation"
                  >
                    <RotateCcw className="h-3 w-3" /> Restore
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

