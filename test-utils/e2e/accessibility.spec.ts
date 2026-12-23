import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import fs from 'fs';
import path from 'path';

interface ScanViolationNode {
  target: any;
  html: string;
}

interface ScanViolation {
  id: string;
  impact: string;
  help: string;
  helpUrl: string;
  nodes: ScanViolationNode[];
}

interface PageScanResult {
  route: string;
  violationsCount: number;
  criticalCount: number;
  violations: ScanViolation[];
}

const allScans: PageScanResult[] = [];
let totalScanned = 0;

test.describe('Real-Browser Accessibility Validation (WCAG 2.2 AA)', () => {
  const routes = [
    '/',
    '/categories/developer-tools',
    '/tools/json-formatter',
    '/tools/qr-code-generator',
    '/tools/barcode-generator',
    '/tools/land-area-calculator'
  ];

  test.afterAll(async () => {
    const reportDir = path.join(process.cwd(), 'test-results');
    if (!fs.existsSync(reportDir)) {
      fs.mkdirSync(reportDir, { recursive: true });
    }

    const totalViolations = allScans.reduce((sum, s) => sum + s.violationsCount, 0);
    const criticalCount = allScans.reduce((sum, s) => sum + s.criticalCount, 0);
    
    // Accessibility Score: starts at 100, deducts points per severity
    // Capped between 0 and 100
    const rawScore = 100 - (criticalCount * 6 + (totalViolations - criticalCount) * 1.5);
    const accessibilityScore = Math.max(0, Math.min(100, Math.round(rawScore)));

    const reportPath = path.join(reportDir, 'accessibility-report.json');
    let regressionHistory: any[] = [];
    
    // Attempt to read previous history if exists to keep a log
    if (fs.existsSync(reportPath)) {
      try {
        const prev = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
        if (Array.isArray(prev.regressionHistory)) {
          regressionHistory = prev.regressionHistory;
        }
      } catch {}
    }

    regressionHistory.push({
      date: new Date().toISOString(),
      score: accessibilityScore,
      violationCount: totalViolations
    });

    // Keep history down to last 10 runs
    if (regressionHistory.length > 10) {
      regressionHistory = regressionHistory.slice(-10);
    }

    const report = {
      timestamp: new Date().toISOString(),
      scannedRoutes: totalScanned,
      accessibilityScore,
      totalViolationCount: totalViolations,
      criticalViolationCount: criticalCount,
      scanDetails: allScans,
      regressionHistory
    };

    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));

    console.log(`\n===================================`);
    console.log(`Accessibility Score: ${accessibilityScore}/100`);
    console.log(`Total Scanned Routes: ${totalScanned}`);
    console.log(`Total Violations Count: ${totalViolations} (${criticalCount} Critical/Serious)`);
    console.log(`Full report saved to test-results/accessibility-report.json`);
    console.log(`===================================\n`);
  });

  routes.forEach((route) => {
    test(`verifies accessibility compliance on route: ${route}`, async ({ page }) => {
      // Prevent transient cookie consent animation from causing contrast false-positives
      await page.addInitScript(() => {
        window.localStorage.setItem('tv_consent_v1', JSON.stringify({ analytics: false, ads: false }));
      });

      await page.goto(route, { waitUntil: 'load', timeout: 60000 }); // Wait for page load
      totalScanned++;

      // Wait for any client hydration/animations to complete
      // Note: data-hydrated only exists on tool pages, not category/static pages
      if (route.includes('/tools/')) {
        await expect(page.locator('body')).toHaveAttribute('data-hydrated', 'true', { timeout: 15000 });
      } else {
        await page.waitForTimeout(1500); // Allow time for hydration and animations
      }

      // Perform axe scan
      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag22a', 'wcag22aa', 'best-practice'])
        .exclude('.ace_editor') // Exclude third-party ACE Editor DOM elements
        .analyze();

      // Filter critical / serious violations
      const criticalOrSerious = results.violations.filter(
        (v) => v.impact === 'critical' || v.impact === 'serious'
      );

      // Map violations for reporting
      const mappedViolations: ScanViolation[] = results.violations.map((v) => ({
        id: v.id,
        impact: v.impact || 'minor',
        help: v.help,
        helpUrl: v.helpUrl,
        nodes: v.nodes.map((n) => ({
          target: n.target,
          html: n.html
        }))
      }));

      allScans.push({
        route,
        violationsCount: results.violations.length,
        criticalCount: criticalOrSerious.length,
        violations: mappedViolations
      });

      // Assert that there are zero critical or serious accessibility violations
      expect(criticalOrSerious).toEqual([]);
    });
  });
});
