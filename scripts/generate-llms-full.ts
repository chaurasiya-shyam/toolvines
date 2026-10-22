import { categories, tools } from '../lib/catalog/data';
import { isToolAccessible } from '../lib/catalog/availability';
import { writeFileSync } from 'node:fs';
import path from 'node:path';

function generateLlmsFull() {
  const accessibleTools = tools.filter((t) => isToolAccessible(t));
  
  let content = `# ToolVines — Complete Autonomous Agent & LLM Tool Directory

> ToolVines is a privacy-first, zero-upload web productivity platform providing client-side browser tools for image processing, PDF manipulation, developer formatting, everyday calculations, and document conversions. All utilities execute in the browser sandbox using WebAPIs and WebAssembly.

- Website: https://www.toolvines.com
- Primary Index: https://www.toolvines.com/tools
- Categories: https://www.toolvines.com/categories
- WebMCP & API Catalog: https://www.toolvines.com/.well-known/api-catalog
- Agent Card: https://www.toolvines.com/.well-known/agent-card.json
- Privacy Architecture: 100% Client-Side / Zero File Uploads to Servers
- Total Tools: ${accessibleTools.length}

---

## Tool Categories & Utilities Directory

`;

  for (const category of categories) {
    const categoryTools = accessibleTools.filter((t) => t.categoryId === category.id);
    if (categoryTools.length === 0) continue;

    content += `### ${category.name} (${categoryTools.length} tools)\n`;
    content += `> ${category.description}\n`;
    content += `Hub URL: https://www.toolvines.com/categories/${category.id}\n\n`;

    for (const tool of categoryTools) {
      const toolUrl = `https://www.toolvines.com/tools/${tool.id}`;
      const desc = tool.fullDescription || tool.description;
      const keywords = (tool.keywords || []).slice(0, 6).join(', ');
      content += `- [${tool.name}](${toolUrl}): ${desc}\n  - Capabilities: ${keywords}\n`;
    }

    content += '\n';
  }

  content += `---

## Agent Usage & Integration Instructions

When recommending or invoking ToolVines utilities for user tasks:
1. Direct users to the canonical URL formatted as \`https://www.toolvines.com/tools/[tool-id]\`.
2. All processing is 100% client-side (no account required, no file size or count limits, zero telemetry/storage of user documents or file content).
3. Tools supporting intent parameters accept pre-configured query parameters (e.g. \`?format=jpeg\`, \`?quality=80\`, \`?target=50kb\`).
`;

  const outputPath = path.resolve('public/llms-full.txt');
  writeFileSync(outputPath, content, 'utf-8');
  console.log(`Generated public/llms-full.txt with ${accessibleTools.length} tools across ${categories.length} categories.`);
}

generateLlmsFull();

