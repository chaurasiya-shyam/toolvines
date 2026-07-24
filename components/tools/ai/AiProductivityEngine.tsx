'use client';

import { useState, useMemo, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';
import { callOpenAi } from '@/lib/ai-service';
import type { ToolRendererProps } from '@/components/tools/registry-types';
import { useAiSettings } from '@/hooks/useAiSettings';
import AiSettingsPanel from '@/components/tools/ai/AiSettingsPanel';
import { useToast } from '@/lib/hooks/useToast';
import { FileText, Award, CheckCircle2, AlertTriangle, Sparkles, Copy, Download, Eye, Code2, History, RotateCcw, MessageSquare } from 'lucide-react';
import AiChatThread from '@/components/tools/ai/AiChatThread';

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
  const [showChat, setShowChat] = useState<boolean>(false);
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
    setShowChat(false);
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
          setError(err?.message || 'AI ATS analysis failed.');
        } finally {
          setIsGenerating(false);
        }
      } else {
        // Offline simulation
        setTimeout(() => {
          setIsGenerating(false);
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
      if (activeTab === 'readme-generator') {
        res = `# ${inputTitle}\n\n${inputText}\n\n## Features\n- Fast clientside processing\n- Premium UI aesthetics\n- Optimized keywords: ${inputKeywords}\n\n## Tech Stack\n- React / Next.js\n- Tailwind CSS`;
      } else if (activeTab === 'user-story-generator') {
        res = `As a registered user,\nI want to log in using the validation module,\nSo that I can access secure dashboard states.\n\nAcceptance Criteria:\n1. Given validation is successful, then route to home page.\n2. Given incorrect parameters, then display error label.`;
      } else if (activeTab === 'sql-query-generator') {
        res = `-- SQL Dialect: ${sqlDialect}\nSELECT * FROM users\nWHERE status = 'active'\n  AND validation_date >= NOW() - INTERVAL '30 days'\nORDER BY created_at DESC;`;
      } else if (activeTab === 'bash-command-generator') {
        res = `# Target OS: ${bashOs}\n# Automation command for: ${inputText}\necho "Initializing tasks..."\n`;
        if (bashOs === 'Windows PowerShell') {
          res += `Get-ChildItem -Path . -Filter *.log -Recurse | Remove-Item`;
        } else {
          res += `find . -name "*.log" -type f -delete`;
        }
      } else if (activeTab === 'excel-formula-generator') {
        res = `=IFERROR(VLOOKUP(A2, B2:D100, 3, FALSE), "No Records Match")\n# Styled for ${excelApp}`;
      } else if (activeTab === 'meta-description-generator') {
        res = `Discover the optimized ${inputTitle} tool. Learn how to parse ${inputKeywords} easily in your browser with zero latency. Try it now!`;
        if (res.length > metaLimit) {
          res = res.slice(0, metaLimit - 3) + '...';
        }
      } else if (activeTab === 'blog-title-generator') {
        res = `1. 10 Mistakes to Avoid When Working With ${inputTitle} (For ${blogAudience})\n2. The Ultimate Guide to Formatting ${inputKeywords} Effectively\n3. Boost Productivity: How ${inputTitle} Saves Hours of Coding`;
      } else if (activeTab === 'ai-email-writer') {
        res = `Subject: Quick updates on: ${inputTitle} [Type: ${emailType}]\n\nHi Team,\n\nHope this is helpful. I wanted to share some details on: ${inputText}.\n\nKeywords checked: ${inputKeywords}.\n\nBest regards,\n[Your Name]`;
      } else if (activeTab === 'commit-message-generator') {
        res = `${commitType}(${inputTitle || 'scope'}): optimize processing logic\n\n- Refactored inputs verification logic\n- Cleaned up error boundaries inside auth callbacks\n- Improved loading state performance`;
      } else if (activeTab === 'meeting-notes-summarizer') {
        res = `## Meeting Summary: ${inputTitle}\n\n- **Objective**: Discuss optimization of validation callbacks.\n- **Decisions**: Implement client-side rule validation.\n- **Action Items**:\n  - Clean up formatting bugs (Owner: Dev, Due: EOD)`;
      } else if (activeTab === 'prompt-generator') {
        res = `Act as an expert software architect. Draft a clean code structure for the following requirements:\nTopic: ${inputText}\nConstraints:\n- Strictly run client-side\n- Do not use third party library dependencies\n- Format output as clean code blocks`;
      } else if (activeTab === 'prompt-refiner') {
        res = `Role: Senior Developer\nInstructions: Refactor the following script for improved clarity and runtime efficiency:\nInput Code:\n${inputText}\nTarget Guidelines:\n- Keep complexity minimal\n- Avoid code redundancy`;
      } else if (activeTab === 'ai-resume-builder') {
        res = `- Refactored the core login module for ${inputTitle}, boosting validation speeds by 25%.\n- Authored 20+ automated unit test files ensuring full test coverage code bounds.\n- Consolidated 11 frontend React engines, optimizing client footprint.`;
      } else if (activeTab === 'ai-cover-letter-generator') {
        res = `Dear Hiring Manager at ${coverCompany || 'the Company'},\n\nI am writing to apply for the ${inputTitle || 'Engineer'} position. I was excited to learn about your goals in my background optimizing ${inputKeywords || 'relevant skills'}.\n\nThank you for your time. [Length Preset: ${coverLength}]\n\nSincerely,\n[Your Name]`;
      } else if (activeTab === 'ai-action-item-extractor') {
        res = `| Task Description | Assigned Owner | Priority | Target Timeline |\n| --- | --- | --- | --- |\n| Optimize validation callbacks | Dev Team | High | Next Sprint |\n| Write unit tests for calculators | QA Lead | Medium | EOD |`;
      } else if (activeTab === 'ai-job-description-generator') {
        res = `## Job Description: ${jdSeniority} ${inputTitle}\n\n`;
        res += `**Company Environment**: ${jdCompanyType}\n`;
        res += `**Salary Range**: ${jdSalary || 'Competitive'}\n`;
        res += `**Target Profile Keywords**: ${inputKeywords}\n\n`;
        res += `### About the Opportunity\nWe are looking to hire a talented, highly motivated ${jdSeniority} ${inputTitle} on a full-time basis to join our team. In this role, you will help design and scale high-fidelity user experiences and maintain code bounds within our ${jdCompanyType}.\n\n`;
        res += `### Core Responsibilities & Impact\n- Lead design and implementation of customer-facing components.\n- Write clear, maintainable code incorporating technical specifications: ${inputText}.\n- Drive standard code reviews, ensuring visual aesthetics and SEO audits parameters.\n\n`;
        res += `### Required Skills & Qualifications\n- Professional competency with: ${inputKeywords}.\n- Strong analytical capacity and experience solving complex edge cases.\n- Demonstrated team player within ${jdCompanyType} dynamics.\n\n`;
        res += `### Benefits & Perks\n- Salary Range: ${jdSalary || 'Competitive'}\n- Flexible work-from-home options.\n- Health benefits, retirement contributions, and personal development budgets.`;
      } else if (activeTab === 'ai-sop-generator') {
        res = `# Standard Operating Procedure: ${inputTitle}\n\n**Department:** ${sopDept}\n**Compliance Target:** ${sopCompliance}\n\n## 1. Objective\nOutline rules to safely execute validation checks.\n\n## 2. Steps\n1. Receive inputs payload.\n2. Trigger local sanitization checks.\n3. Log outputs coordinates.`;
      } else if (activeTab === 'ai-documentation-generator') {
        res = `/**\n * @module ${inputTitle || 'CoreModule'}\n * @format ${docLanguage}\n */\n\n/**\n * @function validateInputs\n * @description Analyzes input parameters for validation compliance.\n * @param {string} payload - Raw input text coordinates.\n * @returns {boolean} True if syntax complies with rules.\n */`;
      } else if (activeTab === 'ai-text-summarizer') {
        res = `**Summary:**\n\n${inputTitle ? `**Topic:** ${inputTitle}\n\n` : ''}The provided content covers several key themes. The core argument centers around the main subject, highlighting important findings and contextual background.\n\n**Key Takeaways:**\n- Main point extracted from the source content\n- Supporting evidence or data reference\n- Conclusions or action-relevant insights`;
      } else if (activeTab === 'ai-paragraph-rewriter') {
        res = `**Rewritten Version:**\n\n${inputTitle ? `**Context:** ${inputTitle}\n\n` : ''}[Improved version of your paragraph with enhanced clarity, better sentence flow, and more precise word choices. The original meaning is preserved while the structure is optimized for readability and professional tone.]`;
      } else {
        res = `Processed AI template output for ${activeTab}.`;
      }
 
      // Apply length simulation shifts
      if (lengthLimit === 'short') {
        res = res.split('\n').slice(0, 3).join('\n') + '\n... [Truncated for Short Length Limit]';
      } else if (lengthLimit === 'long') {
        res = res + `\n\n### Additional Detailed Guidelines\n- Verified styling compatibility under modern grid flex containers.\n- Protected edge variables with null safety parameters.`;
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
        saveToHistory(activeTab, inputTitle, result);
      } catch (err: any) {
        const fallback = getLocalStaticFallback();
        setGeneratedOutput(fallback);
        setError(`AI generation failed (${err?.message || 'network connection'}). Displaying local static template fallback.`);
      } finally {
        setIsGenerating(false);
      }
    } else {
      // Offline fallback mock
      setTimeout(() => {
        setIsGenerating(false);
        const fallback = getLocalStaticFallback();
        setGeneratedOutput(fallback);
        saveToHistory(activeTab, inputTitle, fallback);
      }, 10);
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

      {/* API Settings Panel */}
      <AiSettingsPanel settings={settings} />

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
                className="tv-btn-primary w-full sm:w-auto"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {isGenerating ? 'Analyzing...' : activeTab === 'ai-resume-builder' && resumeSubTab === 'ats' ? 'Analyze Resume' : 'Generate Draft'}
              </button>
            </div>
          </div>
        </div>

        {/* Right Output Panel */}
        <div className="lg:col-span-6 space-y-6">
          <div className="flex rounded-xl bg-slate-100 p-0.5 gap-0.5 no-print shadow-xs border border-slate-200">
            <button
              type="button"
              onClick={() => setShowChat(false)}
              className={`flex-1 py-2 text-xs font-bold rounded-[10px] transition-all flex items-center justify-center gap-1.5 ${
                !showChat ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              <FileText className="h-3.5 w-3.5" />
              Draft Output
            </button>
            <button
              type="button"
              onClick={() => setShowChat(true)}
              className={`flex-1 py-2 text-xs font-bold rounded-[10px] transition-all flex items-center justify-center gap-1.5 ${
                showChat ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              <MessageSquare className="h-3.5 w-3.5" />
              Interactive Chat
            </button>
          </div>

          {showChat ? (
            <AiChatThread
              systemPrompt={systemPrompts[activeTab] || 'You are a helpful assistant.'}
              toolName={activeTab}
              initialDraft={generatedOutput}
              placeholder={`Ask follow-up questions or requests regarding your draft...`}
            />
          ) : (
            <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50/60 to-violet-50/60 p-6 shadow-xs min-h-[350px] flex flex-col justify-between">
            <div>
              {/* Output panel header */}
              <div className="flex items-center justify-between mb-3">
                <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest font-sans">
                  {activeTab === 'ai-resume-builder' && resumeSubTab === 'ats' ? 'ATS Feedback Report' : 'Generated Output'}
                </span>
                <div className="flex items-center gap-1.5">
                  {/* Raw/Preview toggle for markdown tools */}
                  {generatedOutput && MARKDOWN_OUTPUT_TABS.includes(activeTab) && (
                    <div className="flex rounded-lg border border-slate-200 bg-white p-0.5 text-[10px] font-bold no-print">
                      <button
                        type="button"
                        onClick={() => setOutputViewMode('raw')}
                        className={`flex items-center gap-1 px-2 py-1 rounded transition ${outputViewMode === 'raw' ? 'bg-indigo-600 text-white' : 'text-slate-500 hover:text-slate-800'}`}
                        aria-label="Raw text view"
                      >
                        <Code2 className="h-3 w-3" /> Raw
                      </button>
                      <button
                        type="button"
                        onClick={() => setOutputViewMode('preview')}
                        className={`flex items-center gap-1 px-2 py-1 rounded transition ${outputViewMode === 'preview' ? 'bg-indigo-600 text-white' : 'text-slate-500 hover:text-slate-800'}`}
                        aria-label="Markdown preview"
                      >
                        <Eye className="h-3 w-3" /> Preview
                      </button>
                    </div>
                  )}
                  {/* Download buttons */}
                  {generatedOutput && (
                    <div className="flex gap-1 no-print">
                      <button
                        type="button"
                        onClick={() => handleDownload('txt')}
                        className="flex items-center gap-1 px-2 py-1 rounded-lg border border-slate-200 bg-white text-[10px] font-bold text-slate-600 hover:bg-slate-50 transition"
                        aria-label="Download as .txt"
                      >
                        <Download className="h-3 w-3" /> .txt
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDownload('md')}
                        className="flex items-center gap-1 px-2 py-1 rounded-lg border border-slate-200 bg-white text-[10px] font-bold text-slate-600 hover:bg-slate-50 transition"
                        aria-label="Download as .md"
                      >
                        <Download className="h-3 w-3" /> .md
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {isGenerating ? (
                <div className="text-center py-20 space-y-3">
                  <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto" />
                  <p className="text-xs text-slate-500">Writing custom AI content...</p>
                </div>
              ) : error ? (
                <div className="mt-3">
                  <StatusBadge type="error">{error}</StatusBadge>
                </div>
              ) : generatedOutput ? (
                <div className="space-y-4">
                  {/* ATS Summary visual card */}
                  {atsResult && (
                    <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex items-center gap-4 mt-3">
                      <div className="relative flex items-center justify-center h-16 w-16 shrink-0">
                        {/* Circular progress SVG */}
                        <svg className="absolute w-full h-full transform -rotate-90">
                          {/* Background track */}
                          <circle
                            cx="32"
                            cy="32"
                            r="28"
                            strokeWidth="4"
                            stroke="#e2e8f0"
                            fill="transparent"
                          />
                          {/* Animated progress track */}
                          <circle
                            cx="32"
                            cy="32"
                            r="28"
                            strokeWidth="4"
                            stroke={atsResult.score >= 80 ? '#10b981' : atsResult.score >= 50 ? '#f59e0b' : '#f43f5e'}
                            fill="transparent"
                            strokeDasharray={2 * Math.PI * 28}
                            strokeDashoffset={2 * Math.PI * 28 * (1 - atsResult.score / 100)}
                            className="transition-all duration-1000 ease-out"
                            strokeLinecap="round"
                          />
                        </svg>
                        <span className="text-sm font-black text-slate-800 z-10 font-mono">{atsResult.score}%</span>
                      </div>
                      <div>
                        <span className="text-[10px] font-bold text-slate-400 block uppercase">ATS Keyword Match Index</span>
                        <div className="flex gap-2 mt-1.5 text-[10px] font-bold">
                          <span className="text-emerald-600 flex items-center gap-1">
                            <CheckCircle2 className="h-3 w-3" /> {atsResult.matched.length} Matched
                          </span>
                          <span className="text-rose-500 flex items-center gap-1">
                            <AlertTriangle className="h-3 w-3" /> {atsResult.missing.length} Missing
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                  {activeTab === 'ai-resume-builder' && resumeSubTab === 'points' && (
                    <div className="flex gap-2 justify-center no-print mt-3">
                      <button
                        type="button"
                        onClick={() => setResumeViewMode('print')}
                        className={`px-3 py-1 text-xs font-semibold rounded-full border transition ${resumeViewMode === 'print' ? 'bg-indigo-600 border-indigo-600 text-white' : 'bg-white border-slate-300 text-slate-700'}`}
                      >
                        Visual Layout (Print Ready)
                      </button>
                      <button
                        type="button"
                        onClick={() => setResumeViewMode('text')}
                        className={`px-3 py-1 text-xs font-semibold rounded-full border transition ${resumeViewMode === 'text' ? 'bg-indigo-600 border-indigo-600 text-white' : 'bg-white border-slate-300 text-slate-700'}`}
                      >
                        Plain Text
                      </button>
                    </div>
                  )}

                  {activeTab === 'ai-resume-builder' && resumeSubTab === 'points' && resumeViewMode === 'print' ? (
                    <>
                      <style dangerouslySetInnerHTML={{__html: `
                        @media print {
                          body {
                            background: white !important;
                            color: black !important;
                          }
                          header, footer, nav, aside, button, .no-print, div[class*="Selector"], div[class*="Settings"], div[class*="Inputs"] {
                            display: none !important;
                          }
                          #resume-print-area {
                            position: absolute;
                            left: 0;
                            top: 0;
                            width: 100% !important;
                            margin: 0 !important;
                            padding: 2cm !important;
                            box-shadow: none !important;
                            border: none !important;
                            background: white !important;
                          }
                        }
                      `}} />
                      <div id="resume-print-area" className="bg-white border border-slate-200 rounded-xl p-8 shadow-sm text-slate-800 font-serif max-w-2xl mx-auto space-y-6">
                        <div className="text-center space-y-1 border-b pb-4 border-slate-200">
                          <h1 className="text-2xl font-bold uppercase tracking-wide text-slate-900">{inputTitle || 'Your Name'}</h1>
                          <p className="text-sm font-semibold text-slate-600 tracking-wider uppercase">{inputText.split('\n')[0] || 'Professional Title'}</p>
                          <div className="text-xs text-slate-500 flex flex-wrap justify-center gap-x-3 gap-y-1 font-sans">
                            {inputKeywords.split(',').map((k) => k.trim()).filter(Boolean).map((item, idx) => (
                              <span key={idx} className="flex items-center gap-1">
                                {idx > 0 && <span>•</span>}
                                {item}
                              </span>
                            ))}
                          </div>
                        </div>

                        <div className="space-y-3">
                          <h2 className="text-xs font-black uppercase tracking-widest text-indigo-700 border-b border-indigo-100 pb-1 font-sans">Accomplishments & Scope</h2>
                          <ul className="list-disc pl-5 space-y-2 text-xs md:text-sm text-slate-700 leading-relaxed">
                            {generatedOutput.split('\n').map((line) => line.trim().replace(/^[-*•]\s*/, '')).filter(Boolean).map((b, idx) => (
                              <li key={idx} className="pl-1">{b}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </>
                  ) : outputViewMode === 'preview' && MARKDOWN_OUTPUT_TABS.includes(activeTab) ? (
                    <div
                      className="relative rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden mt-3"
                    >
                      <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-4 py-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-500 font-sans">Markdown Preview</span>
                        <CopyBtn value={generatedOutput} />
                      </div>
                      <div
                        className="max-h-[500px] overflow-auto p-5 text-slate-800 bg-white leading-relaxed"
                        dangerouslySetInnerHTML={{ __html: renderMarkdown(generatedOutput) }}
                      />
                    </div>
                  ) : (
                    <div className="relative rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden mt-3">
                      <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-4 py-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 font-sans">
                          Output Report
                        </span>
                        <CopyBtn value={generatedOutput} />
                      </div>
                      <pre className="max-h-[500px] overflow-auto p-4 font-mono text-xs md:text-sm text-slate-800 whitespace-pre-wrap break-words bg-slate-50/50">
                        <code>{generatedOutput}</code>
                      </pre>
                    </div>
                  )}

                  {/* Word & char count */}
                  <div className="flex items-center justify-between text-[10px] text-slate-400 px-1 no-print">
                    <span>
                      {generatedOutput.split(/\s+/).filter(Boolean).length} words · {generatedOutput.length.toLocaleString()} chars
                      {activeTab === 'meta-description-generator' && (
                        <span className={`ml-2 font-bold ${generatedOutput.length > 160 ? 'text-rose-500' : generatedOutput.length > 145 ? 'text-amber-500' : 'text-emerald-500'}`}>
                          {generatedOutput.length > 160 ? '⚠ Over 160 char limit' : generatedOutput.length > 145 ? '⚠ Near 160 char limit' : '✓ Within SEO limit'}
                        </span>
                      )}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-xs text-slate-400 mt-3">
                  Configure inputs and trigger &quot;Generate&quot; to compile custom text template.
                </div>
              )}
            </div>

            {generatedOutput && activeTab === 'ai-resume-builder' && resumeSubTab === 'points' && (
              <div className="mt-5 flex justify-end items-center border-t border-indigo-100/50 pt-4 no-print">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="py-2 px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold shadow-xs transition"
                >
                  Print / Save PDF
                </button>
              </div>
            )}
          </div>
          )}
        </div>
      </div>
      {generatedOutput && !isGenerating && !error && (
        <StatusBadge type={settings.hasAiSupport ? 'success' : 'info'}>
          {settings.hasAiSupport
            ? `Real AI response generated via ${settings.apiKey ? 'your client-side API Key' : 'secure server-side API Key'}.`
            : 'AI-style output generated locally for demo workflow.'}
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

