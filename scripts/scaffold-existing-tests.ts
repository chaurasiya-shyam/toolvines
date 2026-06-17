import { existsSync } from 'node:fs';
import { writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { tools } from '../lib/catalog/data';

function toPascalCase(value: string) {
  return value
    .split(/[^a-zA-Z0-9]+/)
    .filter(Boolean)
    .map((segment) => segment.charAt(0).toUpperCase() + segment.slice(1).toLowerCase())
    .join('');
}

const COMPONENT_MAPPINGS: Record<string, string> = {
  'pdf-page-extractor': 'PdfExtractor',
  'doc-text-cleaner': 'TextCleaner',
  'word-counter-pro': 'WordCounter',
  'ai-text-summarizer': 'TextSummarizer',
  'ai-paragraph-rewriter': 'ParagraphRewriter',
};

async function main() {
  let createdCount = 0;
  let skippedCount = 0;

  for (const tool of tools) {
    const pascalName = toPascalCase(tool.id);
    const componentDirName = tool.family === 'calculator' ? 'calculators' : (tool.family === 'utility' ? 'utilities' : tool.family);
    const targetDir = path.resolve(process.cwd(), 'components', 'tools', componentDirName);
    const testPath = path.join(targetDir, `${pascalName}.test.tsx`);

    // Determine the actual component name to import
    let componentName = COMPONENT_MAPPINGS[tool.id];
    if (!componentName) {
      if (tool.family === 'developer' && tool.id !== 'url-encoder') {
        componentName = 'JsonWorkbench';
      } else {
        componentName = pascalName;
      }
    }

    const content = `import { defineToolTests } from '@/test-utils/tool-test-factory';\nimport ${componentName} from './${componentName}';\n\ndefineToolTests({\n  Component: ${componentName},\n  toolId: '${tool.id}',\n});\n`;

    await mkdir(targetDir, { recursive: true });
    // Overwrite existing files to fix incorrect imports
    await writeFile(testPath, content, 'utf8');
    createdCount++;
  }

  console.log(`Scaffold complete: ${createdCount} tests created/updated.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
