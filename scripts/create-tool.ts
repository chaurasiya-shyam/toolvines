import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { tools } from '../lib/catalog/data';

type Family = 'pdf' | 'image' | 'document' | 'ai' | 'calculator' | 'utility' | 'developer';

type FamilyConfig = {
  family: Family;
  defaultCategoryId: string;
  defaultCategoryLabel: string;
  catalogToolsFile: string;
  componentDir: string;
  componentImportBase: string;
  rendererRegistryFile: string;
};

const FAMILY_CONFIGS: Record<Family, FamilyConfig> = {
  pdf: {
    family: 'pdf',
    defaultCategoryId: 'pdf-tools',
    defaultCategoryLabel: 'PDF Tools',
    catalogToolsFile: 'lib/catalog/tools/pdf-tools.ts',
    componentDir: 'components/tools/pdf',
    componentImportBase: '@/components/tools/pdf',
    rendererRegistryFile: 'components/tools/pdf/registry.tsx',
  },
  image: {
    family: 'image',
    defaultCategoryId: 'image-tools',
    defaultCategoryLabel: 'Image Tools',
    catalogToolsFile: 'lib/catalog/tools/image-tools.ts',
    componentDir: 'components/tools/image',
    componentImportBase: '@/components/tools/image',
    rendererRegistryFile: 'components/tools/image/registry.tsx',
  },
  document: {
    family: 'document',
    defaultCategoryId: 'document-tools',
    defaultCategoryLabel: 'Document Tools',
    catalogToolsFile: 'lib/catalog/tools/document-tools.ts',
    componentDir: 'components/tools/document',
    componentImportBase: '@/components/tools/document',
    rendererRegistryFile: 'components/tools/document/registry.tsx',
  },
  ai: {
    family: 'ai',
    defaultCategoryId: 'ai-tools',
    defaultCategoryLabel: 'AI Tools',
    catalogToolsFile: 'lib/catalog/tools/ai-tools.ts',
    componentDir: 'components/tools/ai',
    componentImportBase: '@/components/tools/ai',
    rendererRegistryFile: 'components/tools/ai/registry.tsx',
  },
  calculator: {
    family: 'calculator',
    defaultCategoryId: 'calculators',
    defaultCategoryLabel: 'Calculators',
    catalogToolsFile: 'lib/catalog/tools/calculators.ts',
    componentDir: 'components/tools/calculators',
    componentImportBase: '@/components/tools/calculators',
    rendererRegistryFile: 'components/tools/calculators/registry.tsx',
  },
  utility: {
    family: 'utility',
    defaultCategoryId: 'utilities',
    defaultCategoryLabel: 'Utilities',
    catalogToolsFile: 'lib/catalog/tools/utilities.ts',
    componentDir: 'components/tools/utilities',
    componentImportBase: '@/components/tools/utilities',
    rendererRegistryFile: 'components/tools/utilities/registry.tsx',
  },
  developer: {
    family: 'developer',
    defaultCategoryId: 'developer-tools',
    defaultCategoryLabel: 'Developer Tools',
    catalogToolsFile: 'lib/catalog/tools/utilities.ts',
    componentDir: 'components/tools/developer',
    componentImportBase: '@/components/tools/developer',
    rendererRegistryFile: 'components/tools/developer/registry.tsx',
  },
};

type CreateToolInput = {
  id: string;
  name: string;
  family: Family;
  categoryId: string;
  categoryLabel: string;
  description: string;
  fullDescription: string;
  keywords: string[];
};

function parseArgs(argv: string[]): Record<string, string> {
  const result: Record<string, string> = {};

  for (const arg of argv) {
    if (!arg.startsWith('--')) {
      continue;
    }

    const [rawKey, ...valueParts] = arg.slice(2).split('=');
    const key = rawKey.trim();
    const value = valueParts.join('=').trim();

    if (!key || !value) {
      continue;
    }

    result[key] = value;
  }

  return result;
}

function toPascalCase(value: string) {
  return value
    .split(/[^a-zA-Z0-9]+/)
    .filter(Boolean)
    .map((segment) => segment.charAt(0).toUpperCase() + segment.slice(1).toLowerCase())
    .join('');
}

function toCamelCase(value: string) {
  const pascal = toPascalCase(value);
  return pascal ? pascal.charAt(0).toLowerCase() + pascal.slice(1) : '';
}

async function writeNewFile(filePath: string, content: string) {
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, content, { encoding: 'utf8', flag: 'wx' });
}

async function readText(filePath: string) {
  return readFile(filePath, 'utf8');
}

async function writeText(filePath: string, content: string) {
  await writeFile(filePath, content, 'utf8');
}

function ensureContains(haystack: string, needle: string, errorMessage: string) {
  if (!haystack.includes(needle)) {
    throw new Error(errorMessage);
  }
}

function parseInput(): CreateToolInput {
  const args = parseArgs(process.argv.slice(2));
  const id = (args.id ?? '').trim();
  const name = (args.name ?? '').trim();
  const familyRaw = (args.family ?? '').trim() as Family;

  if (!id || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) {
    throw new Error('Invalid or missing --id. Use kebab-case, for example --id=pdf-watermark-remover');
  }

  if (!name || name.length < 3) {
    throw new Error('Invalid or missing --name.');
  }

  if (!Object.prototype.hasOwnProperty.call(FAMILY_CONFIGS, familyRaw)) {
    throw new Error('Invalid or missing --family. Use one of: pdf, image, document, ai, calculator, utility, developer.');
  }

  const familyConfig = FAMILY_CONFIGS[familyRaw];
  const categoryId = (args.categoryId ?? familyConfig.defaultCategoryId).trim();
  const categoryLabel = (args.categoryLabel ?? familyConfig.defaultCategoryLabel).trim();

  const description = (args.description ?? `${name} in your browser with a fast and reliable workflow.`).trim();
  const fullDescription = (
    args.fullDescription
    ?? `${name} helps you finish this task quickly with practical defaults, clear controls, and export-ready output directly in your browser.`
  ).trim();

  const keywords = (args.keywords ?? `${id.replace(/-/g, ' ')},${name.toLowerCase()},toolvines ${familyRaw} tool`)
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean);

  return {
    id,
    name,
    family: familyRaw,
    categoryId,
    categoryLabel,
    description,
    fullDescription,
    keywords,
  };
}

function getProjectPath(...segments: string[]) {
  return path.resolve(process.cwd(), ...segments);
}

async function registerToolInCatalog(config: FamilyConfig, input: CreateToolInput) {
  const filePath = getProjectPath(config.catalogToolsFile);
  const source = await readText(filePath);
  ensureContains(source, 'export const', `${config.catalogToolsFile} format is unsupported.`);
  ensureContains(source, '];', `${config.catalogToolsFile} format is unsupported.`);

  const entry = `  {\n    id: '${input.id}',\n    name: '${input.name.replace(/'/g, "\\'")}',\n    description: '${input.description.replace(/'/g, "\\'")}',\n    fullDescription:\n      '${input.fullDescription.replace(/'/g, "\\'")}',\n    categoryId: '${input.categoryId}',\n    category: '${input.categoryLabel.replace(/'/g, "\\'")}',\n    family: '${input.family}',\n    icon: '🧩',\n    rating: 4.7,\n    reviews: 0,\n    available: false,\n    keywords: [${input.keywords.map((keyword) => `'${keyword.replace(/'/g, "\\'")}'`).join(', ')}],\n  },\n`;

  let next: string;
  if (input.family === 'developer') {
    next = source.replace(/\];\s*(?=export const utilityTools)/, `${entry}];\n\n`);
  } else {
    next = source.replace(/\];\s*$/, `${entry}];\n`);
  }
  await writeText(filePath, next);
}

async function createComponent(config: FamilyConfig, input: CreateToolInput, componentName: string) {
  const componentPath = getProjectPath(config.componentDir, `${componentName}.tsx`);
  const content = `type ${componentName}Props = {\n  tool?: {\n    name: string;\n    description: string;\n  };\n};\n\nexport default function ${componentName}({ tool }: ${componentName}Props) {\n  return (\n    <section className=\"rounded-2xl border border-slate-200 bg-white p-6 shadow-sm\">\n      <h3 className=\"text-xl font-bold text-slate-900\">{tool?.name ?? '${input.name.replace(/'/g, "\\'")}'}</h3>\n      <p className=\"mt-2 text-sm leading-6 text-slate-600\">\n        {tool?.description ?? '${input.description.replace(/'/g, "\\'")}' }\n      </p>\n      <p className=\"mt-4 text-sm text-amber-700\">Coming soon: implement ${input.id} workflow.</p>\n    </section>\n  );\n}\n`;

  await writeNewFile(componentPath, content);
}

async function createManifest(input: CreateToolInput, manifestVarName: string) {
  const manifestPath = getProjectPath('lib/catalog/manifests', `${input.id}.manifest.ts`);
  const content = `import type { ToolManifest } from '@/lib/catalog/types';\n\nexport const ${manifestVarName}: ToolManifest = {\n  toolId: '${input.id}',\n  assistant: null,\n  presets: [],\n  schema: {\n    applicationCategory: 'UtilitiesApplication',\n    operatingSystem: 'Any',\n    price: '0',\n    priceCurrency: 'USD',\n    faqCount: 4,\n  },\n};\n`;

  await writeNewFile(manifestPath, content);
}

async function registerManifest(input: CreateToolInput, manifestVarName: string) {
  const filePath = getProjectPath('lib/catalog/manifests/registry.ts');
  let source = await readText(filePath);

  const importLine = `import { ${manifestVarName} } from '@/lib/catalog/manifests/${input.id}.manifest';`;
  if (source.includes(importLine)) {
    throw new Error(`Manifest import already exists for ${input.id}.`);
  }

  const importPattern = /import \{ [a-zA-Z0-9]+Manifest \} from '@\/lib\/catalog\/manifests\/[a-z0-9-]+\.manifest';\r?\n/g;
  const allImports = [...source.matchAll(importPattern)];
  if (allImports.length === 0) {
    throw new Error('Unable to locate manifest imports in registry.ts.');
  }

  const lastImport = allImports[allImports.length - 1];
  const insertImportAt = (lastImport.index ?? 0) + lastImport[0].length;
  source = `${source.slice(0, insertImportAt)}${importLine}\n${source.slice(insertImportAt)}`;

  source = source.replace(/const manifests: ToolManifest\[\] = \[([\s\S]*?)\];/, (match, body) => {
    if (body.includes(manifestVarName)) {
      throw new Error(`Manifest ${manifestVarName} already registered.`);
    }

    return `const manifests: ToolManifest[] = [${body}  ${manifestVarName},\n];`;
  });

  await writeText(filePath, source);
}

async function registerRenderer(config: FamilyConfig, input: CreateToolInput, componentName: string) {
  const filePath = getProjectPath(config.rendererRegistryFile);
  let source = await readText(filePath);

  const dynamicConst = `const ${componentName} = dynamic(() => import('${config.componentImportBase}/${componentName}'));`;
  if (source.includes(dynamicConst)) {
    throw new Error(`Renderer dynamic import already exists for ${input.id}.`);
  }

  const dynamicPattern = /const [A-Za-z0-9]+ = dynamic\(\(\) => import\('[^']+'\)\);\r?\n/g;
  const allDynamics = [...source.matchAll(dynamicPattern)];
  if (allDynamics.length === 0) {
    throw new Error(`Unable to locate dynamic renderer imports in ${config.rendererRegistryFile}.`);
  }

  const lastDynamic = allDynamics[allDynamics.length - 1];
  const insertDynamicAt = (lastDynamic.index ?? 0) + lastDynamic[0].length;
  source = `${source.slice(0, insertDynamicAt)}${dynamicConst}\n${source.slice(insertDynamicAt)}`;

  source = source.replace(/export const [A-Za-z0-9]+: ToolRendererMap = \{([\s\S]*?)\n\};/, (match, body) => {
    if (body.includes(`'${input.id}':`)) {
      throw new Error(`Renderer map already contains ${input.id}.`);
    }

    const rendererEntry = `\n  '${input.id}': ({ tool }) => <${componentName} tool={tool} />,`;
    const declaration = match.slice(0, match.indexOf('{') + 1);
    return `${declaration}${body}${rendererEntry}\n};`;
  });

  await writeText(filePath, source);
}

async function createChecklist(input: CreateToolInput, componentName: string) {
  const checklistPath = getProjectPath('lib/catalog/manifests/checklists', `${input.id}.md`);
  const content = `# ${input.name} Integration Checklist\n\n- [ ] Confirm metadata quality in lib/catalog/tools family module\n- [ ] Implement production logic in components/tools/.../${componentName}.tsx\n- [ ] Verify manifest tuning in lib/catalog/manifests/${input.id}.manifest.ts\n- [ ] Validate renderer behavior in components/tool-interface.tsx\n- [ ] Verify /tools/${input.id} route metadata and canonical tags\n- [ ] Run npm run validate-tools\n- [ ] Run npm run lint\n- [ ] Run npm run typecheck\n- [ ] Run npm run build\n`;

  await writeNewFile(checklistPath, content);
}

async function createTest(config: FamilyConfig, input: CreateToolInput, componentName: string) {
  const componentPath = getProjectPath(config.componentDir, `${componentName}.test.tsx`);
  const content = `import { defineToolTests } from '@/test-utils/tool-test-factory';\nimport ${componentName} from './${componentName}';\n\ndefineToolTests({\n  Component: ${componentName},\n  toolId: '${input.id}',\n});\n`;

  await writeNewFile(componentPath, content);
}

async function registerInteractionConfig(input: CreateToolInput) {
  const filePath = getProjectPath('test-utils/tool-interaction-configs.ts');
  const source = await readText(filePath);
  const entry = `  '${input.id}': {
    // TODO: Configure valid and invalid workflow presets to enable integration contract testing.
    // At least one valid workflow preset is required for the tool test suite to pass.
    validPresets: [
      /*
      {
        inputs: [
          { label: 'Example Label', value: 'example value' }
        ],
        actionButtonText: 'Convert',
        expectedOutput: 'expected output text content',
      }
      */
    ],
    invalidPresets: [],
  },
`;
  const next = source.replace(/\};\s*$/, `${entry}};`);
  await writeText(filePath, next);
}

async function main() {
  const input = parseInput();
  const config = FAMILY_CONFIGS[input.family];
  const componentName = toPascalCase(input.id);
  const manifestVarName = `${toCamelCase(input.id)}Manifest`;

  if (tools.some((tool) => tool.id === input.id)) {
    throw new Error(`Duplicate tool id detected: ${input.id}`);
  }

  const componentFilePath = getProjectPath(config.componentDir, `${componentName}.tsx`);
  const testFilePath = getProjectPath(config.componentDir, `${componentName}.test.tsx`);
  const manifestFilePath = getProjectPath('lib/catalog/manifests', `${input.id}.manifest.ts`);
  const checklistFilePath = getProjectPath('lib/catalog/manifests/checklists', `${input.id}.md`);

  if (
    existsSync(componentFilePath) ||
    existsSync(testFilePath) ||
    existsSync(manifestFilePath) ||
    existsSync(checklistFilePath)
  ) {
    throw new Error('One or more target files already exist. Generator never overwrites files.');
  }

  await createComponent(config, input, componentName);
  await createTest(config, input, componentName);
  await createManifest(input, manifestVarName);
  await createChecklist(input, componentName);
  await registerToolInCatalog(config, input);
  await registerManifest(input, manifestVarName);
  await registerRenderer(config, input, componentName);
  await registerInteractionConfig(input);

  console.log('Tool scaffold created successfully.');
  console.log(`- id: ${input.id}`);
  console.log(`- family: ${input.family}`);
  console.log(`- component: ${path.relative(process.cwd(), componentFilePath)}`);
  console.log(`- test: ${path.relative(process.cwd(), testFilePath)}`);
  console.log(`- manifest: ${path.relative(process.cwd(), manifestFilePath)}`);
  console.log(`- checklist: ${path.relative(process.cwd(), checklistFilePath)}`);
}

main().catch((error) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`create-tool failed: ${message}`);
  process.exitCode = 1;
});
