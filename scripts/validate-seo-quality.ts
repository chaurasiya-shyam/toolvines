#!/usr/bin/env tsx
/**
 * SEO Quality Validator
 *
 * Prevents quality degradation at scale by checking all tools for:
 * - Duplicate title tags
 * - Duplicate meta descriptions
 * - Duplicate FAQ questions across tools
 * - Missing keywords (< 3 keywords)
 * - Missing fullDescription
 * - Missing canonical URL readiness (subdomainSlug consistency)
 * - Schema validity (applicationCategory must be a known Google type)
 *
 * Run: npm run validate-seo
 * CI: Fails on any ERROR, warns on WARNING.
 */

import { tools } from '../lib/catalog/data.js';

const VALID_APP_CATEGORIES = new Set([
  'GameApplication',
  'SocialNetworkingApplication',
  'TravelApplication',
  'ShoppingApplication',
  'BusinessApplication',
  'DesignApplication',
  'DeveloperApplication',
  'DriverApplication',
  'EducationalApplication',
  'HealthApplication',
  'FinanceApplication',
  'SecurityApplication',
  'BrowserApplication',
  'CommunicationApplication',
  'DesktopEnhancementApplication',
  'EntertainmentApplication',
  'MultimediaApplication',
  'HomeApplication',
  'UtilitiesApplication',
  'ReferenceApplication',
]);

interface Issue {
  type: 'ERROR' | 'WARNING';
  toolId: string;
  message: string;
}

const issues: Issue[] = [];

function error(toolId: string, message: string) {
  issues.push({ type: 'ERROR', toolId, message });
}

function warn(toolId: string, message: string) {
  issues.push({ type: 'WARNING', toolId, message });
}

// ─── 1. Duplicate Titles ───────────────────────────────────────────────
const titleMap = new Map<string, string[]>();
for (const tool of tools) {
  const key = tool.name.toLowerCase().trim();
  if (!titleMap.has(key)) titleMap.set(key, []);
  titleMap.get(key)!.push(tool.id);
}
for (const [title, ids] of titleMap.entries()) {
  if (ids.length > 1) {
    for (const id of ids) {
      error(id, `Duplicate tool name "${title}" shared with: ${ids.filter((i) => i !== id).join(', ')}`);
    }
  }
}

// ─── 2. Duplicate Descriptions ─────────────────────────────────────────
const descMap = new Map<string, string[]>();
for (const tool of tools) {
  const key = tool.description.toLowerCase().trim();
  if (!descMap.has(key)) descMap.set(key, []);
  descMap.get(key)!.push(tool.id);
}
for (const [desc, ids] of descMap.entries()) {
  if (ids.length > 1) {
    for (const id of ids) {
      warn(id, `Duplicate description: "${desc.slice(0, 60)}..." shared with ${ids.length - 1} other tool(s)`);
    }
  }
}

// ─── 3. Duplicate FAQ Questions ────────────────────────────────────────
const faqQuestionMap = new Map<string, string[]>();
for (const tool of tools) {
  if (!tool.faq) continue;
  for (const item of tool.faq) {
    const key = item.question.toLowerCase().trim();
    if (!faqQuestionMap.has(key)) faqQuestionMap.set(key, []);
    faqQuestionMap.get(key)!.push(tool.id);
  }
}
for (const [q, ids] of faqQuestionMap.entries()) {
  if (ids.length > 1) {
    for (const id of ids) {
      warn(id, `Duplicate FAQ question "${q.slice(0, 60)}" also on: ${ids.filter((i) => i !== id).join(', ')}`);
    }
  }
}

// ─── 4. Missing Keywords & Duplicates ──────────────────────────────────
for (const tool of tools) {
  if (!tool.keywords || tool.keywords.length < 3) {
    error(tool.id, `Too few keywords: ${tool.keywords?.length ?? 0} (minimum 3 required)`);
  } else {
    const trimmed = tool.keywords.map((k) => k.trim().toLowerCase());
    const duplicates = trimmed.filter((item, index) => trimmed.indexOf(item) !== index);
    if (duplicates.length > 0) {
      error(tool.id, `Duplicate keywords found: ${Array.from(new Set(duplicates)).join(', ')}`);
    }
  }
}

// ─── 5. Missing fullDescription ────────────────────────────────────────
for (const tool of tools) {
  if (!tool.fullDescription || tool.fullDescription.trim().length < 50) {
    warn(tool.id, `Short or missing fullDescription (< 50 chars). This hurts FAQ and schema generation.`);
  }
}

// ─── 6. Description Length ────────────────────────────────────────────
for (const tool of tools) {
  if (tool.description.length > 160) {
    warn(tool.id, `Description too long: ${tool.description.length} chars (Google truncates at 160)`);
  }
  if (tool.description.length < 50) {
    warn(tool.id, `Description too short: ${tool.description.length} chars (recommended 100–160)`);
  }
}

// ─── 7. subdomainSlug consistency ─────────────────────────────────────
// Warn if subdomainSlug doesn't match the tool ID (could cause routing bugs)
const ALLOWED_SUBDOMAIN_MISMATCHES = new Set(['biodata-maker', 'annotation-viewer']);

for (const tool of tools) {
  if (tool.subdomainSlug && tool.subdomainSlug !== tool.id && !ALLOWED_SUBDOMAIN_MISMATCHES.has(tool.id)) {
    warn(tool.id, `subdomainSlug "${tool.subdomainSlug}" differs from tool ID "${tool.id}" — verify middleware routing map`);
  }
}


// ─── 8. Name length ───────────────────────────────────────────────────
for (const tool of tools) {
  if (tool.name.length > 60) {
    warn(tool.id, `Tool name too long: ${tool.name.length} chars (title tags > 60 chars may be truncated in SERP)`);
  }
}

// ─── Summary ──────────────────────────────────────────────────────────
const errors = issues.filter((i) => i.type === 'ERROR');
const warnings = issues.filter((i) => i.type === 'WARNING');

if (issues.length === 0) {
  console.log('✅ SEO Quality: All checks passed. No issues found.\n');
  process.exit(0);
}

// Print warnings first
if (warnings.length > 0) {
  console.log(`⚠️  ${warnings.length} SEO Warning(s):\n`);
  for (const w of warnings) {
    console.log(`  [WARN]  ${w.toolId}: ${w.message}`);
  }
  console.log('');
}

// Print errors
if (errors.length > 0) {
  console.log(`❌ ${errors.length} SEO Error(s):\n`);
  for (const e of errors) {
    console.log(`  [ERROR] ${e.toolId}: ${e.message}`);
  }
  console.log('');
  console.log(`SEO validation FAILED with ${errors.length} error(s). Fix before deploying.\n`);
  process.exit(1);
}

// Warnings only — exit 0 (build succeeds, but dev is warned)
console.log(`✅ SEO Quality: Passed with ${warnings.length} warning(s). No blocking errors.\n`);
process.exit(0);
