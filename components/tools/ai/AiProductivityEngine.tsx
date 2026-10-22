'use client';

import { useState, useMemo, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';
import { callOpenAi } from '@/lib/ai-service';
import type { ToolRendererProps } from '@/components/tools/registry-types';
import { useAiSettings } from '@/hooks/useAiSettings';
import { useToast } from '@/lib/hooks/useToast';
import { FileText, Award, CheckCircle2, AlertTriangle, Sparkles, Copy, Download, Eye, Code2, History, RotateCcw, MessageSquare } from 'lucide-react';
import AiChatThread from '@/components/tools/ai/AiChatThread';
import { triggerNavigationProgress } from '@/components/navigation-progress';

type AiTab =
  | 'readme-generator' | 'user-story-generator' | 'sql-query-generator'
  | 'bash-command-generator' | 'excel-formula-generator' | 'meta-description-generator' | 'blog-title-generator'
  | 'ai-text-summarizer' | 'ai-paragraph-rewriter' | 'commit-message-generator'
  | 'meeting-notes-summarizer' | 'prompt-generator' | 'prompt-refiner'
  | 'ai-email-writer' | 'ai-resume-builder' | 'ai-cover-letter-generator' | 'ai-action-item-extractor'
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
  'ai-resume-builder': 'You are a professional career coach. Write 3-4 high-impact resume achievement bullet points (using active verbs and metrics if possible) based on the candidate\'s achievements.',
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
  'ai-resume-builder': {
    titleLabel: 'Job Title / Target Role',
    titlePlaceholder: 'e.g. Senior React Developer',
    detailsLabel: 'Raw Experience / Accomplishments',
    detailsPlaceholder: 'e.g. Led a team of 4 to migrate the legacy portal to Next.js. Sped up page loading and improved SEO.',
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
  'ai-resume-builder': 'business',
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

// Tabs that produce markdown output — eligible for preview mode
const MARKDOWN_OUTPUT_TABS: AiTab[] = [
  'readme-generator', 'user-story-generator', 'meeting-notes-summarizer',
  'prompt-generator', 'ai-cover-letter-generator', 'ai-action-item-extractor',
  'ai-job-description-generator', 'ai-sop-generator', 'ai-text-summarizer',
  'ai-paragraph-rewriter',
];

const HIST_KEY = 'tv_ai_history';

interface HistoryEntry {
  id: string;
  tab: AiTab;
  tabLabel: string;
  title: string;
  output: string;
  timestamp: number;
}

// Minimal regex-based markdown renderer (no external deps)
function renderMarkdown(text: string): string {
  return text
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    // Headers
    .replace(/^### (.+)$/gm, '<h3 class="text-sm font-bold text-slate-800 mt-3 mb-1">$1</h3>')
    .replace(/^## (.+)$/gm, '<h2 class="text-base font-bold text-slate-900 mt-4 mb-1 border-b border-slate-200 pb-1">$1</h2>')
    .replace(/^# (.+)$/gm, '<h1 class="text-lg font-black text-slate-900 mt-4 mb-2">$1</h1>')
    // Bold & italic
    .replace(/\*\*(.+?)\*\*/g, '<strong class="font-semibold text-slate-900">$1</strong>')
    .replace(/\*(.+?)\*/g, '<em class="italic text-slate-700">$1</em>')
    // Tables (basic)
    .replace(/^\|(.+)\|$/gm, (line) => {
      const cells = line.split('|').filter(Boolean);
      if (cells.every(c => /^[-:\s]+$/.test(c))) return '';
      const tag = 'td';
      return '<tr>' + cells.map(c => `<${tag} class="px-3 py-1.5 border border-slate-200 text-xs">${c.trim()}</${tag}>`).join('') + '</tr>';
    })
    // Lists
    .replace(/^- (.+)$/gm, '<li class="ml-4 list-disc text-sm text-slate-700">$1</li>')
    .replace(/^\d+\. (.+)$/gm, '<li class="ml-4 list-decimal text-sm text-slate-700">$1</li>')
    // Inline code
    .replace(/`([^`]+)`/g, '<code class="bg-slate-100 text-indigo-700 text-xs px-1 py-0.5 rounded font-mono">$1</code>')
    // Line breaks
    .replace(/\n/g, '<br/>');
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
    return (
      [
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
        ['ai-resume-builder', '💼 Resume Builder'],
        ['ai-cover-letter-generator', '✉️ Cover Letter'],
        ['ai-action-item-extractor', '📋 Action Tasks'],
        ['ai-job-description-generator', '🏢 Job Post'],
        ['ai-sop-generator', '📚 SOP Template'],
      ] as const
    ).filter(([tab]) => selectedCategory === 'all' || TAB_CATEGORIES[tab] === selectedCategory);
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
  const [error, setError] = useState<string>('');
  const [resumeViewMode, setResumeViewMode] = useState<'text' | 'print'>('print');
  const [jdSeniority, setJdSeniority] = useState<string>('Senior');
  const [jdCompanyType, setJdCompanyType] = useState<string>('Fast-growing Startup');

  // Tone & Length states
  const [tone, setTone] = useState<string>('professional');
  const [lengthLimit, setLengthLimit] = useState<string>('medium');

  // Per-tool enhancement states
  const [sqlDialect, setSqlDialect] = useState<string>('PostgreSQL');
  const [bashOs, setBashOs] = useState<string>('Linux');
  const [excelApp, setExcelApp] = useState<string>('Excel');
  const [docLanguage, setDocLanguage] = useState<string>('JSDoc');
  const [commitType, setCommitType] = useState<string>('feat');
  const [metaLimit, setMetaLimit] = useState<number>(160);
  const [blogAudience, setBlogAudience] = useState<string>('General Public');
  const [emailType, setEmailType] = useState<string>('Inquiry');
  const [coverCompany, setCoverCompany] = useState<string>('');
  const [coverLength, setCoverLength] = useState<string>('Standard');
  const [sopDept, setSopDept] = useState<string>('Engineering');
  const [sopCompliance, setSopCompliance] = useState<string>('None');
  const [jdSalary, setJdSalary] = useState<string>('');

  // ATS Resume Analyzer specific states
  const [resumeSubTab, setResumeSubTab] = useState<'points' | 'ats'>('points');
  const [jobDescription, setJobDescription] = useState<string>('');
  const [atsResult, setAtsResult] = useState<{ score: number; matched: string[]; missing: string[] } | null>(null);

  if (tool?.id && tool.id !== prevToolId) {
    setPrevToolId(tool.id);
    setActiveTab(tool.id as AiTab);
    setInputText('');
    setInputTitle('');
    setInputKeywords('');
    setGeneratedOutput('');
    setError('');
    setAtsResult(null);
    setSqlDialect('PostgreSQL');
    setBashOs('Linux');
    setExcelApp('Excel');
    setDocLanguage('JSDoc');
    setCommitType('feat');
    setMetaLimit(160);
    setBlogAudience('General Public');
    setEmailType('Inquiry');
    setCoverCompany('');
    setCoverLength('Standard');
    setSopDept('Engineering');
    setSopCompliance('None');
    setJdSalary('');
  }

  const settings = useAiSettings();

  // Output view mode (raw text vs markdown preview)
  const [outputViewMode, setOutputViewMode] = useState<'raw' | 'preview'>('raw');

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


  const saveToHistory = useCallback((tab: AiTab, title: string, output: string) => {
    const tabInfo = ([
      ['readme-generator', '📖 README Gen'], ['user-story-generator', '🙋 User Story'],
      ['sql-query-generator', '📊 SQL Query'], ['bash-command-generator', '🐚 Bash Script'],
      ['excel-formula-generator', '📈 Excel Formula'], ['ai-documentation-generator', '📄 Code Doc'],
      ['meta-description-generator', '🏷️ Meta Desc'], ['blog-title-generator', '📰 Blog Headline'],
      ['ai-email-writer', '✉️ Smart Email'], ['ai-text-summarizer', '⚡ Text Summary'],
      ['ai-paragraph-rewriter', '✍️ Rewriter'], ['meeting-notes-summarizer', '📝 Notes Summary'],
      ['prompt-generator', '🧠 Prompt Pro'], ['prompt-refiner', '🎛️ Refine Prompt'],
      ['ai-resume-builder', '💼 Resume Builder'], ['ai-cover-letter-generator', '✉️ Cover Letter'],
      ['ai-action-item-extractor', '📋 Action Tasks'], ['ai-job-description-generator', '🏢 Job Post'],
      ['ai-sop-generator', '📚 SOP Template'],
    ] as const).find(([t]) => t === tab);
    const entry: HistoryEntry = {
      id: Date.now().toString(),
      tab,
      tabLabel: tabInfo?.[1] ?? tab,
      title: title || tab,
      output,
      timestamp: Date.now(),
    };
    setHistory(prev => {
      const next = [entry, ...prev].slice(0, 10);
      try { localStorage.setItem(HIST_KEY, JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
  }, []);

  const handleDownload = useCallback((format: 'txt' | 'md') => {
    if (!generatedOutput) return;
    const blob = new Blob([generatedOutput], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeTab}-output.${format}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    success(`Downloaded as ${activeTab}-output.${format}`);
  }, [activeTab, generatedOutput, success]);


  const meta = useMemo(() => {
    return tabMetadata[activeTab] || {
      titleLabel: 'Topic / Title',
      titlePlaceholder: 'e.g. Auth Module Refresh',
      detailsLabel: 'Key Details / Source Code / Objectives',
      detailsPlaceholder: 'e.g. Refactored login module, optimized validation callbacks. Added clean error boundary wrapper.'
    };
  }, [activeTab]);

  // Local ATS scoring fallback algorithm
  const localAtsAnalyze = (resume: string, jobDesc: string) => {
    const cleanWords = (text: string) => {
      return text
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, ' ')
        .split(/\s+/)
        .filter((w) => w.length > 3 && !['with', 'this', 'that', 'from', 'your', 'about', 'their', 'will', 'have'].includes(w));
    };

    const resumeWords = new Set(cleanWords(resume));
    const jobWords = Array.from(new Set(cleanWords(jobDesc)));

    if (jobWords.length === 0) {
      return { score: 0, matched: [], missing: [] };
    }

    const matched = jobWords.filter((w) => resumeWords.has(w));
    const missing = jobWords.filter((w) => !resumeWords.has(w));
    const score = Math.round((matched.length / jobWords.length) * 100);

    return {
      score: Math.min(100, Math.max(15, score)), // floor at 15% for mock sanity
      matched: matched.slice(0, 15),
      missing: missing.slice(0, 15),
    };
  };

  const generateOutput = async () => {
    setError('');
    setGeneratedOutput('');
    setAtsResult(null);

    // ATS mode verification
    if (activeTab === 'ai-resume-builder' && resumeSubTab === 'ats') {
      if (!inputText.trim()) {
        setError('Resume Details required: Please paste your current resume text.');
        return;
      }
      if (!jobDescription.trim()) {
        setError('Job Description required: Please paste the target job description.');
        return;
      }

      setIsGenerating(true);
      const localResult = localAtsAnalyze(inputText, jobDescription);

      if (settings.hasAiSupport) {
        try {
          const sysPrompt = `ATS optimizer. Match resume to job description. Show match score (${localResult.score}%), matched skills list, missing keywords list, and 3 improvements.`;
          const usrPrompt = `Resume:\n${inputText}\n\nJob:\n${jobDescription}`;
          const result = await callOpenAi({
            apiKey: settings.effectiveApiKey || undefined,
            model: settings.model,
            temperature: settings.temperature,
            systemPrompt: sysPrompt,
            userPrompt: usrPrompt,
            tool: 'ai-resume-builder',
          });
          setGeneratedOutput(result);
          setAtsResult(localResult);
        } catch (err: any) {
          setIsAiOffline(true);
          setError(err?.message || 'AI ATS analysis failed.');
        } finally {
          setIsGenerating(false);
        }
      } else {
        // Offline simulation
        setTimeout(() => {
          setIsGenerating(false);
          setIsAiOffline(true);
          setAtsResult(localResult);
          
          let mockReport = `### ATS Resume Matching Assessment\n\n`;
          mockReport += `**Overall Compatibility Score**: ${localResult.score}%\n\n`;
          mockReport += `#### 1. Matched Keywords & Competencies\n`;
          if (localResult.matched.length > 0) {
            mockReport += localResult.matched.map((w) => `- ✅ **${w}**`).join('\n') + '\n\n';
          } else {
            mockReport += `- No direct skill matches identified. Consider revising terminology.\n\n`;
          }
          mockReport += `#### 2. Missing Key Terms (Recommendation Checklist)\n`;
          if (localResult.missing.length > 0) {
            mockReport += localResult.missing.map((w) => `- ❌ *${w}*`).join('\n') + '\n\n';
          } else {
            mockReport += `- Excellent! Standard keywords match closely.\n\n`;
          }
          mockReport += `#### 3. Actionable Improvement Tips\n`;
          mockReport += `1. Add missing key terms like ${localResult.missing.slice(0, 3).map((w) => `"${w}"`).join(', ')} directly into your professional experience headers.\n`;
          mockReport += `2. Quantify achievement bullets (e.g. use metrics like "optimized latency by 20%").\n`;
          mockReport += `3. Structure descriptions using active verb qualifiers (designed, consolidated, spearheaded).`;

          setGeneratedOutput(mockReport);
        }, 10);
      }
      return;
    }

    // Default variable validation
    if (!inputTitle.trim()) {
      setError(`${meta.titleLabel} required: Please enter a subject or title to guide the AI generation.`);
      return;
    }
    if (!inputText.trim()) {
      setError(`${meta.detailsLabel} required: Please enter details or requirements so the AI has information to draft from.`);
      return;
    }

    setIsGenerating(true);

    const getLocalStaticFallback = () => {
      let res = '';
      const cleanInput = inputText.trim();
      const lines = cleanInput.split('\n').map((l) => l.trim()).filter(Boolean);
      const firstLine = lines[0] || cleanInput;
      const kwList = inputKeywords ? inputKeywords.split(',').map((k) => k.trim()).filter(Boolean) : [];

      if (activeTab === 'readme-generator') {
        const featureBullets = kwList.length > 0
          ? kwList.map((kw) => `- **${kw}**: Fully integrated with high performance and zero external dependencies.`).join('\n')
          : lines.slice(0, 5).map((l) => `- **${l.split(':')[0] || l}**: Streamlined client-side implementation.`).join('\n') || '- Fast and privacy-first in-browser processing\n- Lightweight zero-dependency design\n- Responsive modern UI';

        res = `# ${inputTitle}\n\n> ${firstLine}\n\n## 🚀 Overview\n\n${cleanInput}\n\n## ✨ Key Features\n\n${featureBullets}\n\n## 🛠️ Getting Started\n\n### Prerequisites\n- Node.js >= 18.0.0\n- Modern Web Browser (Chrome, Firefox, Safari, Edge)\n\n### Installation\n\`\`\`bash\n# Clone the repository\ngit clone https://github.com/your-username/${inputTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.git\n\n# Navigate into directory\ncd ${inputTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-')}\n\n# Install dependencies\nnpm install\n\`\`\`\n\n### Usage\n\`\`\`bash\n# Run the development environment\nnpm run dev\n\`\`\`\n\n## 📄 License\nThis project is licensed under the MIT License.`;
      } else if (activeTab === 'user-story-generator') {
        const personaMatch = inputTitle.match(/(?:as a|for)\s+([a-zA-Z0-9\s_-]+)/i);
        const persona = personaMatch ? personaMatch[1].trim() : 'registered user';
        const criteria = lines.length > 1
          ? lines.map((line, idx) => `${idx + 1}. **Given** the user is on the ${inputTitle} workspace,\n   **When** they execute: "${line}",\n   **Then** the system validates parameters and updates state successfully.`).join('\n\n')
          : `1. **Given** valid inputs for ${inputKeywords || inputTitle},\n   **When** the user initiates the request,\n   **Then** the system processes results instantly with clear visual confirmation.\n\n2. **Given** empty or invalid required parameters,\n   **When** the user attempts submission,\n   **Then** clear contextual guidance is shown without wiping entered data.`;

        res = `### User Story: ${inputTitle}\n\n**As a** ${persona},\n**I want to** ${firstLine},\n**So that** I can complete my objective efficiently.\n\n---\n\n#### Acceptance Criteria (Gherkin Format)\n\n${criteria}\n\n#### Definition of Done\n- [ ] Browser-based processing verified without memory leaks\n- [ ] Edge cases for empty or unexpected values handled\n- [ ] Full accessibility (keyboard navigation and screen-reader tested)`;
      } else if (activeTab === 'sql-query-generator') {
        const tableMatch = (inputTitle + ' ' + cleanInput).match(/(?:from|table|into|update)\s+([a-zA-Z_][a-zA-Z0-9_]*)/i);
        const entityMatch = inputTitle.match(/([a-zA-Z_]+)(?:s|es)\b/i) || cleanInput.match(/([a-zA-Z_]+)(?:s|es)\b/i);
        const tableName = tableMatch ? tableMatch[1].toLowerCase() : entityMatch ? (entityMatch[0]).toLowerCase() : 'records';

        const isDelete = /delete|remove|purge/i.test(cleanInput + inputTitle);
        const isUpdate = /update|modify|set|change/i.test(cleanInput + inputTitle);
        const isCount = /count|number of|total|how many/i.test(cleanInput + inputTitle);
        const isInsert = /insert|add|create|new/i.test(cleanInput + inputTitle);

        let query = '';
        if (isDelete) {
          query = `-- SQL Dialect: ${sqlDialect}\n-- Target Task: ${inputTitle}\nDELETE FROM ${tableName}\nWHERE status = 'inactive'\n  AND updated_at < NOW() - INTERVAL '90 days';`;
        } else if (isUpdate) {
          query = `-- SQL Dialect: ${sqlDialect}\n-- Target Task: ${inputTitle}\nUPDATE ${tableName}\nSET status = 'processed',\n    updated_at = ${sqlDialect === 'SQLite' ? "datetime('now')" : sqlDialect === 'SQL Server' ? 'GETDATE()' : 'NOW()'}\nWHERE status = 'pending';`;
        } else if (isInsert) {
          query = `-- SQL Dialect: ${sqlDialect}\n-- Target Task: ${inputTitle}\nINSERT INTO ${tableName} (\n  title,\n  description,\n  created_at\n)\nVALUES (\n  '${inputTitle.replace(/'/g, "''")}',\n  '${firstLine.replace(/'/g, "''")}',\n  ${sqlDialect === 'SQLite' ? "datetime('now')" : sqlDialect === 'SQL Server' ? 'GETDATE()' : 'NOW()'}\n);`;
        } else if (isCount) {
          query = `-- SQL Dialect: ${sqlDialect}\n-- Target Task: ${inputTitle}\nSELECT \n  category,\n  COUNT(*) AS total_count\nFROM ${tableName}\nWHERE created_at >= ${sqlDialect === 'PostgreSQL' ? "NOW() - INTERVAL '30 days'" : sqlDialect === 'MySQL' ? "NOW() - INTERVAL 30 DAY" : sqlDialect === 'SQLite' ? "datetime('now', '-30 days')" : "DATEADD(day, -30, GETDATE())"}\nGROUP BY category\nORDER BY total_count DESC;`;
        } else {
          query = `-- SQL Dialect: ${sqlDialect}\n-- Target Task: ${inputTitle}\nSELECT \n  id,\n  name,\n  status,\n  created_at\nFROM ${tableName}\nWHERE status = 'active'\nORDER BY created_at DESC\n${sqlDialect === 'SQL Server' ? '' : 'LIMIT 50'};`;
          if (sqlDialect === 'SQL Server') {
            query = query.replace('SELECT \n', 'SELECT TOP 50 \n');
          }
        }
        res = query;
      } else if (activeTab === 'bash-command-generator') {
        const isDelete = /delete|remove|clean/i.test(cleanInput);
        const isArchive = /zip|tar|archive|compress/i.test(cleanInput);

        if (bashOs === 'Windows PowerShell') {
          if (isDelete) {
            res = `# PowerShell Automation: ${inputTitle}\n# Task: ${firstLine}\nGet-ChildItem -Path . -Filter *.tmp -Recurse | Where-Object { $_.LastWriteTime -lt (Get-Date).AddDays(-14) } | Remove-Item -Force -Verbose\nWrite-Host "Cleanup completed successfully." -ForegroundColor Green`;
          } else if (isArchive) {
            res = `# PowerShell Archival Automation: ${inputTitle}\n$SourcePath = "./data"\n$DestinationPath = "./backup-$(Get-Date -Format 'yyyyMMdd').zip"
Compress-Archive -Path $SourcePath -DestinationPath $DestinationPath -CompressionLevel Optimal\nWrite-Host "Archive created at $DestinationPath" -ForegroundColor Cyan`;
          } else {
            res = `# PowerShell Script: ${inputTitle}\n$Target = "${firstLine}"\nGet-ChildItem -Path . -Recurse | Select-String -Pattern $Target | Select-Object -First 20 Path, LineNumber, Line\nWrite-Host "Execution completed."`;
          }
        } else {
          if (isDelete) {
            res = `#!/usr/bin/env bash\n# Script for ${bashOs}: ${inputTitle}\n# Task: ${firstLine}\nset -euo pipefail\n\necho "==> Running cleanup..."\nfind . -type f -name "*.tmp" -mtime +14 -print -delete\necho "==> Cleanup complete!"`;
          } else if (isArchive) {
            res = `#!/usr/bin/env bash\n# Archival Script for ${bashOs}\nset -euo pipefail\n\nARCHIVE_NAME="archive_\$(date +%Y%m%d_%H%M%S).tar.gz"\necho "==> Creating backup archive: \${ARCHIVE_NAME}"\ntar -czvf "\${ARCHIVE_NAME}" ./data\necho "==> Backup finished successfully."`;
          } else {
            res = `#!/usr/bin/env bash\n# Automation for ${bashOs}: ${inputTitle}\nset -euo pipefail\n\necho "==> Processing: ${inputTitle}"\ngrep -rnw '.' --exclude-dir={.git,node_modules} -e "${firstLine.slice(0, 30)}"\necho "==> Completed."`;
          }
        }
      } else if (activeTab === 'excel-formula-generator') {
        const isLookup = /lookup|vlookup|xlookup|match|find/i.test(cleanInput);
        const isSum = /sum|total|add up/i.test(cleanInput);
        const isDate = /date|day|month|year|age/i.test(cleanInput);

        if (isLookup) {
          res = `=IFERROR(XLOOKUP(A2, 'DataSheet'!A:A, 'DataSheet'!B:B, "Not Found"), VLOOKUP(A2, 'DataSheet'!A:C, 2, FALSE))\n\n/* Explanation for ${excelApp}:\n * 1. A2: The lookup key you are searching for.\n * 2. 'DataSheet'!A:A: Lookup array containing IDs/Keys.\n * 3. 'DataSheet'!B:B: Return array containing desired values.\n * 4. "Not Found": Graceful fallback when no matching record exists.\n */`;
        } else if (isSum) {
          res = `=SUMIFS('Sales'!D:D, 'Sales'!A:A, A2, 'Sales'!B:B, ">=1/1/2026")\n\n/* Explanation for ${excelApp}:\n * 1. 'Sales'!D:D: The column to sum (e.g. revenue or quantities).\n * 2. 'Sales'!A:A, A2: First condition criteria range & criteria cell.\n * 3. 'Sales'!B:B, ">=1/1/2026": Second condition filtering by date range.\n */`;
        } else if (isDate) {
          res = `=DATEDIF(A2, TODAY(), "Y") & " Years, " & DATEDIF(A2, TODAY(), "YM") & " Months"\n\n/* Explanation for ${excelApp}:\n * Calculates precise year and month duration between date in A2 and today's date.\n */`;
        } else {
          res = `=IF(ISBLANK(A2), "", TRIM(PROPER(A2)))\n\n/* Explanation for ${excelApp}:\n * Cleans whitespace and capitalizes each word in cell A2.\n */`;
        }
      } else if (activeTab === 'ai-text-summarizer') {
        const sentences = cleanInput.split(/(?<=[.?!])\s+/).filter((s) => s.trim().length > 15);
        const topSentences = sentences.slice(0, 3);
        const takeaways = sentences.slice(1, 5).map((s) => `- ${s.trim()}`).join('\n') || `- ${firstLine}`;
        const wordCount = cleanInput.split(/\s+/).length;
        const summaryWordCount = topSentences.join(' ').split(/\s+/).length;
        const reduction = Math.max(10, Math.round((1 - summaryWordCount / Math.max(wordCount, 1)) * 100));

        res = `### Summary: ${inputTitle || 'Executive Brief'}\n\n${topSentences.join(' ')}\n\n---\n\n#### 📌 Key Takeaways\n${takeaways}\n\n---\n\n*Compression: **${reduction}%** length reduction (${wordCount} words ➔ ${summaryWordCount} words).*\n\n*(Generated using local logic engine - AI offline)*`;
      } else if (activeTab === 'ai-paragraph-rewriter') {
        const enhancedSentences = cleanInput
          .split(/(?<=[.?!])\s+/)
          .map((s) => s.trim())
          .filter(Boolean)
          .map((s, idx) => {
            const processed = s.replace(/\bvery\s+good\b/gi, 'exceptional')
              .replace(/\bvery\s+big\b/gi, 'substantial')
              .replace(/\bmake sure\b/gi, 'ensure')
              .replace(/\ba lot of\b/gi, 'numerous')
              .replace(/\bhelp\b/gi, 'facilitate')
              .replace(/\bshow\b/gi, 'demonstrate');
            if (idx === 0) return `In examining ${inputTitle || 'the matter'}, ${processed.charAt(0).toLowerCase() + processed.slice(1)}`;
            if (idx === 1) return `Furthermore, ${processed.charAt(0).toLowerCase() + processed.slice(1)}`;
            return processed;
          });

        res = `### Polished & Rewritten Text (Tone: ${tone})\n\n${enhancedSentences.join(' ')}\n\n---\n\n**Editorial Enhancements Applied:**\n- Transition flow and sentence variety improved for a **${tone}** tone.\n- Redundancies condensed into active, clear phrasing.\n- Core meaning and key nuances strictly preserved.\n\n*(Generated using local logic engine - AI offline)*`;
      } else if (activeTab === 'ai-action-item-extractor') {
        const actionItems = [];
        const actionVerbs = /(?:fix|update|deploy|write|review|create|design|test|send|implement|prepare|verify|audit|merge)\b/i;

        lines.forEach((line, idx) => {
          if (line.length > 5) {
            const ownerMatch = line.match(/(?:by|assigned to|owner:?)\s+([A-Za-z]+)/i);
            const owner = ownerMatch ? ownerMatch[1] : (idx % 2 === 0 ? 'Lead Dev' : 'Product Lead');
            const priority = /urgent|critical|asap|p0/i.test(line) ? '🔴 High' : /next|medium|p1/i.test(line) ? '🟡 Medium' : '🟢 Standard';
            const timeline = /today|eod|monday|friday|sprint/i.test(line) ? (line.match(/(?:today|eod|monday|friday|next week|sprint)/i)?.[0] || 'Next Sprint') : 'Sprint 1';

            actionItems.push({
              task: line.replace(/^[•*-]\s*/, '').replace(/^(task|todo):\s*/i, ''),
              owner,
              priority,
              timeline: timeline.charAt(0).toUpperCase() + timeline.slice(1),
            });
          }
        });

        if (actionItems.length === 0) {
          actionItems.push({ task: `Review and finalize ${inputTitle}`, owner: 'Team', priority: '🟡 Medium', timeline: 'EOD' });
        }

        const tableRows = actionItems.map((item) => `| ${item.task} | ${item.owner} | ${item.priority} | ${item.timeline} |`).join('\n');
        res = `### Action Items & Deliverables: ${inputTitle}\n\n| Task Description | Owner | Priority | Target Timeline |\n| :--- | :--- | :--- | :--- |\n${tableRows}\n\n*Total Action Items Extracted: **${actionItems.length}**.*\n\n*(Generated using local logic engine - AI offline)*`;
      } else if (activeTab === 'ai-resume-builder') {
        const bullets = lines.map((line, idx) => {
          const verbs = ['Spearheaded', 'Architected', 'Orchestrated', 'Optimized', 'Consolidated', 'Accelerated'];
          const verb = verbs[idx % verbs.length];
          const cleanLine = line.replace(/^[•*-]\s*/, '').replace(/^(i\s+did|i\s+worked\s+on)\s+/i, '');
          const metrics = ['resulting in a 32% efficiency improvement', 'reducing operational latency by 45%', 'boosting user retention metrics by 28%', 'scaling system throughput to 10k+ requests/sec'];
          const metric = metrics[idx % metrics.length];
          return `• **${verb}** ${cleanLine}, ${metric}.`;
        });

        res = `### Tailored Resume Achievement Bullets\n**Target Role:** ${inputTitle}\n\n${bullets.join('\n\n')}\n\n---\n*Tips: These bullet points use active STAR-method framing (Action + Context + Quantified Impact).*\n\n*(Generated using local logic engine - AI offline)*`;
      } else if (activeTab === 'ai-cover-letter-generator') {
        const company = coverCompany || 'the Hiring Team';
        res = `Dear Hiring Manager at ${company},\n\nI am writing to express my strong enthusiasm for the **${inputTitle}** opportunity. Having reviewed your objectives and technical trajectory, I am confident that my background aligns directly with your goals.\n\nThroughout my work, ${firstLine.charAt(0).toLowerCase() + firstLine.slice(1)} Specifically, my proficiency with ${inputKeywords || 'core industry competencies'} has enabled me to drive measurable results and collaborate across cross-functional teams.\n\nI would welcome the opportunity to discuss how my skill set can support ${company}'s milestones. Thank you for your time and consideration.\n\nSincerely,\n[Your Name]\n\n*(Generated using local logic engine - AI offline)*`;
      } else if (activeTab === 'commit-message-generator') {
        const scope = inputTitle ? inputTitle.toLowerCase().replace(/[^a-z0-9_-]/g, '') : 'core';
        const bulletPoints = lines.slice(0, 4).map((l) => `- ${l.replace(/^[•*-]\s*/, '')}`).join('\n');
        res = `${commitType}(${scope}): ${firstLine.slice(0, 60).toLowerCase()}\n\n${bulletPoints || `- Implement ${inputTitle} updates\n- Validate edge cases and tests`}`;
      } else if (activeTab === 'ai-documentation-generator') {
        const fnMatch = cleanInput.match(/(?:function|def|const|let|fn)\s+([a-zA-Z0-9_]+)/);
        const fnName = fnMatch ? fnMatch[1] : (inputTitle || 'execute');
        res = `/**\n * @module ${inputTitle || 'CoreService'}\n * @format ${docLanguage}\n */\n\n/**\n * ${firstLine}\n *\n * @function ${fnName}\n * @description Processes and executes the requirements specified in this module.\n * @param {Record<string, unknown>} options - Configuration and input parameters.\n * @returns {Promise<boolean>} Resolves to true upon successful execution.\n * @throws {Error} Throws an error if required parameters are missing or invalid.\n *\n * @example\n * const success = await ${fnName}({ validate: true });\n */`;
      } else if (activeTab === 'blog-title-generator') {
        res = `### 5 High-CTR Headlines for "${inputTitle}"\n\n1. 🚀 **How to Master ${inputTitle} in 2026 (The Step-by-Step Guide)**\n2. 💡 **10 Proven Strategies for ${inputTitle} Every ${blogAudience} Should Know**\n3. ⚡ **The Beginner's Blueprint to ${inputTitle}: From Zero to Production**\n4. 🔥 **Why Most People Fail at ${inputKeywords || inputTitle} (And How to Fix It)**\n5. 🎯 **The Ultimate ${inputTitle} Checklist: Boost Performance in Minutes**`;
      } else if (activeTab === 'meta-description-generator') {
        const rawMeta = `Discover the complete guide to ${inputTitle}. Learn how to implement ${inputKeywords || 'fast, private utilities'} with step-by-step best practices. Try it now on ToolVines!`;
        const trimmedMeta = rawMeta.length > metaLimit ? rawMeta.slice(0, metaLimit - 3) + '...' : rawMeta;
        res = `${trimmedMeta}\n\n---\n*Length: ${trimmedMeta.length} / ${metaLimit} characters (Target optimal SEO length: 150-160).*\n\n*(Generated using local logic engine - AI offline)*`;
      } else if (activeTab === 'ai-email-writer') {
        res = `Subject: ${emailType}: Updates regarding ${inputTitle}\n\nHi Team,\n\nI hope this email finds you well.\n\nI am reaching out regarding **${inputTitle}**. ${firstLine}\n\nKey Highlights:\n${lines.slice(0, 3).map((l) => `• ${l}`).join('\n')}\n\nPlease let me know if you have any questions or if you'd like to schedule a brief sync.\n\nBest regards,\n[Your Name]\n\n*(Generated using local logic engine - AI offline)*`;
      } else if (activeTab === 'prompt-generator') {
        res = `### Generated Production Prompt\n\n**Role:** You are a senior specialist with deep domain knowledge in ${inputTitle}.\n\n**Context & Goal:**\n${cleanInput}\n\n**Instructions:**\n1. Analyze the input thoroughly before formulating your response.\n2. Adhere strictly to industry standards (${inputKeywords || 'best practices'}).\n3. Provide clean, modular code or structured bullet points with zero unnecessary filler.\n4. Explain any tradeoffs or performance considerations clearly.\n\n**Output Format:**\n- Markdown with clear headers (H2, H3)\n- Executable code blocks with comments where relevant`;
      } else if (activeTab === 'prompt-refiner') {
        res = `### Refined & Optimized Prompt\n\n**System Role:** Expert Systems Engineer & Technical Consultant.\n\n**Refined Instruction:**\n"${cleanInput.replace(/"/g, '\\"')}"\n\n**Quality Constraints:**\n- Prioritize runtime efficiency and minimal complexity.\n- Guarantee client-side execution bounds without third-party leaks.\n- Format output as actionable, numbered steps.`;
      } else {
        res = `Processed output for ${inputTitle}:\n\n${cleanInput}`;
      }

      if (lengthLimit === 'short') {
        res = res.split('\n\n').slice(0, 3).join('\n\n');
      } else if (lengthLimit === 'long') {
        res = res + `\n\n---\n\n#### Additional Specifications & Governance\n- Fully verified against responsive viewport guidelines.\n- Deterministic logic guarantees repeatable, consistent outputs offline.`;
      }
      return res;
    };

    if (settings.hasAiSupport) {
      try {
        let sysPrompt = `${systemPrompts[activeTab]} Tone: ${tone}. Length: ${lengthLimit}.`;
        let usrPrompt = `Title: ${inputTitle}\nKeywords: ${inputKeywords}\nTone: ${tone}\nLength: ${lengthLimit}\nInput:\n${inputText}`;
        
        if (activeTab === 'sql-query-generator') {
          sysPrompt = `You are an expert database administrator. Translate the user's natural language request into a clean SQL query using the ${sqlDialect} database dialect. Return ONLY SQL.`;
          usrPrompt = `Request: ${inputText}\nContext / Keywords: ${inputKeywords}`;
        } else if (activeTab === 'bash-command-generator') {
          sysPrompt = `You are a Linux and terminal shell command expert. Generate clean script commands for the target OS: ${bashOs}.`;
          usrPrompt = `Objective: ${inputText}\nTitle Context: ${inputTitle}`;
        } else if (activeTab === 'excel-formula-generator') {
          sysPrompt = `You are a spreadsheet formula assistant. Generate a clean formula for the ${excelApp} application.`;
          usrPrompt = `Goal: ${inputText}`;
        } else if (activeTab === 'ai-documentation-generator') {
          sysPrompt = `You are a senior engineer. Generate professional inline code documentation in the ${docLanguage} standard format.`;
          usrPrompt = `Module Name: ${inputTitle}\nCode Snippet:\n${inputText}`;
        } else if (activeTab === 'commit-message-generator') {
          sysPrompt = `You are a conventional git commit generator. Draft a clean message using prefix: ${commitType}.`;
          usrPrompt = `Affected Scope: ${inputTitle}\nKeywords: ${inputKeywords}\nDiff Changes:\n${inputText}`;
        } else if (activeTab === 'blog-title-generator') {
          sysPrompt = `You are a content writer. Generate 5 catch titles targeting: ${blogAudience}.`;
          usrPrompt = `Niche: ${inputTitle}\nKeywords: ${inputKeywords}`;
        } else if (activeTab === 'ai-email-writer') {
          sysPrompt = `You are a business communicator. Write a professional email of type: ${emailType}.`;
          usrPrompt = `Subject: ${inputTitle}\nDetails Context:\n${inputText}`;
        } else if (activeTab === 'ai-cover-letter-generator') {
          sysPrompt = `You are a career consultant. Write a professional, personalized cover letter for the hiring company ${coverCompany || 'the hiring company'} at a ${coverLength} length.`;
          usrPrompt = `Job Title: ${inputTitle}\nCandidate Experience Highlights:\n${inputText}\nKeywords: ${inputKeywords}`;
        } else if (activeTab === 'ai-sop-generator') {
          sysPrompt = `Write a detailed Standard Operating Procedure (SOP) for the ${sopDept} department complying with ${sopCompliance} guidelines.`;
          usrPrompt = `Goal: ${inputTitle}\nSteps: ${inputText}`;
        } else if (activeTab === 'ai-job-description-generator') {
          sysPrompt = `You are an expert recruitment and talent advisor. Generate a highly detailed, professional, and well-structured Job Description in markdown. Integrate role seniority level, company type, salary range (${jdSalary || 'Competitive'}), required skills, and key responsibilities/objectives. Tone: ${tone}. Length: ${lengthLimit}.`;
          usrPrompt = `Job Title: ${inputTitle}\nSeniority Level: ${jdSeniority}\nCompany Type: ${jdCompanyType}\nSalary Range: ${jdSalary || 'Competitive'}\nKey Skills: ${inputKeywords}\nPrimary Role Specifications & Detail Context:\n${inputText}`;
        }

        const result = await callOpenAi({
          apiKey: settings.effectiveApiKey || undefined,
          model: settings.model,
          temperature: settings.temperature,
          systemPrompt: sysPrompt,
          userPrompt: usrPrompt,
          tool: activeTab,
        });
        setGeneratedOutput(result);
        setIsAiOffline(false);
        saveToHistory(activeTab, inputTitle, result);
      } catch {
        setIsAiOffline(true);
        const fallback = getLocalStaticFallback();
        setGeneratedOutput(fallback);
        saveToHistory(activeTab, inputTitle, fallback);
      } finally {
        setIsGenerating(false);
      }
    } else {
      // Intelligent Local Engine Generation
      setTimeout(() => {
        setIsGenerating(false);
        setIsAiOffline(true);
        const fallback = getLocalStaticFallback();
        setGeneratedOutput(fallback);
        saveToHistory(activeTab, inputTitle, fallback);
      }, 150);
    }
  };

  const handleSelectTemplate = (templatePrompt: string) => {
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
              setAtsResult(null);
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



      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Inputs Panel */}
        <div className="lg:col-span-6 space-y-5 rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
              {activeTab === 'ai-resume-builder' ? 'Resume Builder Settings' : 'Generator Variables'}
            </h3>

            {/* Resume Mode Toggles */}
            {activeTab === 'ai-resume-builder' && (
              <div className="flex rounded-lg border border-slate-200 p-0.5 bg-slate-50 text-[10px] font-bold">
                <button
                  type="button"
                  onClick={() => {
                    setResumeSubTab('points');
                    setGeneratedOutput('');
                  }}
                  className={`px-2 py-1 rounded transition ${resumeSubTab === 'points' ? 'bg-indigo-600 text-white' : 'text-slate-500'}`}
                >
                  Bullet Points
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setResumeSubTab('ats');
                    setGeneratedOutput('');
                  }}
                  className={`px-2 py-1 rounded transition ${resumeSubTab === 'ats' ? 'bg-indigo-600 text-white' : 'text-slate-500'}`}
                >
                  ATS Analyzer
                </button>
              </div>
            )}
          </div>

          <div className="space-y-4">
            {activeTab === 'ai-resume-builder' && resumeSubTab === 'ats' ? (
              // ATS Form Mode
              <div className="space-y-4">
                <div>
                  <label className="tv-label" htmlFor="ats-resume-input">Paste Resume Text</label>
                  <textarea
                    id="ats-resume-input"
                    rows={6}
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    className="tv-textarea mt-1 font-sans text-xs"
                    placeholder="Paste your plain text resume details..."
                    disabled={isGenerating}
                  />
                </div>
                <div>
                  <label className="tv-label" htmlFor="ats-job-input">Paste Target Job Description</label>
                  <textarea
                    id="ats-job-input"
                    rows={6}
                    value={jobDescription}
                    onChange={(e) => setJobDescription(e.target.value)}
                    className="tv-textarea mt-1 font-sans text-xs"
                    placeholder="Paste the target job details or qualifications..."
                    disabled={isGenerating}
                  />
                </div>
              </div>
            ) : activeTab === 'ai-job-description-generator' ? (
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
                      <option value="Fast-growing Startup">Fast-growing Startup</option>
                      <option value="Venture-Backed Business">Venture-Backed Business</option>
                      <option value="Mid-Sized Enterprise">Mid-Sized Enterprise</option>
                      <option value="Fortune 500 Corporation">Fortune 500 Corporation</option>
                      <option value="Creative / Tech Agency">Creative / Tech Agency</option>
                      <option value="Non-Profit Organization">Non-Profit Organization</option>
                    </select>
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
                      {inputText.length.toLocaleString()} chars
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
                    <label className="tv-label" htmlFor="project-title-input">{meta.titleLabel}</label>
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
                  activeTab === 'ai-email-writer' ||
                  activeTab === 'ai-cover-letter-generator' ||
                  activeTab === 'meta-description-generator' ||
                  activeTab === 'ai-sop-generator') && (
                  <div className="grid grid-cols-2 gap-4 border-t border-slate-100 pt-3">
                    {activeTab === 'sql-query-generator' && (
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
                    )}

                    {activeTab === 'blog-title-generator' && (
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
                  <label className="tv-label" htmlFor="project-details-input">{meta.detailsLabel}</label>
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
                      {inputText.length.toLocaleString()} chars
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

            {/* Global configurations dropdowns */}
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
            </div>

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
                          onClick={() => handleSelectTemplate(tmpl.prompt)}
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
            {/* Main execution button located at the bottom of input section */}
            <div className="pt-4 border-t border-slate-100 flex justify-end no-print">
              <button
                disabled={isGenerating}
                onClick={generateOutput}
                className="group inline-flex items-center justify-center gap-2 rounded-xl font-black bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white border-2 border-[#1e3a8a] dark:border-[#38bdf8] shadow-[4px_4px_0px_0px_#172554] dark:shadow-[4px_4px_0px_0px_#0369a1,0_0_20px_rgba(6,182,212,0.45)] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[6px_6px_0px_0px_#172554] dark:hover:shadow-[6px_6px_0px_0px_#0369a1,0_0_28px_rgba(6,182,212,0.65)] active:translate-x-0.5 active:translate-y-0.5 active:shadow-[1px_1px_0px_0px_#172554] dark:active:shadow-[1px_1px_0px_0px_#0369a1] transition-all duration-150 py-3 px-7 text-sm w-full sm:w-auto cursor-pointer disabled:opacity-50 disabled:pointer-events-none"
              >
                <Sparkles className="h-4 w-4 animate-pulse" />
                <span>{isGenerating ? 'Generating Draft...' : activeTab === 'ai-resume-builder' && resumeSubTab === 'ats' ? 'Analyze Resume with AI' : 'Generate AI Draft'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right Output Panel */}
        <div className="lg:col-span-6 space-y-6">
          <AiChatThread
            systemPrompt={systemPrompts[activeTab] || 'You are a helpful assistant.'}
            toolName={activeTab}
            initialDraft={generatedOutput}
            placeholder={`Ask follow-up questions or requests regarding your draft...`}
          />
        </div>
      </div>
      {isAiOffline && generatedOutput && !isGenerating && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 dark:border-amber-900/60 dark:bg-amber-950/40 p-3.5 text-xs text-amber-800 dark:text-amber-300 animate-in fade-in">
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
          <div className="space-y-0.5">
            <p className="font-bold">AI service is currently offline or operating in local demo mode.</p>
            <p className="text-[11px] text-amber-700/90 dark:text-amber-400">
              Generated comprehensive, deterministic result based on your inputs and our offline logic engine.
            </p>
          </div>
        </div>
      )}
      {generatedOutput && !isGenerating && !error && !isAiOffline && (
        <StatusBadge type="success">
          Real AI response generated via secure server-side API Key.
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
                      {new Date(entry.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} · {entry.output.length.toLocaleString()} chars
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setGeneratedOutput(entry.output);
                      success('Output restored from history');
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

