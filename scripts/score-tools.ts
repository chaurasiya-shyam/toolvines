import { tools } from '../lib/catalog/data';
import * as fs from 'fs';
import * as path from 'path';

interface ToolQualityReport {
  toolId: string;
  name: string;
  score: number;
  checks: {
    hasKeywords: boolean;
    hasFullDescription: boolean;
    hasHowToSteps: boolean;
    hasFaqs: boolean;
    hasSubdomainSlug: boolean;
  };
  issues: string[];
}

async function run() {
  const reports: ToolQualityReport[] = [];
  let totalScore = 0;

  for (const tool of tools) {
    const issues: string[] = [];
    let score = 100;

    const hasKeywords = Array.isArray(tool.keywords) && tool.keywords.length >= 3;
    const hasFullDescription = typeof tool.fullDescription === 'string' && tool.fullDescription.length > 100;
    const hasHowToSteps = Array.isArray(tool.howToSteps) && tool.howToSteps.length > 0;
    const hasFaqs = Array.isArray(tool.faq) && tool.faq.length > 0;
    const hasSubdomainSlug = typeof tool.subdomainSlug === 'string' && tool.subdomainSlug.length > 0;

    if (!hasKeywords) {
      score -= 20;
      issues.push('Missing or insufficient keywords (minimum 3 required)');
    }
    if (!hasFullDescription) {
      score -= 20;
      issues.push('Missing or too short fullDescription (minimum 100 characters required)');
    }
    if (!hasHowToSteps) {
      score -= 20;
      issues.push('Missing how-to usage steps');
    }
    if (!hasFaqs) {
      score -= 20;
      issues.push('Missing FAQ section');
    }

    reports.push({
      toolId: tool.id,
      name: tool.name,
      score,
      checks: {
        hasKeywords,
        hasFullDescription,
        hasHowToSteps,
        hasFaqs,
        hasSubdomainSlug,
      },
      issues,
    });

    totalScore += score;
  }

  const averageScore = Math.round(totalScore / tools.length);
  const resultSummary = {
    averageScore,
    totalTools: tools.length,
    reports,
  };

  const reportDir = path.join(process.cwd(), 'reports');
  if (!fs.existsSync(reportDir)) {
    fs.mkdirSync(reportDir);
  }

  fs.writeFileSync(
    path.join(reportDir, 'tool-quality-report.json'),
    JSON.stringify(resultSummary, null, 2)
  );

  console.log(`\n📊 TOOL QUALITY SCORE REPORT`);
  console.log(`------------------------------`);
  console.log(`Total Tools Checked: ${tools.length}`);
  console.log(`Average Quality Score: ${averageScore}/100\n`);

  const lowQualityTools = reports.filter((r) => r.score < 80);
  if (lowQualityTools.length > 0) {
    console.log(`⚠️  Low Quality Tools (<80/100):`);
    lowQualityTools.forEach((t) => {
      console.log(`- ${t.name} (${t.toolId}): Score ${t.score}/105. Issues: ${t.issues.join(', ')}`);
    });
  } else {
    console.log(`✅ All tools meet high quality bar (>=80/100)!`);
  }
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
