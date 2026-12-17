import type { Tool } from '@/lib/catalog/types';

export const documentTools: Tool[] = [
  {
    id: 'doc-text-cleaner',
    name: 'Document Text Cleaner',
    description: 'Clean pasted document text, whitespace, and line breaks instantly.',
    fullDescription:
      'Paste raw text from docs or PDFs and clean spacing, empty lines, Windows line endings, curly quotes, duplicate lines, and HTML formatting artifacts with one click.',
    categoryId: 'document-tools',
    category: 'Document Tools',
    family: 'document',
    icon: '🧽',
    featured: true,
    howToSteps: [
      {
        name: 'Paste or upload messy text',
        text: 'Paste copied PDF, web, or Word text directly or upload a .txt/.md file.',
      },
      {
        name: 'Select cleaning rule chips',
        text: 'Toggle Normalize Windows Line Endings, Remove Extra Spaces, Remove Empty Lines, Strip HTML Tags, or Straighten Curly Quotes.',
      },
      {
        name: 'Copy or export cleaned output',
        text: 'Inspect live character reduction stats and copy or download the sanitized plain text.',
      },
    ],
    faq: [
      {
        question: 'Does text cleaning run inside my browser?',
        answer:
          'Yes. All normalization, HTML tag removal, emoji stripping, and duplicate line rules run locally with zero server uploads.',
      },
      {
        question: 'Can I strip both empty lines and Windows CRLF breaks together?',
        answer:
          'Yes. Windows line endings normalize first in the pipeline, so empty-line and multi-line rules clean CRLF text accurately.',
      },
    ],
    keywords: [
      'clean document text',
      'remove extra spaces',
      'text formatter',
      'clean text formatting online',
      'remove line breaks free',
      'sanitize copied text',
      'document text cleaner no signup',
      'remove pdf text artifacts',
    ],
  },
  {
    id: 'word-counter-pro',
    name: 'Word Counter',
    description: 'Count words, characters, sentences, and reading time for any content.',
    fullDescription:
      'Get real-time text stats including words, characters, sentences, paragraphs, and estimated reading or speaking time for essays, blogs, and reports.',
    categoryId: 'document-tools',
    category: 'Document Tools',
    family: 'document',
    icon: '📏',
    howToSteps: [
      {
        name: 'Type, paste, or upload your draft',
        text: 'Enter article, essay, or script text in the editor.',
      },
      {
        name: 'Monitor live word and character KPIs',
        text: 'View instant counts for words, characters with/without spaces, sentences, and paragraphs.',
      },
      {
        name: 'Check reading time targets',
        text: 'Verify editorial word budgets or social snippet limits before publishing.',
      },
    ],
    faq: [
      {
        question: 'Does Word Counter exclude spaces accurately?',
        answer:
          'Yes. It reports both total character length and characters excluding whitespace simultaneously.',
      },
      {
        question: 'Are there length limits on pasted essays?',
        answer:
          'No signup is required and counting handles large articles and manuscripts smoothly in your browser.',
      },
    ],
    keywords: [
      'word counter',
      'character counter',
      'reading time checker',
      'word count tool online free',
      'character counter no limits',
      'check essay length',
      'letter count tool',
      'words and characters counter',
    ],
  },
  {
    id: 'case-converter',
    name: 'Case Converter Pro',
    description: 'Convert text instantly to UPPERCASE, lowercase, Title Case, Sentence case, or translate & transliterate to Hindi.',
    fullDescription:
      'Case Converter Pro cleans document casing by converting paragraphs to uppercase, lowercase, sentence case, title case, camelCase, PascalCase, snake_case, Unicode bold/italic/underline, or Hindi Devanagari.',
    categoryId: 'document-tools',
    category: 'Document Tools',
    family: 'document',
    icon: '🔤',
    available: true,
    howToSteps: [
      {
        name: 'Enter or paste text',
        text: 'Type raw headlines, variable names, or paragraphs into Source Text Input.',
      },
      {
        name: 'Pick target casing or style',
        text: 'Select UPPERCASE, lowercase, Title Case, Sentence Case, camelCase, PascalCase, snake_case, Unicode Bold/Italic, or Hindi.',
      },
      {
        name: 'Copy or download the converted result',
        text: 'Copy transformed text immediately or download converted-text.txt.',
      },
    ],
    faq: [
      {
        question: 'Do English casing modes run locally?',
        answer:
          'Yes. All English case transformations and Unicode Bold/Italic/Underline styles run instantaneously in-browser.',
      },
      {
        question: 'How does Hindi / Devanagari mode work?',
        answer:
          'It debounces your paused text to call semantic Hindi translation when online, falling back seamlessly to built-in phonetic Devanagari transliteration when offline.',
      },
    ],
    keywords: [
      'case converter',
      'uppercase to lowercase',
      'title case converter',
      'text casing',
      'change text case online free',
      'sentence case converter',
      'convert to camelcase',
      'snake case tool',
      'text formatting utility',
      'english to hindi transliteration',
      'translate english to hindi online',
      'hindi text converter',
      'phonetic hindi converter',
      'devanagari text converter',
      'download converted text file',
    ],
  },
  {
    id: 'remove-duplicate-lines',
    name: 'Duplicate Line Remover',
    description: 'Find and remove duplicate lines from a text block with clean ordering.',
    fullDescription:
      'Duplicate Line Remover cleans lists, logs, and email/CSV exports by scanning lines and removing duplicates while preserving first-seen line ordering.',
    categoryId: 'document-tools',
    category: 'Document Tools',
    family: 'document',
    icon: '🗂️',
    available: true,
    howToSteps: [
      {
        name: 'Paste your list or dataset lines',
        text: 'Drop newline-separated entries such as tags, domains, logs, or keywords into the input box.',
      },
      {
        name: 'Inspect deduplicated lines instantly',
        text: 'Repeated entries are stripped automatically while preserving original appearance order.',
      },
      {
        name: 'Copy or download the clean list',
        text: 'Use Copy or Download .txt to save the unique entries.',
      },
    ],
    faq: [
      {
        question: 'Does Duplicate Line Remover reorder my unique lines?',
        answer:
          'No. Unique lines keep their first-seen sequence unless you specifically run the Text Sorter tool.',
      },
      {
        question: 'Is list data kept private?',
        answer:
          'Yes. Deduplication runs 100% locally in JavaScript without sending list rows to any server.',
      },
    ],
    keywords: [
      'remove duplicate lines',
      'clean list duplicates',
      'deduplicate text',
      'line remover',
      'remove duplicates from list online',
      'clean list duplicate entries',
      'remove duplicate rows free',
      'text deduplication tool',
    ],
  },
  {
    id: 'text-sorter',
    name: 'Alphabetical Text Sorter',
    description: 'Sort lines of text alphabetically, numerically, reverse, or by length.',
    fullDescription:
      'Alphabetical Text Sorter orders raw lines of text using ascending/descending alphabetical, numeric, or line-length comparison modes.',
    categoryId: 'document-tools',
    category: 'Document Tools',
    family: 'document',
    icon: '🔀',
    available: true,
    howToSteps: [
      {
        name: 'Paste lines to sort',
        text: 'Paste keywords, names, version numbers, or log lines into the editor.',
      },
      {
        name: 'Select sort mode and direction',
        text: 'Pick Alphabetical, Numeric, or Line Length sorting and choose Ascending (A–Z) or Descending (Z–A).',
      },
      {
        name: 'Copy or save sorted text',
        text: 'Grab sorted results with one click or download as a .txt file.',
      },
    ],
    faq: [
      {
        question: 'How does Numeric sorting differ from Alphabetical sorting?',
        answer:
          'Numeric sorting compares actual numeric values (so 2 comes before 10), whereas alphabetical sorting compares text lexicographically.',
      },
      {
        question: 'Can I sort shortest to longest lines for formatting?',
        answer:
          'Yes. Select Length sort mode to rank lines by character count.',
      },
    ],
    keywords: [
      'text sorter',
      'alphabetize text',
      'sort lines',
      'order list alphabetically',
      'alphabetical order generator',
      'sort lines of text online',
      'list sorter free',
      'numeric text sorter',
    ],
  },
  {
    id: 'text-reverser',
    name: 'Text and Line Reverser',
    description: 'Reverse text characters, words, or lines safely with Unicode support.',
    fullDescription:
      'Text and Line Reverser mirrors string structures safely across Unicode code points in four modes: characters, word order per line, vertical line order, or full mirror.',
    categoryId: 'document-tools',
    category: 'Document Tools',
    family: 'document',
    icon: '◀️',
    available: true,
    howToSteps: [
      {
        name: 'Choose a reversal mode',
        text: 'Select Reverse Characters, Reverse Words, Reverse Lines, or Reverse Lines & Chars.',
      },
      {
        name: 'Type, paste, or upload source text',
        text: 'Enter text directly or upload a .txt/.md document.',
      },
      {
        name: 'Copy, swap, or download output',
        text: 'Copy reversed text immediately, swap output back into input, or download reversed-text.txt.',
      },
    ],
    faq: [
      {
        question: 'Does character reversal break emojis or Unicode symbols?',
        answer:
          'No. Reversal splits by full Unicode code points (Array.from) so emojis and surrogate characters stay intact without corruption.',
      },
      {
        question: 'Can I flip line order from bottom to top without reversing words?',
        answer:
          'Yes. Choose the Reverse Lines mode to invert row order while keeping each line readable.',
      },
    ],
    keywords: [
      'text reverser',
      'reverse characters',
      'reverse line order',
      'flip text string',
      'reverse text online free',
      'mirror writing generator',
      'flip string characters',
      'backwards text generator',
    ],
  },
  {
    id: 'slug-generator',
    name: 'URL Slug Generator',
    description: 'Convert titles into SEO-friendly URL slugs, removing special characters.',
    fullDescription:
      'URL Slug Generator transforms titles and headlines into URL-safe, lowercase, hyphen-separated SEO slugs while stripping punctuation and extra whitespace.',
    categoryId: 'document-tools',
    category: 'Document Tools',
    family: 'document',
    icon: '🔗',
    available: true,
    howToSteps: [
      {
        name: 'Enter your blog or product title',
        text: 'Paste an article headline or product title containing spaces, symbols, or mixed capitalization.',
      },
      {
        name: 'Generate a clean lowercase slug',
        text: 'Special characters and multiple hyphens automatically collapse into a single readable URL path.',
      },
      {
        name: 'Copy into your CMS or router',
        text: 'Click Copy Result to paste the slug into WordPress, Next.js, or Shopify.',
      },
    ],
    faq: [
      {
        question: 'Why use hyphens instead of underscores in SEO URL slugs?',
        answer:
          'Search engines treat hyphens as word separators cleanly, making lowercase hyphenated slugs more readable for both users and crawlers.',
      },
      {
        question: 'Does it trim leading and trailing hyphens automatically?',
        answer:
          'Yes. Trailing punctuation and extra spaces are trimmed cleanly from start and end.',
      },
    ],
    keywords: [
      'slug generator',
      'url slug maker',
      'seo slug creator',
      'make friendly URL',
      'seo URL slug generator',
      'create clean url online',
      'generate slug from title',
      'friendly url builder free',
    ],
  },
  {
    id: 'character-counter',
    name: 'Word & Character Counter',
    description: 'Count total words, characters, spaces, and paragraphs in real time.',
    fullDescription:
      'Word & Character Counter scans text inputs to output total characters, non-space characters, words, lines, and reading metrics instantly.',
    categoryId: 'document-tools',
    category: 'Document Tools',
    family: 'document',
    icon: '🔢',
    available: true,
    howToSteps: [
      {
        name: 'Paste copy, meta tags, or ad text',
        text: 'Drop tweets, LinkedIn posts, SEO titles, or meta descriptions into the editor.',
      },
      {
        name: 'Track total vs non-space counts',
        text: 'Check exact character counts for platform limits (e.g. 60-char titles, 160-char descriptions, 280-char posts).',
      },
      {
        name: 'Edit live until within limit',
        text: 'Trim copy in place and copy the finalized text once budgets fit.',
      },
    ],
    faq: [
      {
        question: 'Does Character Counter count spaces and line breaks?',
        answer:
          'Total characters includes spaces and punctuation, alongside a separate metric showing characters without whitespace.',
      },
      {
        question: 'Is typed text stored anywhere?',
        answer:
          'No. Counting occurs completely offline in browser memory.',
      },
    ],
    keywords: [
      'character counter',
      'word count tool',
      'count letters',
      'writing word counter',
      'word count tool online free',
      'character counter no limits',
      'check essay length',
      'letter count tool',
      'words and characters counter',
    ],
  },
  {
    id: 'line-counter',
    name: 'Line Counter Tool',
    description: 'Count total lines, empty lines, average length, and non-empty lines.',
    fullDescription:
      'Line Counter Tool helps developers and editors measure total vertical lines, populated text lines, empty spacing lines, average line length, and longest line characters.',
    categoryId: 'document-tools',
    category: 'Document Tools',
    family: 'document',
    icon: '↕️',
    available: true,
    howToSteps: [
      {
        name: 'Paste text or upload code/CSV/log files',
        text: 'Paste code blocks, server logs, or CSV exports, or click Upload File (.txt, .md, .csv).',
      },
      {
        name: 'Inspect all 5 line metrics',
        text: 'View Total Lines, Populated Lines, Empty Lines, Avg Line Length, and Max Line Length in real time.',
      },
      {
        name: 'Copy text or export metrics report',
        text: 'Click Copy Input or Export Report .txt to save the exact line audit breakdown.',
      },
    ],
    faq: [
      {
        question: 'Does Line Counter separate whitespace-only lines cleanly?',
        answer:
          'Yes. Any empty line or line containing only spaces/tabs is tallied under Empty Lines separately from Populated Lines.',
      },
      {
        question: 'How does it treat Windows CRLF vs Unix LF line breaks?',
        answer:
          'It splits on both CRLF and LF identically so Windows and Linux files return exact line totals.',
      },
    ],
    keywords: [
      'line counter',
      'count text lines',
      'number of lines',
      'raw file lines',
      'count lines in text file',
      'total lines counter online',
      'line count checker free',
      'source code line counter',
    ],
  },
  {
    id: 'reading-time-calculator',
    name: 'Reading Time Estimator',
    description: 'Estimate silent reading and presentation speaking durations from word count.',
    fullDescription:
      'Reading Time Estimator calculates projected silent reading duration (~225 WPM) and presentation speaking time (~130 WPM) from any article, speech, or blog post.',
    categoryId: 'document-tools',
    category: 'Document Tools',
    family: 'document',
    icon: '⏱️',
    available: true,
    howToSteps: [
      {
        name: 'Paste your article or keynote script',
        text: 'Drop draft blog content or presentation remarks into the editor.',
      },
      {
        name: 'View silent reading vs speaking times',
        text: 'Compare standard reader scan duration against paced vocal delivery timing.',
      },
      {
        name: 'Tighten copy for target duration',
        text: 'Trim excess sections to fit 3-minute blog targets or 5-minute lightning talks.',
      },
    ],
    faq: [
      {
        question: 'Why is speaking time longer than silent reading time?',
        answer:
          'Most adults read silently at ~200–250 words per minute, whereas clear public speaking or podcast narration averages ~120–140 words per minute.',
      },
      {
        question: 'Can I paste full scripts or PDF extracted text?',
        answer:
          'Yes. Long documents evaluate immediately in-browser with no upload delay.',
      },
    ],
    keywords: [
      'reading time calculator',
      'words speaking time',
      'read speed estimator',
      'article word count time',
      'calculate reading time online',
      'speech duration estimator',
      'words per minute reading calculator',
      'essay speech time estimator',
    ],
  },
  {
    id: 'keyword-density-checker',
    name: 'Keyword Density Analyzer',
    description: 'Calculate word frequency counts and percentages across your draft.',
    fullDescription:
      'Keyword Density Analyzer scans copy and ranks the top repeated keywords alongside exact occurrence counts and percentage share for balanced on-page SEO.',
    categoryId: 'document-tools',
    category: 'Document Tools',
    family: 'document',
    icon: '📊',
    available: true,
    howToSteps: [
      {
        name: 'Paste landing page or blog copy',
        text: 'Enter your full draft text or product description into the analyzer.',
      },
      {
        name: 'Inspect top keyword frequencies',
        text: 'Review the ranked word counts and density percentage breakdown.',
      },
      {
        name: 'Spot over-optimization or thin topics',
        text: 'Adjust keyword repetition if a primary term exceeds natural ~1–2.5% density.',
      },
    ],
    faq: [
      {
        question: 'What is a healthy SEO keyword density target?',
        answer:
          'Natural writing typically lands around 0.5% to 2.5% for main terms; forcing higher repetition risks keyword stuffing.',
      },
      {
        question: 'Are punctuation marks stripped before counting?',
        answer:
          'Yes. Words are normalized to lowercase with punctuation removed before ranking frequency.',
      },
    ],
    keywords: [
      'keyword density',
      'seo density checker',
      'keyword frequency',
      'text keyword analyzer',
      'keyword density analyzer free',
      'check keyword frequency online',
      'seo keyword analyzer tool',
      'text keyword density checker',
    ],
  },
  {
    id: 'text-diff-checker',
    name: 'Visual Text Diff Checker',
    description: 'Compare two text versions side-by-side to highlight additions and removals.',
    fullDescription:
      'Visual Text Diff Checker compares original and modified text versions line-by-line or token-by-token to highlight insertions and deletions clearly.',
    categoryId: 'document-tools',
    category: 'Document Tools',
    family: 'document',
    icon: '🌓',
    available: true,
    howToSteps: [
      {
        name: 'Paste Original Text A and Revised Text B',
        text: 'Fill the primary text field with Version A and the comparison field with Version B.',
      },
      {
        name: 'Review color-coded visual diff output',
        text: 'Green highlights indicate added text while red strikethroughs show removed content.',
      },
      {
        name: 'Verify edits privately without uploading files',
        text: 'Inspect config, contract, or code differences locally in-browser.',
      },
    ],
    faq: [
      {
        question: 'Can I compare JSON configs, CSVs, and legal contracts safely?',
        answer:
          'Yes. Diffing runs locally in browser memory, making it safe for proprietary snippets and sensitive text.',
      },
      {
        question: 'How does the diff show removed vs added text?',
        answer:
          'Removed segments appear struck through in soft red and inserted segments are highlighted in emerald green.',
      },
    ],
    keywords: [
      'text diff checker',
      'compare text versions',
      'diff viewer online',
      'file diff match',
      'compare two text files side by side',
      'visual text diff checker free',
      'online diff tool no upload',
      'track text changes',
    ],
  },
  {
    id: 'find-replace-tool',
    name: 'Text Find & Replace Tool',
    description: 'Search text for matching phrases or regex patterns and replace instantly.',
    fullDescription:
      'Text Find & Replace Tool executes batch string and regular expression replacements with toggles for Case Sensitivity and Regex mode.',
    categoryId: 'document-tools',
    category: 'Document Tools',
    family: 'document',
    icon: '🔍',
    available: true,
    howToSteps: [
      {
        name: 'Paste text and set Find / Replace strings',
        text: 'Enter the document block, target search text, and replacement value.',
      },
      {
        name: 'Configure Match Case or Use Regex toggles',
        text: 'Turn on case-sensitive matching or enable JavaScript regular expression patterns.',
      },
      {
        name: 'Copy or download updated text',
        text: 'Verify instant live replacements and save via Copy or Download .txt.',
      },
    ],
    faq: [
      {
        question: 'Does Find & Replace support regex capture groups like $1?',
        answer:
          'Yes. When Use Regex is toggled on, standard JavaScript String.replace backreferences like $1 and $2 work automatically.',
      },
      {
        question: 'What happens if an incomplete regex is typed mid-edit?',
        answer:
          'Malformed regex patterns fail gracefully without crashing your draft.',
      },
    ],
    keywords: [
      'find and replace text',
      'regex replace string',
      'search text editor',
      'batch replace tool',
      'find and replace in text online',
      'regex search and replace free',
      'batch replace string utility',
      'bulk text replacer',
    ],
  },
  {
    id: 'regex-tester',
    name: 'Regex Tester and Evaluator',
    description: 'Test JavaScript regular expressions with flags and live match output.',
    fullDescription:
      'Regex Tester and Evaluator validates JavaScript regular expression patterns against sample strings using g, i, m flags and displays matched substrings immediately.',
    categoryId: 'document-tools',
    category: 'Document Tools',
    family: 'document',
    icon: '🔬',
    available: true,
    howToSteps: [
      {
        name: 'Enter your Regex Pattern and Flags',
        text: 'Type your regular expression pattern and flags such as g, i, or m.',
      },
      {
        name: 'Paste test strings in the main text area',
        text: 'Include matching and non-matching lines such as emails, URLs, or log entries.',
      },
      {
        name: 'Inspect extracted matches immediately',
        text: 'Check all captured matches live as you refine quantifiers and character classes.',
      },
    ],
    faq: [
      {
        question: 'Which regex engine syntax is used?',
        answer:
          'It runs directly on your browser native ECMAScript (JavaScript) RegExp engine, supporting lookaheads, named groups, and Unicode flags.',
      },
      {
        question: 'Does it protect against invalid pattern syntax while typing?',
        answer:
          'Yes. Unclosed brackets or incomplete escapes report safely without breaking the page.',
      },
    ],
    keywords: [
      'regex tester',
      'regular expression evaluator',
      'regex matches',
      'javascript regex helper',
      'regex tester online free',
      'generate regular expression',
      'regular expression builder',
      'javascript regex validator',
      'regex pattern generator',
    ],
  },
  {
    id: 'regex-generator',
    name: 'Regex Pattern Generator',
    description: 'Generate proven regular expressions for emails, URLs, phones, numbers, and dates.',
    fullDescription:
      'Regex Pattern Generator generates ready-to-use regular expression patterns for common validation tasks including email addresses, URLs, phone numbers, numbers, and ISO dates.',
    categoryId: 'document-tools',
    category: 'Document Tools',
    family: 'document',
    icon: '🧠',
    available: true,
    howToSteps: [
      {
        name: 'Choose a common validation pattern category',
        text: 'Select Email Address, URL Format, Phone Number, Digits / Decimals, or ISO Date (YYYY-MM-DD).',
      },
      {
        name: 'Review the generated RegExp string',
        text: 'Inspect anchors, character classes, and escapes generated cleanly in the output panel.',
      },
      {
        name: 'Copy into your code or Regex Tester',
        text: 'Click Copy and switch straight to Regex Tester to verify against custom edge cases.',
      },
    ],
    faq: [
      {
        question: 'Are generated patterns compatible with TypeScript, Python, and Go?',
        answer:
          'Yes. The generated character-class expressions work cleanly across JavaScript/TypeScript and can be adapted across Python/Go engines.',
      },
      {
        question: 'Can I test generated regexes against real sample text?',
        answer:
          'Yes. Switch to the Regex Tester tab to test against multiline sample strings interactively.',
      },
    ],
    keywords: [
      'regex generator',
      'create regular expression',
      'regex maker',
      'pattern builder tool',
      'regex tester online free',
      'generate regular expression',
      'regular expression builder',
      'javascript regex validator',
      'regex pattern generator',
    ],
  },
  {
    id: 'markdown-editor',
    name: 'Markdown Live Editor',
    description: 'Write Markdown text and preview standard rendered HTML outputs side-by-side.',
    fullDescription:
      'Markdown Live Editor provides an interactive text editor with split-screen rendering to write formatted documents using standard syntax rules with instant updates.',
    categoryId: 'document-tools',
    category: 'Document Tools',
    family: 'document',
    icon: '📝',
    available: true,
    keywords: [
      'markdown editor',
      'live markdown preview',
      'md editor online',
      'markdown renderer',
      'markdown to html converter online',
      'html to markdown converter free',
      'live markdown editor split screen',
      'convert md to html',
      'render markdown in browser',
    ],
    howToSteps: [
      { name: 'Write or Upload Markdown', text: 'Type GitHub-Flavored Markdown directly or click Import File to load any .md or .markdown document.' },
      { name: 'Use Toolbar Snippets', text: 'Insert headings, tables, checklists, links, and fenced code blocks quickly from the editor toolbar.' },
      { name: 'Inspect Live Sanitized Preview', text: 'Switch between rendered Preview and HTML Output, or download a standalone styled HTML5 document.' },
    ],
    faq: [
      { question: 'Does the editor support GitHub-Flavored Markdown (GFM)?', answer: 'Yes. Tables with column alignment, fenced code blocks with language tags, strikethrough, blockquotes, and interactive task checkboxes are all supported.' },
      { question: 'Is the HTML preview XSS-safe?', answer: 'Yes. All live HTML preview output is sanitized locally via DOMPurify before rendering in your browser.' },
      { question: 'Are my Markdown documents uploaded to any server?', answer: 'No. Editing, HTML conversion, reading-time metrics, and file exports execute completely client-side.' },
    ],
  },
  {
    id: 'markdown-to-html',
    name: 'Markdown to HTML Converter',
    description: 'Convert raw Markdown strings into clean, formatted HTML code instantly.',
    fullDescription:
      'Markdown to HTML Converter translates headings, lists, tables, bold text, links, and code blocks from Markdown files into standard, clean HTML tags.',
    categoryId: 'document-tools',
    category: 'Document Tools',
    family: 'document',
    icon: '🌐',
    available: true,
    keywords: [
      'markdown to html',
      'md to html converter',
      'convert markdown code',
      'export markdown to html',
      'markdown to html converter online',
      'html to markdown converter free',
      'live markdown editor split screen',
      'convert md to html',
      'render markdown in browser',
    ],
    howToSteps: [
      { name: 'Paste or Load Markdown', text: 'Enter raw GFM Markdown in the left editor or upload a .md file from your computer.' },
      { name: 'Choose Fragment or Full HTML5 Page', text: 'Copy clean semantic HTML markup directly, or toggle Full HTML5 Page to wrap it with responsive document styles.' },
      { name: 'Verify Preview & Export', text: 'Switch to Live Preview to inspect headings, tables, and code blocks, then download the .html file.' },
    ],
    faq: [
      { question: 'Can I export a standalone HTML page with CSS included?', answer: 'Yes. Check Full HTML5 Page above the output pane to wrap the generated semantic markup in a complete styled HTML5 document.' },
      { question: 'Does conversion handle fenced code blocks safely?', answer: 'Yes. HTML characters inside fenced code blocks and inline code spans are escaped automatically so raw code snippets display cleanly.' },
      { question: 'Can I reverse-convert back from HTML to Markdown?', answer: 'Yes. Click HTML → Markdown or Swap at the top bar to switch directions seamlessly using the current content.' },
    ],
  },
  {
    id: 'html-to-markdown',
    name: 'HTML to Markdown Converter',
    description: 'Translate standard HTML code structures into readable Markdown files.',
    fullDescription:
      'HTML to Markdown Converter parses standard HTML container tags and styles to output matching Markdown headings, list trees, tables, and link tags.',
    categoryId: 'document-tools',
    category: 'Document Tools',
    family: 'document',
    icon: '📄',
    available: true,
    keywords: [
      'html to markdown',
      'html to md converter',
      'clean html to markdown',
      'translate html code',
      'markdown to html converter online',
      'html to markdown converter free',
      'live markdown editor split screen',
      'convert md to html',
      'render markdown in browser',
    ],
    howToSteps: [
      { name: 'Paste or Upload HTML Markup', text: 'Paste HTML articles, CMS exports, or upload an .html/.htm file into the left input editor.' },
      { name: 'Review Clean GFM Markdown Output', text: 'Headings, nested lists, aligned HTML tables, code fences, links, images, and blockquotes convert automatically to clean Markdown.' },
      { name: 'Copy or Save as .md', text: 'Inspect the Live Preview or download the clean converted.md document with one click.' },
    ],
    faq: [
      { question: 'What happens to script, style, or tracking tags in pasted HTML?', answer: 'Script, style, noscript, and inline SVG blocks are automatically stripped while preserving readable headings, lists, links, tables, and code.' },
      { question: 'Are HTML tables preserved in Markdown?', answer: 'Yes. Standard HTML table headers, body rows, and column text alignments convert directly into aligned GFM Markdown tables.' },
      { question: 'Does it decode HTML entities like &amp; or &lt;?', answer: 'Yes. Entities and code fence languages from <code class="language-..."> attributes are decoded and preserved accurately.' },
    ],
  },
  {
    id: 'remove-extra-spaces',
    name: 'Extra Space Remover',
    description: 'Remove double spaces, trailing spaces, and tabs from your document text.',
    fullDescription:
      'Extra Space Remover optimizes document layouts by converting repeated spaces and tabs to single spaces while preserving clean line structure.',
    categoryId: 'document-tools',
    category: 'Document Tools',
    family: 'document',
    icon: '⬜',
    available: true,
    howToSteps: [
      {
        name: 'Paste text containing irregular spacing',
        text: 'Drop OCR scans, copied PDF text, or padded lists into the input editor.',
      },
      {
        name: 'Inspect normalized single-space output',
        text: 'Multiple spaces, tabs, and trailing padding collapse automatically.',
      },
      {
        name: 'Copy or download cleaned text',
        text: 'Use Copy or Download .txt to export tidy plain text.',
      },
    ],
    faq: [
      {
        question: 'Does Extra Space Remover merge separate paragraphs together?',
        answer:
          'No. It collapses horizontal whitespace within lines while respecting your paragraph line breaks.',
      },
      {
        question: 'Does it also remove tab characters copied from spreadsheets?',
        answer:
          'Yes. Repeated spaces and tabs normalize cleanly into single spaces.',
      },
    ],
    keywords: [
      'remove extra spaces',
      'clean text whitespace',
      'remove trailing space',
      'format layout spacing',
      'remove empty lines from text online',
      'delete blank lines free',
      'remove double spaces from document',
      'sanitize spacing whitespace',
    ],
  },
  {
    id: 'remove-empty-lines',
    name: 'Empty Line Remover',
    description: 'Remove all blank lines or whitespace-only lines from document blocks.',
    fullDescription:
      'Empty Line Remover scans documents and lists, removing blank lines and whitespace-only divider rows to output compact text files.',
    categoryId: 'document-tools',
    category: 'Document Tools',
    family: 'document',
    icon: '⏹️',
    available: true,
    howToSteps: [
      {
        name: 'Paste text or logs with blank line gaps',
        text: 'Insert double-spaced documents, terminal outputs, or spreadsheet exports.',
      },
      {
        name: 'Automatically filter blank rows',
        text: 'Both truly empty rows and lines with stray spaces are stripped while non-empty lines stay intact.',
      },
      {
        name: 'Copy or save compact text',
        text: 'Click Copy or Download .txt to export the dense output.',
      },
    ],
    faq: [
      {
        question: 'Will lines containing only spaces or tabs be removed too?',
        answer:
          'Yes. Blank lines and whitespace-only lines are both trimmed out cleanly.',
      },
      {
        question: 'Does this modify text inside populated lines?',
        answer:
          'No. Content on populated lines stays untouched; only empty rows are filtered out.',
      },
    ],
    keywords: [
      'remove empty lines',
      'delete blank lines',
      'clean spacing layout',
      'line cleaner tool',
      'remove empty lines from text online',
      'delete blank lines free',
      'remove double spaces from document',
      'sanitize spacing whitespace',
    ],
  },
  {
    id: 'random-text-generator',
    name: 'Random Text Generator',
    description: 'Generate customizable strings of random alphanumeric characters.',
    fullDescription:
      'Random Text Generator creates customizable mock character strings matching your configured length for form fuzzing, QA tests, and placeholder layouts.',
    categoryId: 'document-tools',
    category: 'Document Tools',
    family: 'document',
    icon: '🎲',
    available: true,
    howToSteps: [
      {
        name: 'Set character length slider',
        text: 'Choose how many random alphanumeric characters to generate.',
      },
      {
        name: 'Preview generated string immediately',
        text: 'Random characters update immediately when length changes.',
      },
      {
        name: 'Copy into your test fixture or mockup',
        text: 'Click Copy to transfer the string directly to your clipboard.',
      },
    ],
    faq: [
      {
        question: 'Should I use Random Text Generator for production cryptographic passwords?',
        answer:
          'No — for security secrets use a cryptographic Password Generator. Random Text Generator is designed for QA test inputs and UI stress testing.',
      },
      {
        question: 'Does generation work without internet connectivity?',
        answer:
          'Yes, all mock character strings generate locally inside your browser.',
      },
    ],
    keywords: [
      'random text generator',
      'mock string creator',
      'generate test characters',
      'placeholder text',
      'lorem ipsum generator online free',
      'generate placeholder text',
      'mock latin text creator',
      'random character generator',
    ],
  },
  {
    id: 'lorem-ipsum-generator',
    name: 'Lorem Ipsum Generator',
    description: 'Generate standard Latin placeholder copy for design mockups and wireframes.',
    fullDescription:
      'Lorem Ipsum Generator compiles classic Latin placeholder words matching custom length controls for UI mockups, Figma layouts, and print wireframes.',
    categoryId: 'document-tools',
    category: 'Document Tools',
    family: 'document',
    icon: '✍️',
    available: true,
    howToSteps: [
      {
        name: 'Adjust target word count',
        text: 'Set the desired word length for cards, hero banners, or full article columns.',
      },
      {
        name: 'Review classical Lorem Ipsum output',
        text: 'Generate balanced Latin word distributions ready for visual typography checks.',
      },
      {
        name: 'Copy placeholder text cleanly',
        text: 'Click Copy to paste directly into Figma, Notion, HTML templates, or slides.',
      },
    ],
    faq: [
      {
        question: 'Why do designers still test layouts with Lorem Ipsum?',
        answer:
          'Its letter frequencies and word lengths mimic natural English prose closely without distracting stakeholders during visual hierarchy reviews.',
      },
      {
        question: 'Can I generate short 20-word card blurbs or long multi-hundred-word blocks?',
        answer:
          'Yes. Drag the word-count control to any length required for your layout.',
      },
    ],
    keywords: [
      'lorem ipsum generator',
      'placeholder text maker',
      'latin mockup text',
      'generate layout text',
      'lorem ipsum generator online free',
      'generate placeholder text',
      'mock latin text creator',
      'random character generator',
    ],
  },
  {
    id: 'word-document-viewer',
    name: 'Open Word / Docs Online',
    description: 'View Microsoft Word (.docx, .doc) files online directly in your browser. Free, secure, and private.',
    fullDescription:
      'Upload and view DOCX and other text documents completely locally. Render headings, styling, paragraphs, and lists instantly without sending any data to the cloud.',
    categoryId: 'document-tools',
    category: 'Document Tools',
    family: 'document',
    icon: '👁️',
    available: true,
    howToSteps: [
      {
        name: 'Drop or select a .docx or text file',
        text: 'Drag a Microsoft Word (.docx) or plain-text file onto the upload dropzone.',
      },
      {
        name: 'Read formatted headings, lists, and tables',
        text: 'Document structure renders privately inside your browser with zero remote server transfer.',
      },
      {
        name: 'Copy extracted text or clean formatting',
        text: 'Highlight sections directly or copy plain text into another editor.',
      },
    ],
    keywords: [
      'word document viewer',
      'view docx online',
      'docx viewer free',
      'open word online',
      'free docs viewer',
      'read docx file online',
      'online docx reader',
      'view word files without office',
    ],
    faq: [
      {
        question: 'Is my document uploaded to a server?',
        answer:
          'No. The document is opened and rendered completely locally in your browser. Your data never leaves your computer, ensuring absolute privacy.',
      },
      {
        question: 'What file formats are supported?',
        answer:
          'This viewer supports Microsoft Word Document formats (.docx) and standard text formats directly.',
      },
      {
        question: 'Can I edit the Word document here?',
        answer:
          'Currently, this is a secure document reader. You can read, view formatting, copy text, or clean document styling, but editing the source file is not supported.',
      },
      {
        question: 'Is this viewer free to use?',
        answer:
          'Yes, it is 100% free with no registrations, no watermarks, and no usage limits.',
      },
    ],
  },
];
