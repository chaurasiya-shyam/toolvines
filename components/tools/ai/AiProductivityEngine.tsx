'use client';

import { useState, useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';
import { callOpenAi } from '@/lib/ai-service';
import type { ToolRendererProps } from '@/components/tools/registry-types';
import { useAiSettings } from '@/hooks/useAiSettings';
import AiSettingsPanel from '@/components/tools/ai/AiSettingsPanel';
import { useToast } from '@/lib/hooks/useToast';
import { FileText, Award, CheckCircle2, AlertTriangle, Sparkles, Copy } from 'lucide-react';

type AiTab =
  | 'readme-generator' | 'user-story-generator' | 'sql-query-generator'
  | 'bash-command-generator' | 'excel-formula-generator' | 'meta-description-generator' | 'blog-title-generator'
  | 'email-generator' | 'meeting-notes-summarizer' | 'prompt-generator' | 'prompt-refiner'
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
  'email-generator': 'You are a professional business writer. Draft a polished, structured email based on the user\'s topic and details.',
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
  'email-generator': {
    titleLabel: 'Email Subject',
    titlePlaceholder: 'e.g. Project Delivery Update',
    detailsLabel: 'Key Points / Call to Action',
    detailsPlaceholder: 'e.g. Let the client know that Sprint 4 is complete. Request a review meeting on Tuesday morning at 10 AM.',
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
    detailsPlaceholder: 'e.g. John: We need to ship the SEO crawler by next Friday. Sarah: I will finish the metadata schemas by Wednesday...',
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
};

const TAB_CATEGORIES: Record<AiTab, 'dev' | 'writing' | 'business'> = {
  'readme-generator': 'dev',
  'sql-query-generator': 'dev',
  'bash-command-generator': 'dev',
  'excel-formula-generator': 'dev',
  'ai-documentation-generator': 'dev',
  'meta-description-generator': 'writing',
  'blog-title-generator': 'writing',
  'email-generator': 'writing',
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
        ['meta-description-generator', '🏷️ Meta Desc'],
        ['blog-title-generator', '📰 Blog Headline'],
        ['email-generator', '✉️ Business Email'],
        ['meeting-notes-summarizer', '📝 Notes Summary'],
        ['prompt-generator', '🧠 Prompt Pro'],
        ['prompt-refiner', '🎛️ Refine Prompt'],
        ['ai-email-writer', '✍️ Smart Email'],
        ['ai-resume-builder', '💼 Resume Builder'],
        ['ai-cover-letter-generator', '✉️ Cover Letter'],
        ['ai-action-item-extractor', '📋 Action Tasks'],
        ['ai-job-description-generator', '🏢 Job Post'],
        ['ai-sop-generator', '📚 SOP Template'],
        ['ai-documentation-generator', '📄 Code Doc'],
      ] as const
    ).filter(([tab]) => selectedCategory === 'all' || TAB_CATEGORIES[tab] === selectedCategory);
  }, [selectedCategory]);

  const pageSize = 9;

  const [prevActiveTab, setPrevActiveTab] = useState<AiTab>(activeTab);
  const [prevCategory, setPrevCategory] = useState(selectedCategory);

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
    const start = (tabPage - 1) * pageSize;
    return filteredTabs.slice(start, start + pageSize);
  }, [filteredTabs, tabPage]);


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
  }

  const settings = useAiSettings();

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
        }, 1000);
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
        res = `SELECT * FROM users\nWHERE status = 'active'\n  AND validation_date >= NOW() - INTERVAL '30 days'\nORDER BY created_at DESC;`;
      } else if (activeTab === 'bash-command-generator') {
        res = `#!/bin/bash\n# Automation command for: ${inputText}\necho "Initializing deployment tasks..."\nfind . -name "*.log" -type f -delete\nnpm run build`;
      } else if (activeTab === 'excel-formula-generator') {
        res = `=IFERROR(VLOOKUP(A2, B2:D100, 3, FALSE), "No Records Match")`;
      } else if (activeTab === 'meta-description-generator') {
        res = `Discover the optimized ${inputTitle} tool. Learn how to parse ${inputKeywords} easily in your browser with zero latency. Try it now!`;
      } else if (activeTab === 'blog-title-generator') {
        res = `1. 10 Mistakes to Avoid When Working With ${inputTitle}\n2. The Ultimate Guide to Formatting ${inputKeywords} Effectively\n3. Boost Productivity: How ${inputTitle} Saves Hours of Coding`;
      } else if (activeTab === 'email-generator' || activeTab === 'ai-email-writer') {
        res = `Subject: Quick updates on: ${inputTitle}\n\nHi Team,\n\nHope this is helpful. I wanted to share some details on: ${inputText}.\n\nKeywords checked: ${inputKeywords}.\n\nBest regards,\n[Your Name]`;
      } else if (activeTab === 'meeting-notes-summarizer') {
        res = `## Meeting Summary: ${inputTitle}\n\n- **Objective**: Discuss optimization of validation callbacks.\n- **Decisions**: Implement client-side rule validation.\n- **Action Items**:\n  - Clean up formatting bugs (Owner: Dev, Due: EOD)`;
      } else if (activeTab === 'prompt-generator') {
        res = `Act as an expert software architect. Draft a clean code structure for the following requirements:\nTopic: ${inputText}\nConstraints:\n- Strictly run client-side\n- Do not use third party library dependencies\n- Format output as clean code blocks`;
      } else if (activeTab === 'prompt-refiner') {
        res = `Role: Senior Developer\nInstructions: Refactor the following script for improved clarity and runtime efficiency:\nInput Code:\n${inputText}\nTarget Guidelines:\n- Keep complexity minimal\n- Avoid code redundancy`;
      } else if (activeTab === 'ai-resume-builder') {
        res = `- Refactored the core login module for ${inputTitle}, boosting validation speeds by 25%.\n- Authored 20+ automated unit test files ensuring full test coverage code bounds.\n- Consolidated 11 frontend React engines, optimizing client footprint.`;
      } else if (activeTab === 'ai-cover-letter-generator') {
        res = `Dear Hiring Manager,\n\nI am writing to apply for the Engineer position. I was excited to learn about your goals in ${inputTitle}. My background in optimizing ${inputKeywords} matches the qualifications you are looking for.\n\nThank you for your time.`;
      } else if (activeTab === 'ai-action-item-extractor') {
        res = `| Task Description | Assigned Owner | Priority | Target Timeline |\n| --- | --- | --- | --- |\n| Optimize validation callbacks | Dev Team | High | Next Sprint |\n| Write unit tests for calculators | QA Lead | Medium | EOD |`;
      } else if (activeTab === 'ai-job-description-generator') {
        res = `## Job Description: ${jdSeniority} ${inputTitle}\n\n`;
        res += `**Company Environment**: ${jdCompanyType}\n`;
        res += `**Target Profile Keywords**: ${inputKeywords}\n\n`;
        res += `### About the Opportunity\nWe are looking to hire a talented, highly motivated ${jdSeniority} ${inputTitle} on a full-time basis to join our team. In this role, you will help design and scale high-fidelity user experiences and maintain code bounds within our ${jdCompanyType}.\n\n`;
        res += `### Core Responsibilities & Impact\n- Lead design and implementation of customer-facing components.\n- Write clear, maintainable code incorporating technical specifications: ${inputText}.\n- Drive standard code reviews, ensuring visual aesthetics and SEO audits parameters.\n\n`;
        res += `### Required Skills & Qualifications\n- Professional competency with: ${inputKeywords}.\n- Strong analytical capacity and experience solving complex edge cases.\n- Demonstrated team player within ${jdCompanyType} dynamics.\n\n`;
        res += `### Benefits & Perks\n- Competitive salary package.\n- Flexible work-from-home options.\n- Health benefits, retirement contributions, and personal development budgets.`;
      } else if (activeTab === 'ai-sop-generator') {
        res = `# Standard Operating Procedure: ${inputTitle}\n\n## 1. Objective\nOutline rules to safely execute validation checks.\n\n## 2. Steps\n1. Receive inputs payload.\n2. Trigger local sanitization checks.\n3. Log outputs coordinates.`;
      } else if (activeTab === 'ai-documentation-generator') {
        res = `/**\n * @function validateInputs\n * @description Analyzes input parameters for validation compliance.\n * @param {string} payload - Raw input text coordinates.\n * @returns {boolean} True if syntax complies with rules.\n */`;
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
        
        if (activeTab === 'ai-job-description-generator') {
          sysPrompt = `You are an expert recruitment and talent advisor. Generate a highly detailed, professional, and well-structured Job Description in markdown. Integrate role seniority level, company type, required skills, and key responsibilities/objectives. Tone: ${tone}. Length: ${lengthLimit}.`;
          usrPrompt = `Job Title: ${inputTitle}\nSeniority Level: ${jdSeniority}\nCompany Type: ${jdCompanyType}\nKey Skills: ${inputKeywords}\nPrimary Role Specifications & Detail Context:\n${inputText}`;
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
      } catch (err: any) {
        setGeneratedOutput(getLocalStaticFallback());
        setError(`AI generation failed (${err?.message || 'network connection'}). Displaying local static template fallback.`);
      } finally {
        setIsGenerating(false);
      }
    } else {
      // Offline fallback mock
      setTimeout(() => {
        setIsGenerating(false);
        setGeneratedOutput(getLocalStaticFallback());
      }, 1000);
    }
  };

  const handleSelectTemplate = (templatePrompt: string) => {
    setInputText(templatePrompt);
    setInputTitle('Custom AI Prompt Template');
    setInputKeywords('prompt, engineering, template');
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

      {/* Pagination Controls */}
      {filteredTabs.length > pageSize && (
        <div className="flex justify-center items-center gap-4 mt-1 no-print">
          <button
            type="button"
            disabled={tabPage === 1}
            onClick={() => setTabPage(1)}
            className={`px-3 py-1.5 text-xs font-bold rounded-xl transition-all ${
              tabPage === 1
                ? 'bg-slate-100 text-slate-400 cursor-not-allowed border border-transparent'
                : 'bg-white text-indigo-750 hover:bg-indigo-50 border border-slate-200 hover:border-indigo-200 shadow-xs'
            }`}
          >
            ← Page 1 (Tools 1-9)
          </button>
          <span className="text-xs text-slate-500 font-mono font-bold bg-slate-100/50 px-2.5 py-1 rounded-lg border border-slate-200/30">
            Page {tabPage} / {Math.ceil(filteredTabs.length / pageSize)}
          </span>
          <button
            type="button"
            disabled={tabPage === Math.ceil(filteredTabs.length / pageSize)}
            onClick={() => setTabPage(Math.ceil(filteredTabs.length / pageSize))}
            className={`px-3 py-1.5 text-xs font-bold rounded-xl transition-all ${
              tabPage === Math.ceil(filteredTabs.length / pageSize)
                ? 'bg-slate-100 text-slate-400 cursor-not-allowed border border-transparent'
                : 'bg-white text-indigo-750 hover:bg-indigo-50 border border-slate-200 hover:border-indigo-200 shadow-xs'
            }`}
          >
            Page 2 (Tools 10-18) →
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

                <div className="grid grid-cols-2 gap-4">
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
          <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50/60 to-violet-50/60 p-6 shadow-xs min-h-[350px] flex flex-col justify-between">
            <div>
              <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest block font-sans">
                {activeTab === 'ai-resume-builder' && resumeSubTab === 'ats' ? 'ATS Feedback Report' : 'Generated Output'}
              </span>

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
                      <div className="relative flex items-center justify-center h-16 w-16 shrink-0 rounded-full bg-slate-50 border-4 border-indigo-500">
                        <span className="text-lg font-black text-indigo-700 font-mono">{atsResult.score}%</span>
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
        </div>
      </div>
      {generatedOutput && !isGenerating && !error && (
        <StatusBadge type={settings.hasAiSupport ? 'success' : 'info'}>
          {settings.hasAiSupport
            ? `Real AI response generated via ${settings.apiKey ? 'your client-side API Key' : 'secure server-side API Key'}.`
            : 'AI-style output generated locally for demo workflow.'}
        </StatusBadge>
      )}
    </div>
  );
}
