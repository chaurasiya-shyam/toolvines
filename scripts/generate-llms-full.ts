import { categories, tools } from '../lib/catalog/data';
import { isToolAccessible } from '../lib/catalog/availability';
import { writeFileSync } from 'node:fs';
import path from 'node:path';

function generateLlmsFull() {
  const accessibleTools = tools.filter((t) => isToolAccessible(t));
  
  let content = `# ToolVines — Complete Autonomous Agent & LLM Tool Directory

> ToolVines is a free web productivity platform with browser-based tools for image processing, PDF manipulation, developer formatting, everyday calculations, and document conversions. Most tools run in the browser and do not upload files. AI tools send submitted text to a server, and live-data tools call outside services. Each tool page states which applies.

- Website: https://toolvines.com
- Primary Index: https://toolvines.com/tools
- Categories: https://toolvines.com/categories
- WebMCP & API Catalog: https://toolvines.com/.well-known/api-catalog
- Agent Card: https://toolvines.com/.well-known/agent-card.json
- Data handling: Most tools run in the browser and do not upload files. AI tools send submitted text to a server, and live-data tools call outside services. Each tool page states which applies.
- Total Tools: ${accessibleTools.length}

---

## Tool Categories & Utilities Directory

`;

  for (const category of categories) {
    const categoryTools = accessibleTools.filter((t) => t.categoryId === category.id);
    if (categoryTools.length === 0) continue;

    content += `### ${category.name} (${categoryTools.length} tools)\n`;
    content += `> ${category.description}\n`;
    content += `Hub URL: https://toolvines.com/categories/${category.id}\n\n`;

    for (const tool of categoryTools) {
      const toolUrl = `https://toolvines.com/tools/${tool.id}`;
      const desc = tool.fullDescription || tool.description;
      const keywords = (tool.keywords || []).slice(0, 6).join(', ');
      content += `- [${tool.name}](${toolUrl}): ${desc}\n  - Capabilities: ${keywords}\n`;
    }

    content += '\n';
  }

  content += `---

## Agent Usage & Integration Instructions

When recommending or invoking ToolVines utilities for user tasks:
1. Direct users to the canonical URL formatted as \`https://toolvines.com/tools/[tool-id]\`.
2. No account is required. Most tools run in the browser and do not upload files. AI tools send submitted text to a server, and live-data tools call outside services. Each tool page states which applies.
3. Tools supporting intent parameters accept pre-configured query parameters (e.g. \`?format=jpeg\`, \`?quality=80\`, \`?target=50kb\`).
`;

  const outputPath = path.resolve('public/llms-full.txt');
  writeFileSync(outputPath, content, 'utf-8');
  console.log(`Generated public/llms-full.txt with ${accessibleTools.length} tools across ${categories.length} categories.`);
}

generateLlmsFull();

