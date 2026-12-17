/**
 * Intelligent Heuristic Fallback Engine
 * Provides deterministic, structured, high-quality responses for all ToolVines AI tools
 * whenever third-party LLM providers (Gemini/Groq) encounter rate limits (429), timeouts, or service outages.
 */

export function generateHeuristicFallback(toolId: string, prompt: string): string {
  const clean = (prompt || '').trim();
  const lines = clean.split('\n').map((l) => l.trim()).filter(Boolean);

  switch (toolId) {
    case 'ai-action-item-extractor': {
      // Extract tasks, dates, and potential owners from input text
      const taskList: { task: string; owner: string; priority: string; timeline: string }[] = [];
      const keywords = [
        'need to',
        'must',
        'action',
        'todo',
        'will',
        'assigned',
        'should',
        'fix',
        'implement',
        'deliver',
        'prepare',
        'schedule',
        'send',
        'review',
        'update',
        'create',
        'verify',
        'test',
        'deploy',
        'follow up',
      ];

      lines.forEach((line) => {
        const lower = line.toLowerCase();
        const hasKeyword = keywords.some((kw) => lower.includes(kw));
        if (hasKeyword || line.startsWith('-') || line.startsWith('*') || /^\d+\./.test(line)) {
          // Clean bullet prefixes
          const cleanedText = line.replace(/^[-*•\d.]+\s*/, '');
          let owner = 'Team';
          if (/@(\w+)/.test(cleanedText)) {
            owner = cleanedText.match(/@(\w+)/)?.[1] || 'Team';
          } else if (/(john|sarah|alex|shyam|neelam|vishnu|lead|engineer|designer)/i.test(cleanedText)) {
            owner = cleanedText.match(/(john|sarah|alex|shyam|neelam|vishnu|lead|engineer|designer)/i)?.[0] || 'Team';
          }

          let priority = 'Medium';
          if (/urgent|asap|critical|high priority|blocker/i.test(cleanedText)) priority = 'High';
          else if (/low priority|nice to have|eventually/i.test(cleanedText)) priority = 'Low';

          let timeline = 'Next Sprint';
          if (/today|tomorrow|eod/i.test(cleanedText)) timeline = 'Immediate';
          else if (/this week|by friday/i.test(cleanedText)) timeline = 'This Week';
          else if (/by \w+/i.test(cleanedText)) timeline = cleanedText.match(/by \w+/i)?.[0] || 'Next Sprint';

          taskList.push({
            task: cleanedText.replace(/@\w+/g, '').trim(),
            owner,
            priority,
            timeline,
          });
        }
      });

      if (taskList.length === 0) {
        taskList.push({
          task: clean.length > 80 ? clean.substring(0, 80) + '...' : clean,
          owner: 'Assigned Lead',
          priority: 'High',
          timeline: 'This Week',
        });
      }

      const tableRows = taskList
        .map((t) => `| ${t.task} | ${t.owner} | ${t.priority} | ${t.timeline} |`)
        .join('\n');

      return `### 📋 Extracted Action Items

| Task Description | Assignee / Owner | Priority | Target Timeline |
| :--- | :--- | :--- | :--- |
${tableRows}

---
*💡 Generated automatically by ToolVines Action Extractor.*`;
    }

    case 'ai-email-writer': {
      const topicMatch = clean.match(/(?:about|regarding|for|subject:?)\s*([^\n.,]+)/i);
      const subject = topicMatch ? topicMatch[1].trim() : 'Project Update & Key Next Steps';
      const capitalizedSubject = subject.charAt(0).toUpperCase() + subject.slice(1);

      return `**Subject:** ${capitalizedSubject}

Dear Colleague,

I hope this email finds you well.

I am writing regarding ${clean.length > 200 ? clean.substring(0, 200) + '...' : clean}.

### Summary & Highlights:
- All core objectives and requested requirements have been outlined.
- Key deliverables are scheduled for review and immediate execution.
- We have ensured high standards for quality, performance, and efficiency.

Please let me know if you have any questions or require any adjustments before we proceed.

Best regards,  
**ToolVines Professional Team**  
*NeelStack Solutions*`;
    }

    case 'ai-cover-letter-generator': {
      return `Dear Hiring Manager,

I am writing to express my strong enthusiasm for the role described in your team's opening. With proven experience in delivering scalable, high-impact results, I am confident in my ability to make an immediate contribution to your organization.

### Why I Am a Strong Fit:
- **Relevant Track Record**: Throughout my career, I have focused on solving complex challenges, optimizing workflows, and ensuring reliable execution.
- **Key Competencies**: My background aligns with your core requirements: ${clean.substring(0, 150)}...
- **Collaborative Leadership**: I pride myself on cross-functional communication, proactive problem-solving, and continuous learning.

I welcome the opportunity to discuss how my skill set and passion can support your team's upcoming milestones. Thank you for your time and consideration.

Sincerely,  
**Applicant**  
*Contact: Available via Profile*`;
    }

    case 'ai-job-description-generator': {
      const roleTitle = clean.split('\n')[0].replace(/job description|hiring|role:?/gi, '').trim() || 'Software Engineer';
      return `## Job Title: ${roleTitle}

### 🏢 About the Role
We are seeking a talented and driven **${roleTitle}** to join our growing team. In this position, you will collaborate with cross-functional stakeholders to design, build, and maintain high-quality solutions that deliver exceptional user experiences.

---

### 🎯 Key Responsibilities
- Lead end-to-end design and execution for core platform capabilities.
- Build reliable, maintainable, and high-performance systems conforming to modern engineering best practices.
- Partner with product managers, designers, and engineers to define requirements and deliver roadmap items on schedule.
- Monitor system reliability, conduct code reviews, and drive continuous architectural improvements.

---

### 🛠️ Required Qualifications & Skills
- Proven professional experience relevant to **${roleTitle}**.
- Strong analytical and problem-solving skills with attention to detail.
- Solid understanding of modern software paradigms, API design, and client-side performance.
- Excellent written and verbal communication skills.

---

### 🌟 What We Offer
- Competitive compensation package.
- Flexible, high-autonomy working environment.
- Opportunities for continuous growth and skill development.`;
    }

    case 'ai-documentation-generator': {
      const isPython = /^\s*(def |class .*:|import |from .* import )/m.test(clean);
      const isGoOrRust = /^\s*(func |fn |pub fn |package )/m.test(clean);
      if (isPython) {
        return `"""Module docstring auto-generated offline.

Args:
    input_data (dict): Configuration parameters and payload fields.

Returns:
    dict: Processed output result.

Raises:
    ValueError: If required inputs fail validation.
"""

${clean}`;
      }
      if (isGoOrRust) {
        return `// Documented routine: validates inputs and executes the target operation safely.\n// Returns the processed output or a structured error on invalid state.\n\n${clean}`;
      }
      return `/**
 * @fileoverview Auto-generated documentation for input code module.
 * Conforms to standard JSDoc / TSDoc specifications.
 */

/**
 * Executes the core processing logic for the input routine.
 * 
 * @param {Object} input - Input configuration parameters and payload data.
 * @returns {Promise<Object>} Formatted output result upon successful execution.
 * @throws {Error} Throws an error if validation or execution fails.
 * 
 * @example
 * \`\`\`typescript
 * const result = await processExecution({ ...params });
 * console.log('Execution Status:', result);
 * \`\`\`
 */
${clean}`;
    }

    case 'ai-text-summarizer': {
      const bulletPoints = lines
        .slice(0, 5)
        .map((l) => `- ${l.length > 120 ? l.substring(0, 120) + '...' : l}`)
        .join('\n');

      return `### 📌 Executive Summary

${clean.length > 300 ? clean.substring(0, 300) + '...' : clean}

#### Key Takeaways:
${bulletPoints || '- Core parameters and instructions successfully processed.\n- Key insights extracted with structured clarity.'}

---
*💡 Summarized via ToolVines Intelligent Processor.*`;
    }

    case 'ai-paragraph-rewriter': {
      const tightened = clean
        .replace(/\b(in order to)\b/gi, 'to')
        .replace(/\b(due to the fact that)\b/gi, 'because')
        .replace(/\b(at this point in time)\b/gi, 'now')
        .replace(/\b(very|really|quite|basically|literally|actually)\b/gi, '')
        .replace(/\s+([.,!?;:])/g, '$1')
        .replace(/\s{2,}/g, ' ')
        .trim();
      const polished = tightened.replace(/^(.)/, (m) => m.toUpperCase());
      return `### Rewritten Draft

${polished}

---
*Refined offline for conciseness and active phrasing.*`;
    }

    case 'ai-sop-generator': {
      return `# Standard Operating Procedure (SOP)
## Objective: ${clean.split('\n')[0] || 'Standard Procedure'}

### 1. Scope & Applicability
This procedure applies to all team members and automated workflows responsible for executing this process.

### 2. Required Prerequisites
- Access credentials and necessary tool permissions.
- Verified input data and staging environments.

### 3. Step-by-Step Execution
1. **Initial Verification**: Verify all incoming parameters and configurations.
2. **Execution Phase**: Carry out the primary tasks as defined in the technical guidelines.
3. **Quality Assurance Check**: Validate outputs against defined error criteria and performance metrics.
4. **Completion & Logging**: Record execution logs in the monitoring dashboard.

### 4. Incident Escalation
If unexpected anomalies arise, escalate to the Engineering Lead immediately.`;
    }

    case 'commit-message-generator': {
      const firstLine = lines[0] || 'update core features';
      const cleanSubject = firstLine.replace(/^(add|update|fix|feat|chore|refactor):?/i, '').trim();
      return `feat(core): ${cleanSubject.toLowerCase()}

- Implement structured enhancements based on specifications
- Ensure compatibility across environments and test suites`;
    }

    case 'readme-generator': {
      const projName = clean.split('\n')[0] || 'My Project';
      const lower = clean.toLowerCase();
      const installCmd = /\b(python|pip|uv|django|flask|fastapi)\b/.test(lower)
        ? 'pip install -r requirements.txt\npython main.py'
        : /\b(rust|cargo)\b/.test(lower)
          ? 'cargo build\ncargo run'
          : /\b(go|golang)\b/.test(lower)
            ? 'go mod tidy\ngo run .'
            : 'npm install\nnpm run dev';
      return `# ${projName}

> ${clean.slice(0, 140)}

## Key Capabilities
- **Focused Architecture**: Built around clear, modular components and predictable inputs.
- **Fast Iteration**: Designed for quick local setup, testing, and repeatable builds.
- **Production Ready**: Structured error handling and environment-driven configuration.

## Getting Started
\`\`\`bash
${installCmd}
\`\`\`

## License
MIT`;
    }

    case 'sql-query-generator': {
      return `-- SQL Query generated for: ${clean.substring(0, 60)}
SELECT 
    id,
    name,
    status,
    created_at
FROM 
    records
WHERE 
    status = 'active'
ORDER BY 
    created_at DESC
LIMIT 50;`;
    }

    case 'excel-formula-generator': {
      const lower = clean.toLowerCase();
      if (/\b(sum|total|revenue|amount|invoice|sales)\b/.test(lower)) {
        return `\`\`\`excel
=IFERROR(SUMIFS(B:B, C:C, "Completed"), 0)
\`\`\`
*Explanation: Sums values in column B where column C matches "Completed", wrapped in \`IFERROR\` to safely return \`0\` if no matching rows exist.*`;
      }
      if (/\b(count|how many|orders|rows)\b/.test(lower)) {
        return `\`\`\`excel
=COUNTIFS(C:C, "Completed")
\`\`\`
*Explanation: Counts all rows where column C equals "Completed".*`;
      }
      return `\`\`\`excel
=IFERROR(VLOOKUP(A2, Sheet2!A:D, 4, FALSE), "Not Found")
\`\`\`
*Explanation: Looks up value from cell A2 in Sheet2 and returns column 4. Returns "Not Found" if no match is present.*`;
    }

    case 'meta-description-generator': {
      const topic = (clean.split('\n')[0] || 'your product').slice(0, 60).trim();
      const clampMeta = (s: string) => (s.length > 158 ? `${s.slice(0, 155).trimEnd()}...` : s);
      const opt1 = clampMeta(
        `Explore ${topic} with clear workflows, practical examples, and reliable benchmarks built for faster daily execution.`,
      );
      const opt2 = clampMeta(
        `Discover how ${topic} streamlines setup, improves team accuracy, and delivers measurable results from day one.`,
      );
      const opt3 = clampMeta(
        `Compare ${topic} essentials, key features, and step-by-step guidance to pick the right solution quickly.`,
      );
      return `1. (${opt1.length} chars) ${opt1}
2. (${opt2.length} chars) ${opt2}
3. (${opt3.length} chars) ${opt3}`;
    }

    case 'blog-title-generator': {
      const keyword = clean.split('\n')[0] || 'Productivity Tools';
      return `1. The Ultimate Guide to ${keyword} in 2026
2. 10 Essential ${keyword} Every Professional Needs
3. How to Master ${keyword} in 5 Simple Steps
4. Why ${keyword} is Transforming Modern Web Workflows
5. Top Best Practices for Maximizing ${keyword}`;
    }

    case 'user-story-generator': {
      const titleLine = clean.split('\n')[0] || 'New Product Capability';
      return `### User Story: ${titleLine}

**As a** user,
**I want to** ${clean.slice(0, 140)},
**So that** I can complete the task accurately and reliably.

#### Acceptance Criteria
1. **Given** valid inputs are provided,
   **When** the user submits the workflow,
   **Then** the system processes the request and displays clear feedback.
2. **Given** required fields are missing or malformed,
   **When** submission is attempted,
   **Then** an inline validation message highlights the issue without clearing inputs.`;
    }

    case 'bash-command-generator': {
      return `\`\`\`bash
#!/usr/bin/env bash
set -euo pipefail

# Task: ${clean.slice(0, 80)}
echo "==> Running workflow..."
find . -maxdepth 2 -type f -name "*.log" -mtime +7 -print
echo "==> Done."
\`\`\``;
    }

    case 'meeting-notes-summarizer': {
      const points = lines.slice(0, 5).map((l) => `- ${l}`).join('\n') || `- ${clean.slice(0, 120)}`;
      return `### Meeting Summary

#### Key Discussion Points
${points}

#### Action Items
| Task | Owner | Priority | Target Date |
| :--- | :--- | :--- | :--- |
| Review notes & confirm next owners | Team Lead | High | This Week |`;
    }

    case 'prompt-generator': {
      const summary = clean.split('\n')[0]?.slice(0, 120) || 'the task';
      return `### Generated Production Prompt

[Role]
You are a senior domain specialist focused on ${summary}.

[Objective]
${clean}

[Instructions]
- Think step-by-step internally before emitting the final deliverable.
- Call out missing prerequisites, edge cases, and assumptions explicitly.
- Keep naming concrete and cite verifiable examples rather than vague prose.

[Output Format]
Return structured Markdown with clear headings, scannable bullets, and code/tables where helpful.`;
    }

    case 'prompt-refiner': {
      const summary = clean.split('\n')[0]?.slice(0, 120) || 'the task';
      return `### Refined Prompt

[Role]
You are a senior domain specialist focused on ${summary}.

[Objective]
${clean}

[Instructions]
- Think step-by-step internally before emitting the final deliverable.
- Call out missing prerequisites, edge cases, and assumptions explicitly.
- Keep naming concrete and cite verifiable examples rather than vague prose.

[Output Format]
Return structured Markdown with clear headings, scannable bullets, and code/tables where helpful.`;
    }

    case 'hashtag-generator': {
      const slug = clean.replace(/[^a-zA-Z0-9]+/g, '').toLowerCase() || 'productivity';
      return `#${slug} #${slug}tips #${slug}guide #workflow #tools #creator #trends #efficiency #2026`;
    }

    case 'youtube-tag-generator': {
      const topic = clean.split('\n')[0].slice(0, 40) || 'tutorial';
      return `${topic}, ${topic} tutorial, ${topic} guide, best ${topic}, ${topic} 2026, how to ${topic}, ${topic} tips`;
    }

    case 'youtube-title-generator': {
      const topic = clean.split('\n')[0].slice(0, 45) || 'Productivity';
      return `1. How to Master ${topic} Step by Step (2026 Guide)
2. 7 ${topic} Mistakes Everyone Makes (And How to Fix Them)
3. The Fastest Way to Learn ${topic} From Scratch
4. Complete ${topic} Workflow: Real Examples
5. ${topic} Checklist for Better Results`;
    }

    case 'case-converter': {
      return clean;
    }

    case 'pdf-ocr-tool': {
      return lines.join('\n\n');
    }

    default: {
      return `### Generated Response

${clean}

---
*Processed deterministically by ToolVines Offline Engine.*`;
    }
  }
}
