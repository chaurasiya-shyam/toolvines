import type { Tool } from '@/lib/catalog/types';

export const aiTools: Tool[] = [
  {
    id: 'ai-text-summarizer',
    name: 'AI Text Summarizer',
    description: 'Condense long text into concise summaries for faster reading.',
    fullDescription:
      'Paste long-form content and generate short summaries focused on key points. Ideal for research notes, articles, and meeting recap drafts.',
    categoryId: 'ai-tools',
    category: 'AI Tools',
    family: 'ai',
    icon: '⚡',
    howToSteps: [
      {
        name: 'Choose a summary style and paste text',
        text: 'Select Executive Bullets, Single TL;DR Paragraph, or Key Insights & Risks, then paste the article or notes into Text to Summarize.',
      },
      {
        name: 'Adjust tone and output length',
        text: 'Optionally add a topic title and choose short, medium, or long target length for your audience.',
      },
      {
        name: 'Generate and refine interactively',
        text: 'Click Generate AI Draft to produce your summary, then use follow-up prompts in the assistant panel to shorten or reorganize points.',
      },
    ],
    faq: [
      {
        question: 'How is my text processed and quota counted?',
        answer:
          'Cloud generation routes securely over ToolVines serverless APIs to AWS Bedrock with a daily per-user credit limit (cached repeat prompts are free). If cloud quota is reached or offline, deterministic extractive summarization runs locally.',
      },
      {
        question: 'Can I summarize content using my own OpenAI API key?',
        answer:
          'Yes. Click "Use my own key" in the AI Runtime panel to enter a personal OpenAI key stored solely in your browser.',
      },
    ],
    keywords: [
      'ai summarizer',
      'text summary',
      'article summary',
      'ai text summarizer free',
      'article summarizer online',
      'summarize text no signup',
      'tldr generator',
      'ai summary maker',
      'condense text tool',
    ],
  },
  {
    id: 'ai-paragraph-rewriter',
    name: 'AI Paragraph Rewriter',
    description: 'Rewrite paragraphs in clear, concise, or professional tones.',
    fullDescription:
      'Paste a paragraph and get a clearer version in the tone you choose. Useful for emails, documents and web pages. Uses AI on a server.',
    categoryId: 'ai-tools',
    category: 'AI Tools',
    family: 'ai',
    icon: '✍️',
    available: true,
    howToSteps: [
      {
        name: 'Paste the draft paragraph',
        text: 'Enter the rough paragraph you want tightened or rephrased, with optional keywords to retain.',
      },
      {
        name: 'Select tone and target length',
        text: 'Pick Professional, Casual, Creative, or Technical tone before generating your rewrite.',
      },
      {
        name: 'Refine or copy the polished result',
        text: 'Compare readability, copy the rewrite in one click, or request alternative variations in the follow-up thread.',
      },
    ],
    faq: [
      {
        question: 'Does the rewriter preserve core facts and terminology?',
        answer:
          'Yes. The system prompt instructs the model to preserve all facts and keywords while removing filler and passive phrasing.',
      },
      {
        question: 'What happens when offline or over the daily credit cap?',
        answer:
          'It seamlessly switches to the offline deterministic editor to tighten filler adverbs and redundant phrases directly.',
      },
    ],
    keywords: [
      'rewrite text',
      'ai rewriter',
      'improve paragraph',
      'paragraph rewriter free',
      'rewrite sentence online',
      'professional rewriter tool',
      'paraphrasing tool no signup',
      'article spinner alternative',
      'ai copy editor',
    ],
  },
  {
    id: 'commit-message-generator',
    name: 'AI Commit Message Generator',
    description: 'Generate standard git commit messages from code diff descriptions.',
    fullDescription:
      'Describe your code change and get a commit message in the conventional commits style, ready to paste into Git. Uses AI on a server.',
    categoryId: 'ai-tools',
    category: 'AI Tools',
    family: 'ai',
    icon: '💻',
    available: true,
    howToSteps: [
      {
        name: 'Paste your git diff summary or change notes',
        text: 'Describe what changed or paste diff highlights, and optionally add an affected scope like auth or api.',
      },
      {
        name: 'Configure commit type, breaking flag, and footer',
        text: 'Choose feat, fix, refactor, or perf, toggle BREAKING CHANGE (!) if needed, and add ticket refs like Closes #142.',
      },
      {
        name: 'Copy the git commit command',
        text: 'Generate the Conventional Commit message and click Copy `git commit -m` command to apply immediately.',
      },
    ],
    faq: [
      {
        question: 'Does this follow the Conventional Commits 1.0.0 specification?',
        answer:
          'Yes, it formats headers using type(scope)!: description with concise bullet details and optional footers such as Closes #123 or BREAKING CHANGE.',
      },
      {
        question: 'Is entering a scope required?',
        answer:
          'No. Scope is optional so you can paste raw diffs immediately and get a clean commit headline.',
      },
    ],
    keywords: [
      'commit message generator',
      'git commit helper',
      'conventional commits helper',
      'ai git helper',
      'git commit message generator',
      'generate commit messages online',
      'conventional commit generator',
      'ai commit helper free',
      'write git commit logs',
    ],
  },
  {
    id: 'readme-generator',
    name: 'AI Project README Generator',
    description: 'Generate detailed markdown README templates based on project features.',
    fullDescription:
      'List what your project does and get a structured README with the usual sections, ready to edit. Uses AI on a server.',
    categoryId: 'ai-tools',
    category: 'AI Tools',
    family: 'ai',
    icon: '📖',
    available: true,
    howToSteps: [
      {
        name: 'Enter project name and core features',
        text: 'Provide your project title, tech stack keywords (e.g. Python, Next.js, Go), and architecture summary.',
      },
      {
        name: 'Select tone and length',
        text: 'Choose Technical or Professional tone and Short/Medium/Long section depth.',
      },
      {
        name: 'Download README.md',
        text: 'Generate complete Markdown sections (Overview, Setup, Commands, License) and download directly as README.md.',
      },
    ],
    faq: [
      {
        question: 'Does it adapt setup commands to Python, Go, Rust, and Node?',
        answer:
          'Yes. Both cloud AWS Bedrock prompts and offline fallback inspect your stack keywords to suggest pip, cargo, go, or npm/pnpm commands.',
      },
      {
        question: 'Can I customize badges and API sections after generation?',
        answer:
          'Yes, ask the built-in refinement thread to add shields.io badges, architecture diagrams, or API tables.',
      },
    ],
    keywords: [
      'readme generator',
      'project markdown creator',
      'ai writing readme',
      'codebase documentation helper',
      'github readme generator',
      'generate readme md online',
      'project documentation builder',
      'ai readme creator free',
      'markdown readme helper',
    ],
  },
  {
    id: 'user-story-generator',
    name: 'AI User Story Generator',
    description: 'Generate agile user stories and acceptance criteria from feature goals.',
    fullDescription:
      'Turn a feature idea into agile user stories with Gherkin acceptance criteria (Given, When, Then). Uses AI on a server.',
    categoryId: 'ai-tools',
    category: 'AI Tools',
    family: 'ai',
    icon: '🙋',
    available: true,
    howToSteps: [
      {
        name: 'Describe the feature goal and user persona',
        text: 'Enter the feature title and explain what the user should be able to accomplish and why.',
      },
      {
        name: 'Generate Agile story and Gherkin scenarios',
        text: 'Run generation to output standard "As a / I want to / So that" framing plus Given/When/Then criteria.',
      },
      {
        name: 'Export or expand edge cases',
        text: 'Use the "Add edge cases" quick prompt in the assistant panel to cover error handling and validation rules for Jira or Linear.',
      },
    ],
    faq: [
      {
        question: 'Are acceptance criteria formatted for Jira and BDD tests?',
        answer:
          'Yes, outputs use standard Gherkin Given/When/Then syntax alongside a Definition of Done checklist ready to paste into Jira or Linear.',
      },
      {
        question: 'Can I generate negative/error test criteria too?',
        answer:
          'Yes. Simply mention error states in your feature details or click "Add edge cases" after generation.',
      },
    ],
    keywords: [
      'user story generator',
      'agile story writer',
      'acceptance criteria builder',
      'scrum user stories',
      'agile user story generator',
      'scrum story builder online',
      'generate acceptance criteria free',
      'product owner user stories helper',
      'jira story helper',
    ],
  },
  {
    id: 'sql-query-generator',
    name: 'AI SQL Query Generator',
    description: 'Generate clean SQL query strings from plain text descriptions.',
    fullDescription:
      'AI SQL Query Generator translates plain text specifications into structured database queries, supporting PostgreSQL, MySQL, BigQuery, SQL Server, and SQLite.',
    categoryId: 'ai-tools',
    category: 'AI Tools',
    family: 'ai',
    icon: '📊',
    available: true,
    howToSteps: [
      {
        name: 'Select SQL dialect and optionally paste schema DDL',
        text: 'Pick PostgreSQL, MySQL, BigQuery, SQLite, SQL Server, or Oracle, and paste column names or CREATE TABLE snippets.',
      },
      {
        name: 'Describe the data query you need',
        text: 'Specify filters, joins, aggregations, sorting, or date windows in plain English.',
      },
      {
        name: 'Review safety checks and download .sql',
        text: 'Inspect automatic warnings for destructive DDL/unfiltered DELETE statements, copy the query, or download query.sql.',
      },
    ],
    faq: [
      {
        question: 'Why does providing table schema/column names improve accuracy?',
        answer:
          'Supplying exact table and column names ensures JOIN keys, date columns, and aliases match your real database instead of guessing.',
      },
      {
        question: 'Does ToolVines execute queries against my database?',
        answer:
          'No. It only generates SQL text and displays safety warnings before you copy or download the query.',
      },
    ],
    keywords: [
      'sql query generator',
      'natural language to sql',
      'write database queries',
      'ai sql writer',
      'text to sql converter online',
      'sql query builder free',
      'mysql query generator',
      'postgres query helper',
      'natural language database query',
    ],
  },
  {
    id: 'bash-command-generator',
    name: 'AI Bash Command Generator',
    description: 'Generate terminal bash scripts from natural language definitions.',
    fullDescription:
      'Say what you want to do in plain English and get the command for Linux Bash, macOS Zsh or Windows PowerShell. Uses AI on a server.',
    categoryId: 'ai-tools',
    category: 'AI Tools',
    family: 'ai',
    icon: '🐚',
    available: true,
    howToSteps: [
      {
        name: 'Select target OS shell',
        text: 'Pick Linux/Bash, macOS/Zsh, or Windows PowerShell before describing your terminal automation task.',
      },
      {
        name: 'Generate safe, modular shell commands',
        text: 'Click Generate AI Draft to produce scripts with strict bash flags (set -euo pipefail) or PowerShell cmdlets.',
      },
      {
        name: 'Verify safety warnings and download .sh or .ps1',
        text: 'Check built-in alerts for high-risk commands like rm -rf or chmod 777 and download the script cleanly.',
      },
    ],
    faq: [
      {
        question: 'Does the generator warn about dangerous terminal commands?',
        answer:
          'Yes, the output panel flags destructive patterns such as rm -rf, mkfs, dd if=, and chmod -R 777 so you inspect paths before running.',
      },
      {
        question: 'Can it output native Windows PowerShell commands too?',
        answer:
          'Yes. Switch Target Operating System to Windows PowerShell to get Get-ChildItem and Compress-Archive cmdlets plus .ps1 download.',
      },
    ],
    keywords: [
      'bash command generator',
      'natural language to shell',
      'terminal commands maker',
      'ai shell scriptwriter',
      'linux command generator online',
      'generate bash scripts free',
      'natural language to terminal',
      'shell script creator',
      'ubuntu commands helper',
    ],
  },
  {
    id: 'excel-formula-generator',
    name: 'AI Excel Formula Generator',
    description: 'Generate Excel and Google Sheets formulas from task descriptions.',
    fullDescription:
      'AI Excel Formula Generator compiles calculation strings for spreadsheets, supporting Excel 365 dynamic arrays and Legacy Excel / Google Sheets compatibility.',
    categoryId: 'ai-tools',
    category: 'AI Tools',
    family: 'ai',
    icon: '📈',
    available: true,
    howToSteps: [
      {
        name: 'Choose spreadsheet app and version mode',
        text: 'Select Microsoft Excel or Google Sheets and toggle Excel 365 (XLOOKUP) vs Legacy Excel 2016 (INDEX/MATCH).',
      },
      {
        name: 'Describe your cell layout and condition logic',
        text: 'Explain columns (e.g. A2, Sales!B:D) and expected return values when conditions pass or fail.',
      },
      {
        name: 'Copy the formula with step-by-step breakdown',
        text: 'Generate the ready-to-paste formula starting with = along with clear argument explanations.',
      },
    ],
    faq: [
      {
        question: 'When should I choose Legacy Excel compatibility mode?',
        answer:
          'Select Legacy Excel 2016 if teammates open workbooks in older Office versions without XLOOKUP, LET, or FILTER support.',
      },
      {
        question: 'Can I tweak cell ranges after generation?',
        answer:
          'Yes, ask the follow-up thread to adapt column letters, sheet names, or wrap divisions with IFERROR.',
      },
    ],
    keywords: [
      'excel formula generator',
      'google sheets formula maker',
      'calculate spreadsheet fields',
      'ai excel query',
      'excel formula builder online',
      'google sheets formula generator',
      'write excel formulas free',
      'spreadsheet formula helper',
      'excel query creator',
    ],
  },
  {
    id: 'meta-description-generator',
    name: 'AI Meta Description Writer',
    description: 'Generate SEO meta description values conforming to length guidelines.',
    fullDescription:
      'AI Meta Description Writer builds search snippet tags from content topics, complete with a live Google SERP preview card and character budget meter.',
    categoryId: 'ai-tools',
    category: 'AI Tools',
    family: 'ai',
    icon: '🏷️',
    available: true,
    howToSteps: [
      {
        name: 'Enter page title, topic, and focus keywords',
        text: 'Provide your target page subject and important search keywords.',
      },
      {
        name: 'Set maximum SERP character budget',
        text: 'Slide the Max Character Target between 120 and 160 characters (default 155–160 for desktop Google snippets).',
      },
      {
        name: 'Inspect Live Google SERP Preview',
        text: 'Generate options and preview exact truncation and character count in the SERP preview box below the draft.',
      },
    ],
    faq: [
      {
        question: 'What is the ideal length for a Google meta description?',
        answer:
          'Aim for 140–160 characters on desktop (or ~120 on mobile) so your primary value proposition appears without ellipsis truncation.',
      },
      {
        question: 'Does it generate multiple options to A/B test?',
        answer:
          'Yes, you can pick among varied hooks or request shorter mobile-friendly variations in chat.',
      },
    ],
    keywords: [
      'meta description generator',
      'seo description writer',
      'meta tag builder',
      'content tag generator',
      'generate meta description free',
      'seo meta description generator',
      'meta description writer online',
      'website description tags builder',
      'snippet optimizer',
    ],
  },
  {
    id: 'blog-title-generator',
    name: 'AI Blog Title Generator',
    description: 'Generate catchy, SEO-friendly headline titles from focus keywords.',
    fullDescription:
      'Enter your topic and audience to get a list of blog title ideas in the headline style you pick. Uses AI on a server.',
    categoryId: 'ai-tools',
    category: 'AI Tools',
    family: 'ai',
    icon: '📰',
    available: true,
    howToSteps: [
      {
        name: 'Specify blog niche and core keywords',
        text: 'Enter your article topic, focus keywords, and a brief summary of what readers will learn.',
      },
      {
        name: 'Pick Target Audience and Headline Angle',
        text: 'Choose Developers, Marketers, Business Leaders, or Students alongside How-To, Listicle, Case Study, Contrarian, or Comparison angles.',
      },
      {
        name: 'Generate 5 clickable SEO headlines',
        text: 'Review all 5 variations and refine any headline for tighter character counts (<60 chars for SERP titles).',
      },
    ],
    faq: [
      {
        question: 'How long should an SEO blog title tag be?',
        answer:
          'Keep your SEO <title> under 60 characters (~580px width) to avoid truncation in Google Search results.',
      },
      {
        question: 'Can I tailor headlines to B2B SaaS or developer blogs?',
        answer:
          'Yes, combining Target Audience = Developers with Case Study or How-To produces technical headlines without generic fluff.',
      },
    ],
    keywords: [
      'blog title generator',
      'article headline creator',
      'seo title writer',
      'catchy post titles',
      'blog headline generator online',
      'catchy title maker free',
      'seo blog title creator',
      'article title generator',
      'clickbait title generator',
    ],
  },
  {
    id: 'meeting-notes-summarizer',
    name: 'AI Meeting Notes Summarizer',
    description: 'Summarize long transcripts into formatted meeting notes with key details.',
    fullDescription:
      'AI Meeting Notes Summarizer parses raw transcript text or uploaded .vtt/.srt files, compiling readable digests, key decisions, and action tables.',
    categoryId: 'ai-tools',
    category: 'AI Tools',
    family: 'ai',
    icon: '📝',
    available: true,
    howToSteps: [
      {
        name: 'Paste notes or upload a .txt/.vtt/.srt transcript',
        text: 'Click "Upload .txt/.vtt/.srt" to auto-strip subtitle timestamps and preserve speaker labels.',
      },
      {
        name: 'Pick tone and length',
        text: 'Leave optional title blank or add meeting name, then pick concise or detailed length.',
      },
      {
        name: 'Review structured summary and export CSV',
        text: 'Get decisions, discussion themes, and Markdown tables you can export cleanly as CSV.',
      },
    ],
    faq: [
      {
        question: 'Can I upload Zoom or Teams VTT/SRT caption files?',
        answer:
          'Yes. Uploading a .vtt or .srt file automatically strips numeric indices and timestamp lines in your browser before summarizing.',
      },
      {
        question: 'Can I turn the summary into follow-up emails?',
        answer:
          'Yes, ask the follow-up chat assistant to convert your meeting minutes into a concise Slack or email recap.',
      },
    ],
    keywords: [
      'meeting summarizer',
      'transcript notes compiler',
      'meeting action items',
      'summarize call records',
      'meeting minutes generator online',
      'summarize transcripts free',
      'meeting notes compiler',
      'ai call summary helper',
      'action items tracker',
    ],
  },
  {
    id: 'prompt-generator',
    name: 'AI Prompt Generator Pro',
    description: 'Generate detailed, structured prompts for ChatGPT, Claude, and Bedrock.',
    fullDescription:
      'AI Prompt Generator Pro creates highly optimized instruction prompt templates for LLMs, supporting XML tags for Claude/Bedrock or Markdown/JSON schemas for OpenAI.',
    categoryId: 'ai-tools',
    category: 'AI Tools',
    family: 'ai',
    icon: '🧠',
    available: true,
    howToSteps: [
      {
        name: 'Load a layout preset or define your goal',
        text: 'Click a Prompt Builder Layout Template (SEO Outline, Unit Tests, Launch Hook) or type your own prompt goal and requirements.',
      },
      {
        name: 'Select Target Model Syntax',
        text: 'Pick Claude / Bedrock (XML Tags), OpenAI (Markdown + JSON Schema), or Universal Portable syntax.',
      },
      {
        name: 'Copy the structured system/user prompt',
        text: 'Review role, constraints, and formatting sections, then copy or iterate interactively.',
      },
    ],
    faq: [
      {
        question: 'Why does Claude/Bedrock XML syntax help prompt reliability?',
        answer:
          'Anthropic Claude and Amazon Bedrock models separate instructions from user data cleanly when wrapped in semantic XML tags like <instructions> and <context>.',
      },
      {
        question: 'Does clicking "Use Preset" fill both title and prompt?',
        answer:
          'Yes, presets populate both fields so you can generate right away or customize variables.',
      },
    ],
    keywords: [
      'prompt generator',
      'chatgpt prompt helper',
      'claude prompt builder',
      'midjourney prompts',
      'chatgpt prompt generator free',
      'prompt engineering helper',
      'claude prompt optimizer',
      'optimize prompt instructions',
      'structured prompt builder',
    ],
  },
  {
    id: 'prompt-refiner',
    name: 'AI Prompt Refiner and Optimizer',
    description: 'Refine raw prompts into structured prompts with clear directions.',
    fullDescription:
      'AI Prompt Refiner and Optimizer upgrades raw text prompts, adding clear context boundaries, edge-case constraints, and target LLM formatting rules.',
    categoryId: 'ai-tools',
    category: 'AI Tools',
    family: 'ai',
    icon: '🎛️',
    available: true,
    howToSteps: [
      {
        name: 'Paste your rough prompt',
        text: 'Drop an informal prompt or single-line instruction into Raw Prompt to Optimize.',
      },
      {
        name: 'Choose Target Model Syntax',
        text: 'Select Claude/Bedrock XML, OpenAI Markdown/JSON, or Universal format.',
      },
      {
        name: 'Generate tightened prompt specification',
        text: 'Compare the before/after structure with explicit constraints and output formatting rules.',
      },
    ],
    faq: [
      {
        question: 'What is the difference between Prompt Generator and Prompt Refiner?',
        answer:
          'Prompt Generator designs a brand-new template from requirements, while Prompt Refiner upgrades an existing rough prompt you already wrote.',
      },
      {
        question: 'Is there an option to test variations quickly?',
        answer:
          'Yes, use the refinement chat below the output to request stricter constraints or few-shot examples.',
      },
    ],
    keywords: [
      'prompt refiner',
      'optimize chatgpt prompt',
      'improve prompts online',
      'llm prompt cleaner',
      'chatgpt prompt generator free',
      'prompt engineering helper',
      'claude prompt optimizer',
      'optimize prompt instructions',
      'structured prompt builder',
    ],
  },
  {
    id: 'ai-email-writer',
    name: 'AI Smart Email Writer',
    description: 'Draft emails with configurable tone settings and quick copy.',
    fullDescription:
      'AI Smart Email Writer designs email drafts based on bulleted instructions, applying Inquiry, Follow-up, Apology, Pitch, or Formal Request presets.',
    categoryId: 'ai-tools',
    category: 'AI Tools',
    family: 'ai',
    icon: '✍️',
    available: true,
    howToSteps: [
      {
        name: 'Enter subject and key points',
        text: 'Provide the email topic, bullet details, and select the Email Purpose Preset.',
      },
      {
        name: 'Configure tone and length',
        text: 'Choose Professional, Casual, or Technical tone with Short, Medium, or Long length.',
      },
      {
        name: 'Generate and send securely',
        text: 'Smart Email Writer skips shared server caching for privacy by default, keeping PII drafts private.',
      },
    ],
    faq: [
      {
        question: 'Are sensitive email drafts stored in a shared AI cache?',
        answer:
          'No. PII tools like Email Writer bypass shared prompt caching automatically on the backend.',
      },
      {
        question: 'Can I make a drafted email shorter or softer?',
        answer:
          'Yes, click "Make concise" or ask in the follow-up thread to adjust greeting style or urgency.',
      },
    ],
    keywords: [
      'ai email writer',
      'smart email drafts',
      'draft formal email',
      'email templates writer',
      'professional email generator',
      'write business emails online',
      'email draft generator',
      'smart email composer',
    ],
  },
  {
    id: 'ai-cover-letter-generator',
    name: 'AI Cover Letter Generator',
    description: 'Draft customized cover letters matching job descriptions and resumes.',
    fullDescription:
      'Enter your achievements and the job details to get a cover letter written for that company, ready to edit. Uses AI on a server.',
    categoryId: 'ai-tools',
    category: 'AI Tools',
    family: 'ai',
    icon: '✉️',
    available: true,
    howToSteps: [
      {
        name: 'Add target role and company name',
        text: 'Enter the Target Job Title, optional Target Company Name, and matching resume keywords.',
      },
      {
        name: 'Paste achievements and choose length',
        text: 'Provide measurable wins and pick Short, Standard, or Detailed Cover Letter Length.',
      },
      {
        name: 'Generate private tailored letter',
        text: 'Produce a structured cover letter (never shared in server cache) ready for DOCX or PDF export.',
      },
    ],
    faq: [
      {
        question: 'Does ToolVines cache my personal cover letter or resume highlights?',
        answer:
          'No. Personal career and email tools bypass shared prompt caches automatically for privacy.',
      },
      {
        question: 'Should I quantify results in Candidate Experience Highlights?',
        answer:
          'Yes — numbers like latency improvements, revenue lift, or team size make generated letters significantly stronger.',
      },
    ],
    keywords: [
      'cover letter generator',
      'job application letter',
      'ai cover letter writer',
      'personalized letter maker',
      'job cover letter generator free',
      'write application letter online',
      'ai cover letter builder',
      'personalized cover letter maker',
    ],
  },
  {
    id: 'ai-action-item-extractor',
    name: 'AI Action Item Extractor',
    description: 'Extract checklists and action tasks from meeting transcripts.',
    fullDescription:
      'AI Action Item Extractor parses meeting minutes or uploaded .vtt/.srt transcripts, extracting tasks, owners, priorities, and target timelines into exportable CSV tables.',
    categoryId: 'ai-tools',
    category: 'AI Tools',
    family: 'ai',
    icon: '📋',
    available: true,
    howToSteps: [
      {
        name: 'Paste notes or upload a transcript file',
        text: 'Paste call notes or upload a .txt, .vtt, or .srt transcript to auto-clean timestamps.',
      },
      {
        name: 'Generate structured action table',
        text: 'Click Generate AI Draft to extract Tasks, Assignee/Owner (@mentions or names), Priority, and Target Timeline.',
      },
      {
        name: 'Export CSV directly into Jira, Asana, or Sheets',
        text: 'Use the Export CSV button above the generated table to download a UTF-8 CSV spreadsheet.',
      },
    ],
    faq: [
      {
        question: 'Can I export extracted tasks to Excel, Jira, or Notion?',
        answer:
          'Yes, click Export CSV right above any rendered action-item table to download a clean .csv file.',
      },
      {
        question: 'How does owner detection work in offline fallback mode?',
        answer:
          'It parses @mentions and common owner indicators in each line cleanly without sending data externally.',
      },
    ],
    keywords: [
      'action item extractor',
      'meeting checklists',
      'task extractor tool',
      'transcript action parser',
      'extract action items from text',
      'meeting task checklist generator',
      'transcript action parser online',
      'extract to do list from call notes',
    ],
  },
  {
    id: 'ai-job-description-generator',
    name: 'AI Job Description Writer',
    description: 'Create detailed job description postings based on job titles and skills.',
    fullDescription:
      'AI Job Description Writer drafts structured recruitment postings covering seniority level, company stage, work mode, location, salary range, and key qualifications.',
    categoryId: 'ai-tools',
    category: 'AI Tools',
    family: 'ai',
    icon: '🏢',
    available: true,
    howToSteps: [
      {
        name: 'Enter job title, skills, and seniority',
        text: 'Provide the role title, required technical/domain skills, seniority level, and company type.',
      },
      {
        name: 'Set Work Mode, Location, and Salary Range',
        text: 'Choose Hybrid, Remote, or On-site work mode alongside location and compensation transparency range.',
      },
      {
        name: 'Generate structured Markdown JD',
        text: 'Generate About the Role, Key Responsibilities, Required Qualifications, and What We Offer sections ready for your ATS.',
      },
    ],
    faq: [
      {
        question: 'Are salaries and work modes included accurately?',
        answer:
          'Yes. Selected Work Mode, Location, and optional Salary Range are injected into both the prompt and final sections.',
      },
      {
        question: 'Can I rewrite the posting in a startup vs enterprise voice?',
        answer:
          'Yes, pick Company Type plus Casual or Professional tone to match your employer brand.',
      },
    ],
    keywords: [
      'job description generator',
      'hiring templates writer',
      'career post builder',
      'recruitment desc generator',
      'hiring description builder online',
      'job posting creator free',
      'write job description template',
      'recruitment description writer',
    ],
  },
  {
    id: 'ai-sop-generator',
    name: 'AI SOP Template Generator',
    description: 'Draft detailed Standard Operating Procedures (SOP) based on work goals.',
    fullDescription:
      'AI SOP Template Generator creates detailed Standard Operating Procedures with scope, prerequisites, numbered execution checklists, and compliance checks.',
    categoryId: 'ai-tools',
    category: 'AI Tools',
    family: 'ai',
    icon: '📚',
    available: true,
    howToSteps: [
      {
        name: 'Enter Procedure Goal and Process Steps',
        text: 'Specify the operational workflow, tools involved, and critical verification checks.',
      },
      {
        name: 'Select Department and Compliance Standard',
        text: 'Pick Engineering, Product, Operations, HR, or Finance along with ISO 9001, OSHA, GDPR, or HIPAA alignment.',
      },
      {
        name: 'Download formatted SOP Markdown',
        text: 'Generate structured sections including Scope, Prerequisites, Step-by-Step Execution, and Incident Escalation.',
      },
    ],
    faq: [
      {
        question: 'Which compliance checklists are supported?',
        answer:
          'You can align drafts toward ISO 9001 quality audits, OSHA safety rules, GDPR privacy steps, or HIPAA handling standards.',
      },
      {
        question: 'Can I include sign-off or revision history tables?',
        answer:
          'Yes, ask the assistant chat to append an Approval & Revision History Markdown table that you can export as CSV.',
      },
    ],
    keywords: [
      'sop generator',
      'standard operating procedures',
      'business guidelines writer',
      'process doc creator',
      'sop builder online free',
      'standard operating procedure writer',
      'write business sop template',
      'process documentation creator',
    ],
  },
  {
    id: 'ai-documentation-generator',
    name: 'AI Code Documentation Writer',
    description: 'Generate clear docstrings and comments for code snippets.',
    fullDescription:
      'AI Code Documentation Writer analyzes developer functions to compile matching JSDoc, TSDoc, Python Docstrings, Go Doc, JavaDoc, or RustDoc blocks.',
    categoryId: 'ai-tools',
    category: 'AI Tools',
    family: 'ai',
    icon: '📄',
    available: true,
    howToSteps: [
      {
        name: 'Paste the function or class snippet',
        text: 'Drop your TypeScript, JavaScript, Python, Go, Java, or Rust code into Source Code Snippet.',
      },
      {
        name: 'Pick Documentation Standard',
        text: 'Choose JSDoc, TSDoc, Python Docstring, Go Doc, JavaDoc, or RustDoc.',
      },
      {
        name: 'Copy commented code and parameter docs',
        text: 'Generate typed parameter descriptions, return contracts, thrown exceptions, and runnable usage examples.',
      },
    ],
    faq: [
      {
        question: 'Does it preserve my original source code syntax?',
        answer:
          'Yes. Cloud and offline modes keep your original implementation intact while wrapping accurate doc comments above definitions.',
      },
      {
        question: 'Which docstring styles are supported?',
        answer:
          'It supports JSDoc, TSDoc, Google/NumPy-style Python docstrings, Go comments, JavaDoc, and Rust /// doc blocks.',
      },
    ],
    keywords: [
      'code documentation generator',
      'ai docstrings writer',
      'javascript comments maker',
      'python documentation helper',
      'generate code comments online',
      'ai docstring generator free',
      'javascript documentation writer',
      'python docstring helper',
    ],
  },
];
