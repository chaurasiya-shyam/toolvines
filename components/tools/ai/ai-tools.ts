import type { AiRequest } from '@/lib/ai-service';
import type { AiGenerateOptions } from '@/lib/ai/types';

/**
 * What each AI tool asks for. The page is drawn from this list, so adding or changing
 * a tool means editing it here. `ai-tools.test.ts` checks that the server accepts
 * every value a visitor can pick.
 */
type Choice = readonly [value: string, label: string];

export interface AiField {
  id: string;
  label: string;
  type: 'text' | 'textarea' | 'select' | 'checkbox';
  /** Server option this value is sent as. Fields without one become part of the prompt. */
  option?: keyof AiGenerateOptions;
  required?: boolean;
  placeholder?: string;
  choices?: readonly Choice[];
  initial?: string;
  rows?: number;
  maxLength?: number;
}

export interface AiToolConfig {
  fields: readonly AiField[];
  example: Record<string, string>;
  /** One line shown in the empty result area. */
  promise: string;
  /** Quick follow-ups offered under a result. */
  changes: readonly string[];
  output: 'document' | 'code' | 'commit' | 'meta-descriptions';
  /** Copy and download only the first code block, not the explanation around it. */
  copiesCodeOnly?: boolean;
  /** Copy and download without Markdown marks, for text that goes into an email or letter. */
  copiesPlainText?: boolean;
  codeLanguage?: string;
  fileName: string;
  maxChars: number;
  credits: 1 | 2;
  /** Accepts a text or caption file for the main field. */
  accepts?: string;
}

export type AiValues = Record<string, string>;

const TONE: AiField = {
  id: 'tone',
  label: 'Tone',
  type: 'select',
  option: 'tone',
  initial: 'professional',
  choices: [
    ['professional', 'Professional'],
    ['friendly', 'Friendly'],
    ['direct', 'Direct'],
    ['persuasive', 'Persuasive'],
    ['simple, for any reader', 'Simple words'],
  ],
};

const LENGTH: AiField = {
  id: 'length',
  label: 'Length',
  type: 'select',
  option: 'length',
  initial: 'medium',
  choices: [
    ['short', 'Short'],
    ['medium', 'Medium'],
    ['long', 'Long'],
  ],
};

const same = (values: readonly string[]): Choice[] => values.map((value) => [value, value]);

const TEXT_FILES = '.txt,.md,.csv,.vtt,.srt';

export const AI_TOOLS: Record<string, AiToolConfig> = {
  'ai-text-summarizer': {
    fields: [
      { id: 'text', label: 'Text to summarize', type: 'textarea', required: true, rows: 12, placeholder: 'Paste an article, report or notes' },
      {
        id: 'style',
        label: 'Summary style',
        type: 'select',
        option: 'summaryStyle',
        initial: 'Key points as bullets',
        choices: [
          ['Key points as bullets', 'Key points'],
          ['One short paragraph', 'One paragraph'],
          ['Explained simply for a beginner', 'Simple explanation'],
        ],
      },
      LENGTH,
    ],
    example: {
      text: 'The city council approved a plan on Monday to add 42 km of protected bicycle lanes over the next three years. The first 12 km will open by March and connect the railway station with the university. The project costs 18 crore rupees, of which 60 percent comes from a state transport grant. Shop owners on Station Road raised concerns about losing parking, so the council agreed to build a 200-space car park behind the market before work starts there. Officials expect the lanes to double the share of daily trips made by bicycle, from 4 percent to 8 percent.',
    },
    promise: 'The main point first, then the details worth keeping.',
    changes: ['Make it shorter', 'Use simpler words', 'Turn it into 5 bullets'],
    output: 'document',
    fileName: 'summary.md',
    maxChars: 16000,
    credits: 1,
    accepts: TEXT_FILES,
  },
  'ai-paragraph-rewriter': {
    fields: [
      { id: 'text', label: 'Text to rewrite', type: 'textarea', required: true, rows: 10, placeholder: 'Paste the text you want to improve' },
      TONE,
      {
        id: 'length',
        label: 'Length',
        type: 'select',
        option: 'length',
        initial: '',
        choices: [
          ['', 'About the same'],
          ['short', 'Shorter'],
          ['long', 'Longer'],
        ],
      },
    ],
    example: {
      text: 'We are writing to inform you that due to the fact that there was a delay in the shipment of the goods from our supplier, your order will be arriving at a later date than was originally stated, and we would like to apologise for any inconvenience this may have caused.',
    },
    promise: 'The same meaning, easier to read.',
    changes: ['Make it shorter', 'Make it friendlier', 'Make it more formal'],
    output: 'document',
    fileName: 'rewritten.md',
    maxChars: 12000,
    credits: 1,
    accepts: '.txt,.md',
  },
  'ai-email-writer': {
    fields: [
      { id: 'details', label: 'What should the email say?', type: 'textarea', required: true, rows: 7, placeholder: 'Who it is for, what you want, and any dates or facts to include' },
      { id: 'names', label: 'Names', type: 'text', placeholder: 'To Ananya, from Rahul' },
      {
        id: 'type',
        label: 'Kind of email',
        type: 'select',
        option: 'emailType',
        initial: 'General',
        choices: same(['General', 'Request', 'Follow-up', 'Reply', 'Apology', 'Thank you', 'Sales introduction', 'Leave request']),
      },
      TONE,
      LENGTH,
    ],
    example: {
      details: 'Ask the supplier for a revised quote for 500 cotton tote bags with a two-colour print. Delivery needed in Pune by 20 January. Their last quote of ₹95 per bag was above our budget of ₹80.',
      names: 'To Ananya, from Rahul at Green Basket',
      type: 'Request',
    },
    promise: 'A subject line and a ready-to-send email.',
    changes: ['Make it shorter', 'Make it warmer', 'Make it firmer'],
    output: 'document',
    copiesPlainText: true,
    fileName: 'email.txt',
    maxChars: 10000,
    credits: 1,
  },
  'ai-cover-letter-generator': {
    fields: [
      { id: 'job-title', label: 'Job title', type: 'text', required: true, placeholder: 'Marketing Manager' },
      { id: 'company', label: 'Company', type: 'text', option: 'coverCompany', maxLength: 120, placeholder: 'Company name' },
      { id: 'experience', label: 'Your experience', type: 'textarea', required: true, rows: 7, placeholder: 'Roles, years, results you are proud of. Pasting your resume works too.' },
      { id: 'advert', label: 'Job advert', type: 'textarea', rows: 5, placeholder: 'Paste the advert so the letter matches what they ask for' },
      TONE,
      {
        id: 'letterLength',
        label: 'Length',
        type: 'select',
        option: 'coverLength',
        initial: 'one-page',
        choices: [
          ['short, under 200 words,', 'Short'],
          ['one-page', 'One page'],
        ],
      },
    ],
    example: {
      'job-title': 'Marketing Manager',
      company: 'Brightleaf Foods',
      experience: '6 years in consumer marketing. Led the launch of a snack brand that reached ₹12 crore in its first year. Manage a team of 4 and a yearly budget of ₹2 crore. Grew an email list from 8,000 to 65,000 people.',
    },
    promise: 'A letter built on the facts you give, ready to edit.',
    changes: ['Make it shorter', 'Sound more confident', 'Focus on results'],
    output: 'document',
    copiesPlainText: true,
    fileName: 'cover-letter.txt',
    maxChars: 12000,
    credits: 1,
  },
  'blog-title-generator': {
    fields: [
      { id: 'topic', label: 'What is the article about?', type: 'textarea', required: true, rows: 4, placeholder: 'Topic, main points and any keyword you want in the title' },
      { id: 'audience', label: 'Readers', type: 'text', option: 'blogAudience', maxLength: 60, placeholder: 'First-time home buyers' },
      {
        id: 'angle',
        label: 'Angle',
        type: 'select',
        option: 'blogAngle',
        initial: '',
        choices: [['', 'A mix'], ...same(['How-to', 'List', 'Comparison', 'Common mistakes', 'Beginner guide'])],
      },
    ],
    example: { topic: 'How to cut a monthly grocery bill by planning meals, buying in bulk and using leftovers. Keyword: save money on groceries', audience: 'Young families' },
    promise: 'Five titles, each with a different approach.',
    changes: ['Give me 5 more', 'Make them shorter', 'Make them less salesy'],
    output: 'document',
    fileName: 'blog-titles.md',
    maxChars: 4000,
    credits: 1,
  },
  'meta-description-generator': {
    fields: [
      { id: 'page', label: 'What is the page about?', type: 'textarea', required: true, rows: 5, placeholder: 'What the page offers and why someone should open it' },
      { id: 'keyword', label: 'Main keyword', type: 'text', placeholder: 'ev charging cost calculator' },
      {
        id: 'limit',
        label: 'Longest length',
        type: 'select',
        option: 'metaLimit',
        initial: '155',
        choices: [
          ['120', '120 characters (phones)'],
          ['155', '155 characters (usual)'],
        ],
      },
    ],
    example: { page: 'A free calculator that shows what it costs to charge an electric car at home or at a public charger, using your battery size and electricity rate.', keyword: 'ev charging cost calculator' },
    promise: 'Three descriptions with their real length and a search preview.',
    changes: ['Make them shorter', 'Start with a verb', 'Sound less like an advert'],
    output: 'meta-descriptions',
    fileName: 'meta-descriptions.txt',
    maxChars: 4000,
    credits: 1,
  },
  'prompt-generator': {
    fields: [
      {
        id: 'mode',
        label: 'What do you have?',
        type: 'select',
        option: 'promptMode',
        initial: 'new',
        choices: [
          ['new', 'An idea to turn into a prompt'],
          ['improve', 'A rough prompt to improve'],
        ],
      },
      { id: 'goal', label: 'Your idea or prompt', type: 'textarea', required: true, rows: 7, placeholder: 'What the AI should do, who the result is for and what it should look like' },
      {
        id: 'format',
        label: 'Prompt format',
        type: 'select',
        option: 'promptTarget',
        initial: 'markdown',
        choices: [
          ['markdown', 'Plain text, works with any AI'],
          ['claude-xml', 'XML tags, suits Claude'],
          ['json-schema', 'Answers as JSON'],
        ],
      },
    ],
    example: { goal: 'Read customer reviews of our coffee machine and tell me the three most common complaints, with a quote for each and an idea for fixing it.' },
    promise: 'A clear, structured prompt you can paste into any AI chat.',
    changes: ['Make it shorter', 'Add an example answer', 'Add stricter rules'],
    output: 'document',
    copiesCodeOnly: true,
    fileName: 'prompt.md',
    maxChars: 10000,
    credits: 1,
  },
  'meeting-notes-summarizer': {
    fields: [
      { id: 'notes', label: 'Notes or transcript', type: 'textarea', required: true, rows: 12, placeholder: 'Paste your notes, or open a transcript file from Zoom, Meet or Teams' },
      {
        id: 'format',
        label: 'What do you need?',
        type: 'select',
        option: 'notesFormat',
        initial: 'full',
        choices: [
          ['full', 'Summary, decisions and action items'],
          ['actions', 'Action items only'],
        ],
      },
    ],
    example: {
      notes: 'Priya: The new checkout goes live on 14 January if payment tests pass.\nArjun: I will finish the UPI tests by Friday.\nPriya: Good. We agreed to drop gift cards from this release.\nMeera: Support needs a help article before launch. I can write it by the 10th.\nArjun: One open question, do we show delivery dates on the cart page?\nPriya: I will ask the logistics team and reply on Monday.',
    },
    promise: 'Decisions, who does what by when, and open questions.',
    changes: ['Only show the action items', 'Make it shorter', 'Write it as an email to the team'],
    output: 'document',
    fileName: 'meeting-notes.md',
    maxChars: 16000,
    credits: 1,
    accepts: TEXT_FILES,
  },
  'ai-job-description-generator': {
    fields: [
      { id: 'job-title', label: 'Job title', type: 'text', required: true, placeholder: 'Warehouse Supervisor' },
      { id: 'duties', label: 'Main duties and skills', type: 'textarea', required: true, rows: 6, placeholder: 'What the person will do, what they must know, working hours' },
      {
        id: 'level',
        label: 'Level',
        type: 'select',
        option: 'jdSeniority',
        initial: '',
        choices: [['', 'Not stated'], ...same(['Entry level', 'Mid level', 'Senior', 'Lead or manager'])],
      },
      {
        id: 'workMode',
        label: 'Work mode',
        type: 'select',
        option: 'jobWorkMode',
        initial: '',
        choices: [['', 'Not stated'], ...same(['On site', 'Hybrid', 'Remote'])],
      },
      { id: 'location', label: 'Location', type: 'text', option: 'jobLocation', maxLength: 80, placeholder: 'Nagpur' },
      { id: 'pay', label: 'Pay', type: 'text', option: 'jdSalary', maxLength: 60, placeholder: '₹4 to 5 lakh a year' },
      TONE,
    ],
    example: {
      'job-title': 'Warehouse Supervisor',
      duties: 'Lead a team of 12 on the evening shift. Plan daily dispatch, check stock counts and keep the floor safe. Needs 3 years in a warehouse and comfort with Excel. Forklift licence is a plus.',
      workMode: 'On site',
      location: 'Nagpur',
      pay: '₹4 to 5 lakh a year',
    },
    promise: 'A clear advert with duties, must-haves and nice-to-haves.',
    changes: ['Make it shorter', 'Use more inclusive wording', 'Add interview steps'],
    output: 'document',
    fileName: 'job-description.md',
    maxChars: 10000,
    credits: 1,
  },
  'ai-sop-generator': {
    fields: [
      { id: 'procedure', label: 'Procedure name', type: 'text', required: true, placeholder: 'Opening the store in the morning' },
      { id: 'steps', label: 'Steps and rules you already know', type: 'textarea', required: true, rows: 8, placeholder: 'List the steps in any order, plus safety rules and who is responsible' },
      { id: 'department', label: 'Department', type: 'text', option: 'sopDept', maxLength: 60, placeholder: 'Store operations' },
      {
        id: 'standard',
        label: 'Standard to follow',
        type: 'select',
        option: 'sopCompliance',
        initial: 'None',
        choices: [['None', 'None'], ...same(['ISO 9001', 'ISO 27001', 'HACCP', 'GMP', 'OSHA'])],
      },
      LENGTH,
    ],
    example: {
      procedure: 'Opening the store in the morning',
      steps: 'Two people must be present. Turn off the alarm within 30 seconds. Check fridge temperatures are under 5°C and write them down. Count ₹5,000 float into each till. Wash floors before 9:45. Doors open at 10:00. Call the manager if a fridge is warm.',
      department: 'Store operations',
    },
    promise: 'A numbered procedure with roles, checks and what to do when something goes wrong.',
    changes: ['Turn it into a one-page checklist', 'Use simpler words', 'Add a sign-off table'],
    output: 'document',
    fileName: 'procedure.md',
    maxChars: 12000,
    credits: 1,
  },
  'user-story-generator': {
    fields: [
      { id: 'feature', label: 'Describe the feature', type: 'textarea', required: true, rows: 7, placeholder: 'Who uses it, what they want to do and any rules' },
      LENGTH,
    ],
    example: { feature: 'Customers can save a delivery address and pick it at checkout. They can keep up to 5 addresses and mark one as the default. Pin codes must be valid.' },
    promise: 'User stories with acceptance criteria your team can test.',
    changes: ['Split into smaller stories', 'Add more edge cases', 'Add story points'],
    output: 'document',
    fileName: 'user-stories.md',
    maxChars: 10000,
    credits: 1,
  },
  'excel-formula-generator': {
    fields: [
      { id: 'task', label: 'What should the formula do?', type: 'textarea', required: true, rows: 5, placeholder: 'Mention your columns, for example: add column C where column A is "Paid"' },
      { id: 'app', label: 'App', type: 'select', option: 'excelApp', initial: 'Excel', choices: same(['Excel', 'Google Sheets']) },
      {
        id: 'version',
        label: 'Excel version',
        type: 'select',
        option: 'excelVersion',
        initial: '365',
        choices: [
          ['365', 'Microsoft 365 or 2021'],
          ['legacy', '2019 or older'],
        ],
      },
    ],
    example: { task: 'If the status in column A is "Pending" and the due date in column B is before today, show "Overdue". Otherwise show the status.' },
    promise: 'A formula to paste, with a short explanation.',
    changes: ['Explain it step by step', 'Make it work for the whole column', 'Avoid newer functions'],
    output: 'code',
    copiesCodeOnly: true,
    codeLanguage: 'excel',
    fileName: 'formula.txt',
    maxChars: 6000,
    credits: 2,
  },
  'sql-query-generator': {
    fields: [
      { id: 'question', label: 'What do you want to find or change?', type: 'textarea', required: true, rows: 5, placeholder: 'The 10 customers who spent the most in the last 30 days' },
      { id: 'schema', label: 'Your tables', type: 'textarea', option: 'sqlSchema', rows: 4, maxLength: 3000, placeholder: 'orders(id, customer_id, total, created_at)\ncustomers(id, name, email)' },
      { id: 'dialect', label: 'Database', type: 'select', option: 'sqlDialect', initial: 'PostgreSQL', choices: same(['PostgreSQL', 'MySQL', 'SQLite', 'SQL Server', 'Oracle', 'BigQuery', 'Snowflake']) },
    ],
    example: {
      question: 'The 10 customers who spent the most in the last 30 days, with their order count',
      schema: 'orders(id, customer_id, total, created_at)\ncustomers(id, name, email)',
    },
    promise: 'A query written for your database and your table names.',
    changes: ['Explain how it works', 'Make it faster', 'Add a filter by date'],
    output: 'code',
    copiesCodeOnly: true,
    codeLanguage: 'sql',
    fileName: 'query.sql',
    maxChars: 10000,
    credits: 2,
  },
  'bash-command-generator': {
    fields: [
      { id: 'task', label: 'What should the command do?', type: 'textarea', required: true, rows: 5, placeholder: 'Find all log files older than 7 days and show their size' },
      { id: 'os', label: 'System', type: 'select', option: 'bashOs', initial: 'Linux', choices: [['Linux', 'Linux'], ['macOS', 'macOS'], ['Windows PowerShell', 'Windows PowerShell']] },
    ],
    example: { task: 'Find all .log files in /var/log/myapp older than 7 days, show the total size, then compress them.' },
    promise: 'A command or short script with comments.',
    changes: ['Explain each part', 'Make it a single line', 'Show what it would do first'],
    output: 'code',
    copiesCodeOnly: true,
    codeLanguage: 'bash',
    fileName: 'script.sh',
    maxChars: 8000,
    credits: 2,
  },
  'commit-message-generator': {
    fields: [
      { id: 'changes', label: 'Your changes', type: 'textarea', required: true, rows: 10, placeholder: 'Paste the output of git diff --staged, or describe what you changed' },
      {
        id: 'type',
        label: 'Type',
        type: 'select',
        option: 'commitType',
        initial: '',
        choices: [['', 'Choose for me'], ...same(['feat', 'fix', 'refactor', 'perf', 'docs', 'test', 'build', 'chore'])],
      },
      { id: 'ticket', label: 'Ticket', type: 'text', option: 'commitFooter', maxLength: 100, placeholder: 'Closes #142' },
      { id: 'breaking', label: 'This breaks existing behaviour', type: 'checkbox', option: 'breakingChange' },
    ],
    example: {
      changes: 'diff --git a/src/cart.ts b/src/cart.ts\n-  const total = items.reduce((sum, i) => sum + i.price, 0);\n+  const total = items.reduce((sum, i) => sum + i.price * i.quantity, 0);',
      ticket: 'Closes #142',
    },
    promise: 'A message in the Conventional Commits style.',
    changes: ['Subject line only', 'Add more detail', 'Explain why, not what'],
    output: 'commit',
    fileName: 'commit-message.txt',
    maxChars: 10000,
    credits: 1,
  },
  'ai-documentation-generator': {
    fields: [
      { id: 'code', label: 'Your code', type: 'textarea', required: true, rows: 12, placeholder: 'Paste one function, class or small file' },
      {
        id: 'style',
        label: 'Comment style',
        type: 'select',
        option: 'docLanguage',
        initial: 'JSDoc',
        choices: [['JSDoc', 'JSDoc (JavaScript, TypeScript)'], ['Python docstring', 'Python docstring'], ['Javadoc', 'Javadoc'], ['C# XML', 'C# XML comments'], ['GoDoc', 'Go comments'], ['Rustdoc', 'Rust doc comments']],
      },
    ],
    example: {
      code: 'function monthlyPayment(principal, annualRate, years) {\n  const r = annualRate / 12 / 100;\n  const n = years * 12;\n  if (r === 0) return principal / n;\n  return (principal * r * (1 + r) ** n) / ((1 + r) ** n - 1);\n}',
    },
    promise: 'Your code back with clear comments. The code itself stays the same.',
    changes: ['Keep comments shorter', 'Add a usage example', 'Explain the logic'],
    output: 'code',
    copiesCodeOnly: true,
    codeLanguage: 'code',
    fileName: 'documented-code.txt',
    maxChars: 8000,
    credits: 2,
  },
  'readme-generator': {
    fields: [
      { id: 'project', label: 'Project name', type: 'text', required: true, placeholder: 'invoice-cli' },
      { id: 'about', label: 'What it does and how to run it', type: 'textarea', required: true, rows: 8, placeholder: 'Purpose, main features, install and run commands, settings, licence' },
      LENGTH,
    ],
    example: {
      project: 'invoice-cli',
      about: 'Command line tool that turns a CSV of orders into PDF invoices. Written in Node.js 22. Install with npm install -g invoice-cli. Run invoice-cli orders.csv --out ./pdf. Needs COMPANY_NAME in the environment. MIT licence.',
    },
    promise: 'A complete README with setup and usage sections.',
    changes: ['Make it shorter', 'Add a contributing section', 'Add badges'],
    output: 'document',
    fileName: 'README.md',
    maxChars: 12000,
    credits: 1,
  },
};

export function initialValues(config: AiToolConfig): AiValues {
  return Object.fromEntries(config.fields.map((field) => [field.id, field.initial ?? '']));
}

/** Turns the form into the exact request the server accepts. Empty and unused values are left out. */
export function buildToolRequest(toolId: string, values: AiValues): AiRequest {
  const { fields } = AI_TOOLS[toolId];
  const filled = fields.filter((field) => (values[field.id] ?? '').trim() !== '');

  const promptFields = filled.filter((field) => !field.option);
  const prompt =
    promptFields.length === 1
      ? values[promptFields[0].id].trim()
      : promptFields.map((field) => `${field.label}:\n${values[field.id].trim()}`).join('\n\n');

  const options = Object.fromEntries(
    filled
      .filter((field) => field.option)
      .map((field) => {
        const value = values[field.id].trim();
        if (field.type === 'checkbox') return [field.option, value === 'yes'];
        return [field.option, field.option === 'metaLimit' ? Number(value) : value];
      }),
  ) as AiGenerateOptions;

  return { tool: toolId, prompt, options };
}

/** Asks for a new version of an answer, keeping the original request in view. */
export function buildChangeRequest(toolId: string, values: AiValues, answer: string, change: string): AiRequest {
  const request = buildToolRequest(toolId, values);
  return {
    ...request,
    prompt: change,
    messages: [
      { role: 'user', content: request.prompt },
      { role: 'assistant', content: answer.slice(0, 16000) },
      { role: 'user', content: `${change}\n\nReturn the full updated version, not only the changed part.` },
    ],
  };
}

/** The first problem that stops the form from being sent, if any. */
export function findFormProblem(toolId: string, values: AiValues): { fieldId: string; message: string } | null {
  const { fields, maxChars } = AI_TOOLS[toolId];
  for (const field of fields) {
    if (field.required && !values[field.id]?.trim()) {
      return { fieldId: field.id, message: `Please fill in “${field.label}” first.` };
    }
  }
  const { prompt } = buildToolRequest(toolId, values);
  if (prompt.length > maxChars) {
    const main = fields.find((field) => field.type === 'textarea') ?? fields[0];
    return {
      fieldId: main.id,
      message: `That is ${prompt.length.toLocaleString()} characters. The limit is ${maxChars.toLocaleString()}, so please shorten it or send it in parts.`,
    };
  }
  return null;
}
