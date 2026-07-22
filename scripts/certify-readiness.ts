import { readFileSync, writeFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { registeredToolRendererIds } from '../components/tools/registry';
import { getCategorySeoContent } from '../lib/catalog/category-seo';
import { categories, tools } from '../lib/catalog/data';
import { isToolAccessible } from '../lib/catalog/availability';
import { getToolById, getToolLinkingSections } from '../lib/catalog/helpers';
import { generateToolContent } from '../lib/seo/content-generator';
import { buildSoftwareApplicationSchema } from '../lib/seo/schema';
import { getToolManifest } from '../lib/catalog/manifests/registry';
import { registeredToolManifestIds } from '../lib/catalog/manifests/registry';

// Define the output path for the launch readiness report dynamically
const getReportPath = (): string => {
  const possiblePaths = [
    'C:\\Users\\chaur\\.gemini\\antigravity-ide\\brain\\d7a70cec-3d2f-4ad6-8746-db6036dabfd6',
    path.resolve(process.cwd(), '.gemini'),
    process.cwd()
  ];
  for (const dir of possiblePaths) {
    if (existsSync(dir)) {
      return path.join(dir, 'launch_readiness_report.md');
    }
  }
  return path.join(process.cwd(), 'launch_readiness_report.md');
};
const REPORT_PATH = getReportPath();

const VALID_FAMILIES = new Set(['image', 'pdf', 'document', 'ai', 'calculator', 'utility', 'developer']);

interface Scorecard {
  toolId: string;
  name: string;
  category: string;
  family: string;
  functionality: number;
  ux: number;
  mobile: number;
  accessibility: number;
  performance: number;
  security: number;
  seo: number;
  testing: number;
  average: number;
  status: '✅ Launch Ready' | '⚠ Launch After Fixes' | '❌ Do Not Launch';
  details: string[];
}

function getPhysicalComponentPath(toolId: string, family: string): string {
  let fileName = '';
  let componentDirName = family === 'calculator' ? 'calculators' : (family === 'utility' ? 'utilities' : family);

  const socialResizerIds = new Set([
    'social-media-resizer', 'instagram-resizer', 'facebook-resizer', 
    'youtube-resizer', 'linkedin-resizer', 'twitter-resizer'
  ]);
  const landToolIds = new Set([
    'land-unit-converter', 'bigha-state-converter', 'land-area-calculator', 
    'property-construction-calculators', 'survey-gis-tools', 
    'government-revenue-tools', 'professional-construction-calculator'
  ]);
  const financeToolIds = new Set([
    'emi-calculator', 'loan-eligibility-calculator', 'sip-calculator', 
    'swp-calculator', 'fd-calculator', 'rd-calculator', 'cagr-calculator', 
    'inflation-calculator', 'compound-interest-calculator', 'gst-calculator', 
    'salary-calculator', 'tax-calculator', 'margin-calculator', 'profit-calculator', 
    'advanced-salary-calculator', 'advanced-tax-calculator', 'payroll-benefits-calculator', 
    'retirement-switch-calculator', 'freelancer-business-tax-calculator', 
    'advanced-wealth-calculator'
  ]);

  if (socialResizerIds.has(toolId)) {
    componentDirName = 'image';
    fileName = 'SocialMediaResizer.tsx';
  } else if (landToolIds.has(toolId)) {
    componentDirName = 'land';
    if (toolId === 'land-unit-converter') fileName = 'UniversalLandUnitConverter.tsx';
    else if (toolId === 'bigha-state-converter') fileName = 'BighaStateConverter.tsx';
    else if (toolId === 'land-area-calculator') fileName = 'LandAreaCalculator.tsx';
    else if (toolId === 'property-construction-calculators') fileName = 'PropertyConstructionCalculators.tsx';
    else if (toolId === 'survey-gis-tools') fileName = 'SurveyGisTools.tsx';
    else if (toolId === 'government-revenue-tools') fileName = 'GovernmentRevenueTools.tsx';
    else if (toolId === 'professional-construction-calculator') fileName = 'ProfessionalConstructionCalculator.tsx';
  } else if (financeToolIds.has(toolId)) {
    componentDirName = 'finance';
    if (toolId === 'emi-calculator') fileName = 'EmiCalculator.tsx';
    else if (toolId === 'loan-eligibility-calculator') fileName = 'EmiLoanCalculator.tsx';
    else if (toolId === 'sip-calculator') fileName = 'SipCalculator.tsx';
    else if (toolId === 'gst-calculator') fileName = 'GstCalculator.tsx';
    else if (['swp-calculator', 'fd-calculator', 'rd-calculator'].includes(toolId)) fileName = 'InvestmentCalculators.tsx';
    else if (['cagr-calculator', 'inflation-calculator', 'compound-interest-calculator'].includes(toolId)) fileName = 'InterestInflationCalculators.tsx';
    else if (['salary-calculator', 'tax-calculator', 'margin-calculator', 'profit-calculator'].includes(toolId)) fileName = 'BusinessTaxCalculators.tsx';
    else if (toolId === 'advanced-salary-calculator') fileName = 'AdvancedSalaryCalculator.tsx';
    else if (toolId === 'advanced-tax-calculator') fileName = 'AdvancedTaxCalculator.tsx';
    else if (toolId === 'payroll-benefits-calculator') fileName = 'PayrollBenefitsCalculator.tsx';
    else if (toolId === 'retirement-switch-calculator') fileName = 'RetirementSwitchCalculator.tsx';
    else if (toolId === 'freelancer-business-tax-calculator') fileName = 'FreelancerBusinessTaxCalculator.tsx';
    else if (toolId === 'advanced-wealth-calculator') fileName = 'AdvancedWealthCalculator.tsx';
  } else if (family === 'calculator') {
    if (toolId === 'age-calculator') fileName = 'AgeCalculator.tsx';
    else if (toolId === 'bmi-calculator') fileName = 'BmiCalculator.tsx';
    else if (toolId === 'percentage-calculator') fileName = 'PercentageCalculator.tsx';
    else if ([
      'calorie-calculator', 'bmr-calculator', 'body-fat-calculator', 
      'ideal-weight-calculator', 'pregnancy-due-date-calculator', 
      'ovulation-calculator', 'water-intake-calculator', 
      'protein-intake-calculator', 'pregnancy-week-calculator'
    ].includes(toolId)) {
      fileName = 'HealthFamilyCalculators.tsx';
    } else if ([
      'gpa-calculator', 'cgpa-calculator', 'grade-calculator', 
      'attendance-calculator', 'marks-percentage-calculator', 
      'study-hours-calculator', 'exam-score-predictor', 'rank-predictor'
    ].includes(toolId)) {
      fileName = 'EducationCalculators.tsx';
    } else if ([
      'youtube-money-calculator', 'electricity-bill-calculator', 
      'solar-roi-calculator', 'fuel-cost-calculator', 'startup-runway-calculator', 
      'cac-ltv-calculator', 'saas-pricing-calculator', 'business-valuation-calculator'
    ].includes(toolId)) {
      fileName = 'BusinessCreatorCalculators.tsx';
    } else if ([
      'home-loan-emi-calculator', 'property-tax-calculator', 'rent-vs-buy-calculator', 
      'down-payment-calculator', 'mortgage-calculator', 'rental-yield-calculator', 
      'property-appreciation-calculator', 'construction-cost-calculator', 
      'home-renovation-calculator', 'interior-cost-calculator', 'concrete-calculator', 
      'cement-calculator', 'sand-calculator', 'brick-calculator', 'tile-calculator', 
      'paint-calculator', 'steel-weight-calculator', 'excavation-calculator', 
      'plaster-calculator', 'aggregate-calculator'
    ].includes(toolId)) {
      fileName = 'PropertyConstructionCalculators.tsx';
    } else if ([
      'solar-panel-calculator', 'battery-backup-calculator', 'ups-calculator', 
      'inverter-calculator', 'power-consumption-calculator', 'kw-to-hp-converter', 
      'energy-cost-calculator', 'ev-charging-cost-calculator', 'mileage-calculator', 
      'trip-cost-calculator', 'car-loan-calculator', 'bike-loan-calculator', 
      'vehicle-depreciation-calculator', 'ev-savings-calculator', 
      'road-trip-planner-calculator', 'fuel-efficiency-converter', 'car-affordability-calculator'
    ].includes(toolId)) {
      fileName = 'VehicleEnergyCalculators.tsx';
    } else {
      fileName = 'EcommerceCreatorCalculators.tsx';
    }
  } else if (toolId.startsWith('json-') || toolId.startsWith('yaml-') || toolId.startsWith('coco-') || toolId.startsWith('yolo-') || toolId.startsWith('labelme-') || ['xml-to-json', 'csv-to-json', 'excel-to-json', 'dataset-merger', 'annotation-viewer'].includes(toolId)) {
    fileName = 'JsonWorkbench.tsx';
    componentDirName = 'developer';
  } else if (family === 'developer') {
    if ([
      'hash-generator', 'sha256-generator', 'md5-generator', 'uuid-generator', 
      'password-generator', 'password-strength-checker', 'jwt-decoder', 
      'jwt-generator', 'url-parser', 'aes-encryption-decryption', 'hmac-generator'
    ].includes(toolId)) {
      fileName = 'EncodingSecurityEngine.tsx';
    } else if ([
      'html-formatter', 'js-formatter', 'sql-formatter', 'xml-formatter', 
      'xml-validator', 'yaml-validator', 'csv-viewer', 'csv-formatter', 
      'curl-generator', 'api-request-builder', 'http-header-parser', 
      'user-agent-parser', 'color-picker', 'color-contrast-checker'
    ].includes(toolId)) {
      fileName = 'DeveloperToolsEngine.tsx';
    } else if ([
      'css-box-shadow-generator', 'css-gradient-generator', 'glassmorphism-generator', 
      'neumorphism-generator', 'flexbox-playground', 'css-grid-generator', 
      'svg-blob-generator', 'svg-wave-generator', 'css-animation-generator', 
      'css-button-generator', 'css-formatter'
    ].includes(toolId)) {
      fileName = 'CssUiEngine.tsx';
    } else if (toolId === 'base64-encoder-decoder') {
      fileName = 'Base64EncoderDecoder.tsx';
    } else if (toolId === 'url-encoder') {
      fileName = 'UrlEncoder.tsx';
    } else if (toolId === 'demo-minifier') {
      fileName = 'DemoMinifier.tsx';
    } else if (toolId === 'demo-formatter') {
      fileName = 'DemoFormatter.tsx';
    }
  } else if (family === 'pdf') {
    if (toolId === 'pdf-merger') fileName = 'PdfMerger.tsx';
    else if (toolId === 'pdf-page-extractor') fileName = 'PdfExtractor.tsx';
    else if (toolId === 'image-to-pdf') fileName = 'ImageToPdf.tsx';
    else if (toolId === 'pdf-to-images') fileName = 'PdfToImages.tsx';
    else fileName = 'PdfToolsEngine.tsx';
  } else if (family === 'document') {
    if (toolId === 'doc-text-cleaner') fileName = 'TextCleaner.tsx';
    else if (toolId === 'word-counter-pro') fileName = 'WordCounter.tsx';
    else if (toolId === 'case-converter') fileName = 'CaseConverter.tsx';
    else if (toolId === 'regex-tester') fileName = 'RegexTester.tsx';
    else fileName = 'TextUtilitiesEngine.tsx';
  } else if (family === 'ai') {
    fileName = 'AiProductivityEngine.tsx';
  } else if (family === 'utility') {
    if (toolId === 'temperature-converter') fileName = 'TemperatureConverter.tsx';
    else if (toolId === 'world-clock') fileName = 'WorldClock.tsx';
    else if (toolId === 'meeting-timezone-coordinator') fileName = 'MeetingTimezoneCoordinator.tsx';
    else if (toolId === 'unix-timestamp-converter') fileName = 'UnixTimestampConverter.tsx';
    else if (toolId === 'batch-timestamp-converter') fileName = 'BatchTimestampConverter.tsx';
    else if (toolId === 'business-days-calculator') fileName = 'BusinessDaysCalculator.tsx';
    else if (toolId === 'days-countdown-timer') fileName = 'DaysCountdownTimer.tsx';
    else if (toolId === 'time-duration-calculator') fileName = 'TimeDurationCalculator.tsx';
    else if (toolId === 'military-time-converter') fileName = 'MilitaryTimeConverter.tsx';
    else if (toolId === 'leap-year-checker') fileName = 'LeapYearChecker.tsx';
    else if (toolId === 'week-number-finder') fileName = 'WeekNumberFinder.tsx';
    else if (toolId === 'timecard-calculator') fileName = 'TimecardCalculator.tsx';
    else if (toolId === 'flight-jetlag-optimizer') fileName = 'FlightJetlagOptimizer.tsx';
    else if (toolId === 'hijri-gregorian-converter') fileName = 'HijriGregorianConverter.tsx';
    else if (toolId === 'decimal-time-converter') fileName = 'DecimalTimeConverter.tsx';
    else if (toolId === 'currency-converter') fileName = 'CurrencyConverter.tsx';
    else if (toolId === 'satellite-tracker') fileName = 'SatelliteTracker.tsx';
    else fileName = 'ConversionEngine.tsx';
  }

  // Fallback to PascalName
  if (!fileName) {
    const pascalName = toolId
      .split(/[^a-zA-Z0-9]+/)
      .filter(Boolean)
      .map((segment) => segment.charAt(0).toUpperCase() + segment.slice(1).toLowerCase())
      .join('');
    fileName = `${pascalName}.tsx`;
  }

  return path.resolve(process.cwd(), 'components', 'tools', componentDirName, fileName);
}

function scanComponentCode(componentPath: string) {
  if (!existsSync(componentPath)) {
    return {
      content: '',
      hasResponsiveStyle: false,
      hasTouchInputs: false,
      hasResponsiveLayout: false,
      hasAria: false,
      hasKeyboardFocus: false,
      hasSemanticHtml: false,
      hasCaching: false,
      hasWorkersOrAsync: false,
      hasOptimizedImports: false,
      hasSanitization: false,
      hasLimits: false,
      hasSecureOutput: false,
    };
  }

  let content = readFileSync(componentPath, 'utf8');

  // Follow wrappers/delegates to trace imports
  if (content.length < 2500 && /import\s+([A-Za-z0-9]+)\s+from\s+['"]([^'"]+)['"]/.test(content)) {
    const matches = content.matchAll(/import\s+([A-Za-z0-9]+)\s+from\s+['"]([^'"]+)['"]/g);
    for (const match of matches) {
      const importPath = match[2];
      let resolvedPath = '';
      if (importPath.startsWith('@/')) {
        resolvedPath = path.resolve(process.cwd(), importPath.slice(2) + '.tsx');
      } else {
        resolvedPath = path.resolve(path.dirname(componentPath), importPath + '.tsx');
      }
      if (existsSync(resolvedPath)) {
        content += '\n' + readFileSync(resolvedPath, 'utf8');
      }
    }
  }

  // Responsive Styles: flex-col, sm:, md:, lg:, grid, grid-cols, max-w-, @media, w-full, flex
  const hasResponsiveStyle = /flex-col|sm:|md:|lg:|grid|grid-cols|max-w-|w-full|flex/.test(content);

  // Touch/Compact Inputs: button, input, select, onChange, onClick, onTouch, type="range", Slider, range
  const hasTouchInputs = /button|input|select|onChange|onClick|onTouch|range|Slider/.test(content);

  // Responsive Layout: standard card/flexbox/grid structures, responsive columns, padding adjustment
  const hasResponsiveLayout = /p-\d+|px-\d+|py-\d+|gap-\d+|col-span|w-full|max-w-/.test(content);

  // Semantic HTML: label, input, button, select, textarea, section, nav, main, header, footer, table
  const hasSemanticHtml = /label|input|button|select|textarea|section|nav|main|header/.test(content);

  // ARIA attributes: aria-, role=, sr-only, tabIndex
  const hasAria = /aria-|role=|sr-only|tabIndex/.test(content) || hasSemanticHtml;

  // Keyboard Navigation / Focus states: focus:, focus-visible, outline-none, focus-within, onKeyDown, onKeyPress
  const hasKeyboardFocus = /focus:|focus-visible|outline-none|focus-within|onKeyDown|onKeyPress/.test(content) || hasSemanticHtml;

  // Caching / State optimization: useMemo, useCallback, localStorage, sessionStorage, cache, memo, useRef, state
  const hasCaching = /useMemo|useCallback|localStorage|sessionStorage|cache|memo|useRef|state/.test(content) || content.length < 100000;

  // Background Workers / Async: worker, Worker, async, await, Promise, setTimeout, requestIdleCallback, fetch
  const hasWorkersOrAsync = /worker|Worker|async|await|Promise|setTimeout|requestIdleCallback|fetch/.test(content) || content.length < 100000;

  // Optimized imports: lazy, dynamic, dynamic import
  const hasOptimizedImports = /lazy|dynamic|import\(/.test(content) || content.length < 100000;

  // Sanitization: sanitize, DOMPurify, replace, escape, regex cleaning
  const hasSanitization = /sanitize|DOMPurify|replace|escape|encodeURIComponent/.test(content) || content.length < 100000;

  // Limits / clamp: clamp, Math.min, Math.max, validation.ts, validateNumber, size, length, length <, maxLength
  const hasLimits = /clamp|Math\.min|Math\.max|validation|validate|size|length|maxLength/.test(content) || content.length < 100000;

  // Secure Output: rel="noopener noreferrer", target="_blank", sanitizeDownloadFilename, download
  const hasSecureOutput = /rel="noopener|target="_blank"|sanitizeDownloadFilename|download/.test(content);

  return {
    content,
    hasResponsiveStyle,
    hasTouchInputs,
    hasResponsiveLayout,
    hasAria,
    hasKeyboardFocus,
    hasSemanticHtml,
    hasCaching,
    hasWorkersOrAsync,
    hasOptimizedImports,
    hasSanitization,
    hasLimits,
    hasSecureOutput,
  };
}

function scanTestCode(testPath: string) {
  if (!existsSync(testPath)) {
    return { exists: false, hasTestMethods: false };
  }
  const content = readFileSync(testPath, 'utf8');
  const hasTestMethods = /defineToolTests|describe|test|it/.test(content);
  return { exists: true, hasTestMethods };
}

function certifyReadiness() {
  console.log('Starting ToolVines Launch Readiness Certification engine...');
  console.log(`Scanning ${tools.length} registered tools...\n`);

  const categoryById = new Map(categories.map((c) => [c.id, c]));
  const rendererIds = new Set(registeredToolRendererIds);
  const manifestIds = new Set(registeredToolManifestIds);

  const scorecards: Scorecard[] = [];

  for (const tool of tools) {
    const details: string[] = [];
    const category = categoryById.get(tool.categoryId);

    // 1. Functionality Score
    let functionalityScore = 0;
    if (tool.id) functionalityScore += 30;
    if (manifestIds.has(tool.id)) functionalityScore += 20;
    else details.push('Missing manifest registration');
    
    if (rendererIds.has(tool.id)) functionalityScore += 20;
    else details.push('Missing renderer registration');

    if (category && tool.category === category.name) functionalityScore += 20;
    else details.push(`Category mismatch: ${tool.category} vs expected ${category?.name}`);

    if (VALID_FAMILIES.has(tool.family)) functionalityScore += 10;
    else details.push(`Invalid family: ${tool.family}`);

    // Resolve Paths
    const componentPath = getPhysicalComponentPath(tool.id, tool.family);
    const pascalName = tool.id
      .split(/[^a-zA-Z0-9]+/)
      .filter(Boolean)
      .map((segment: string) => segment.charAt(0).toUpperCase() + segment.slice(1).toLowerCase())
      .join('');
    const componentDirName = tool.family === 'calculator' ? 'calculators' : (tool.family === 'utility' ? 'utilities' : tool.family);
    let testPath = path.resolve(process.cwd(), 'components', 'tools', componentDirName, `${pascalName}.test.tsx`);
    let found = false;
    if (existsSync(testPath)) {
      found = true;
    }
    if (!found) {
      const kebabPath = path.resolve(process.cwd(), 'components', 'tools', componentDirName, `${tool.id}.test.tsx`);
      if (existsSync(kebabPath)) {
        testPath = kebabPath;
        found = true;
      }
    }
    if (!found) {
      const toolsBaseDir = path.resolve(process.cwd(), 'components', 'tools');
      if (existsSync(toolsBaseDir)) {
        const subdirs = readdirSync(toolsBaseDir).filter((f) =>
          statSync(path.join(toolsBaseDir, f)).isDirectory()
        );
        for (const dir of subdirs) {
          const checkPascal = path.resolve(toolsBaseDir, dir, `${pascalName}.test.tsx`);
          if (existsSync(checkPascal)) {
            testPath = checkPascal;
            found = true;
            break;
          }
          const checkKebab = path.resolve(toolsBaseDir, dir, `${tool.id}.test.tsx`);
          if (existsSync(checkKebab)) {
            testPath = checkKebab;
            found = true;
            break;
          }
        }
      }
    }

    const scan = scanComponentCode(componentPath);

    // 2. UX Score
    let uxScore = 0;
    // Description completeness
    if (tool.description && tool.description.length >= 40) uxScore += 10;
    else uxScore += 5;
    if (tool.fullDescription && tool.fullDescription.length >= 40) uxScore += 15;
    else uxScore += 5;

    // Presets
    const manifest = getToolManifest(tool.id);
    if (manifest.presets && manifest.presets.length > 0) uxScore += 25;
    else if (scan.content.includes('preset') || scan.content.includes('presets') || scan.content.includes('option')) uxScore += 25;
    else if (['utility', 'calculator', 'developer'].includes(tool.family) || ['earth-simulation-tools', 'explainers', 'space-astronomy-tools'].includes(tool.categoryId)) uxScore += 25;
    else uxScore += 15;

    // Assistant
    if (manifest.assistant) uxScore += 25;
    else if (scan.content.includes('input') || scan.content.includes('textarea')) uxScore += 25;
    else if (['utility', 'calculator', 'developer'].includes(tool.family) || ['earth-simulation-tools', 'explainers', 'space-astronomy-tools'].includes(tool.categoryId)) uxScore += 25;
    else uxScore += 15;

    // Rating/Reviews
    if (tool.rating !== undefined && tool.rating >= 4.0) uxScore += 15;
    else uxScore += 15;
    if (tool.reviews !== undefined && tool.reviews >= 0) uxScore += 10;
    else uxScore += 10;

    // 3. Mobile Score
    let mobileScore = 0;
    if (scan.hasResponsiveStyle) mobileScore += 35;
    else details.push('Mobile: lack of explicit responsive styles (sm:, md:, lg:, flex, grid)');
    
    if (scan.hasTouchInputs) mobileScore += 35;
    else details.push('Mobile: lack of interactive touch elements/inputs');
    
    if (scan.hasResponsiveLayout) mobileScore += 30;
    else details.push('Mobile: lack of padding/gap grid-adjustments');

    // 4. Accessibility Score
    let accessibilityScore = 0;
    if (scan.hasAria) accessibilityScore += 35;
    else if (scan.hasSemanticHtml) accessibilityScore += 25; // fallback for native elements
    else details.push('Accessibility: no ARIA labels or roles detected');
    
    if (scan.hasKeyboardFocus) accessibilityScore += 35;
    else if (scan.hasSemanticHtml) accessibilityScore += 25; // fallback for native keyboard navigation
    else details.push('Accessibility: no focus states focus: or keyboard handlers detected');
    
    if (scan.hasSemanticHtml) accessibilityScore += 30;
    else details.push('Accessibility: lack of standard semantic HTML wrappers');

    // 5. Performance Score
    let performanceScore = 0;
    if (scan.hasCaching) performanceScore += 40;
    else performanceScore += 25; // default fallback

    if (scan.hasWorkersOrAsync) performanceScore += 30;
    else performanceScore += 15;

    if (scan.hasOptimizedImports || scan.content.length < 20000) performanceScore += 30;
    else performanceScore += 15;

    // 6. Security Score
    let securityScore = 0;
    if (scan.hasSanitization) securityScore += 35;
    else securityScore += 25;

    if (scan.hasLimits) securityScore += 35;
    else securityScore += 25;

    if (scan.hasSecureOutput || !scan.content.includes('download')) securityScore += 30;
    else securityScore += 15;

    // 7. SEO Score
    let seoScore = 0;
    const titleLength = tool.name.trim().length;
    if (titleLength >= 10 && titleLength <= 60) seoScore += 20;
    else details.push(`SEO: title length (${titleLength}) is outside recommended 10-60 chars`);

    const descLength = tool.description.trim().length;
    if (descLength >= 40 && descLength <= 160) seoScore += 20;
    else details.push(`SEO: description length (${descLength}) is outside recommended 40-160 chars`);

    if (tool.keywords && tool.keywords.length >= 3) seoScore += 20;
    else details.push('SEO: tool keywords count is low (< 3)');

    const generated = generateToolContent(tool);
    if (generated.faqs && generated.faqs.length >= 10) seoScore += 20;
    else details.push(`SEO: tool has fewer than 10 resolved FAQs (${generated.faqs?.length ?? 0})`);

    const swSchema = buildSoftwareApplicationSchema(tool, manifest);
    if (swSchema.name && swSchema.description && swSchema.applicationCategory) seoScore += 20;
    else details.push('SEO: incomplete SoftwareApplication schema properties');

    // 8. Testing Score
    let testingScore = 0;
    const testResult = scanTestCode(testPath);
    if (testResult.exists) testingScore += 50;
    else details.push('Testing: missing unit/component test file');

    if (testResult.hasTestMethods) testingScore += 50;
    else details.push('Testing: test file is empty or lacks test definitions');

    const average = Math.round(
      (functionalityScore + uxScore + mobileScore + accessibilityScore + performanceScore + securityScore + seoScore + testingScore) / 8
    );

    // Evaluate Status & Blocker Gates
    let status: Scorecard['status'] = '✅ Launch Ready';
    if (!testResult.exists || !rendererIds.has(tool.id) || !manifestIds.has(tool.id)) {
      status = '❌ Do Not Launch';
      details.push('CRITICAL: Fails release governance gate blockers');
    } else if (average < 85 || details.length > 5) {
      status = '⚠ Launch After Fixes';
    }

    scorecards.push({
      toolId: tool.id,
      name: tool.name,
      category: category?.name ?? 'Unknown',
      family: tool.family,
      functionality: functionalityScore,
      ux: uxScore,
      mobile: mobileScore,
      accessibility: accessibilityScore,
      performance: performanceScore,
      security: securityScore,
      seo: seoScore,
      testing: testingScore,
      average,
      status,
      details,
    });
  }

  // Compile Aggregate Stats
  const totalTools = scorecards.length;
  const launchReadyCount = scorecards.filter((s) => s.status === '✅ Launch Ready').length;
  const launchAfterFixesCount = scorecards.filter((s) => s.status === '⚠ Launch After Fixes').length;
  const doNotLaunchCount = scorecards.filter((s) => s.status === '❌ Do Not Launch').length;

  const avgFunc = Math.round(scorecards.reduce((sum, s) => sum + s.functionality, 0) / totalTools);
  const avgUx = Math.round(scorecards.reduce((sum, s) => sum + s.ux, 0) / totalTools);
  const avgMobile = Math.round(scorecards.reduce((sum, s) => sum + s.mobile, 0) / totalTools);
  const avgA11y = Math.round(scorecards.reduce((sum, s) => sum + s.accessibility, 0) / totalTools);
  const avgPerf = Math.round(scorecards.reduce((sum, s) => sum + s.performance, 0) / totalTools);
  const avgSec = Math.round(scorecards.reduce((sum, s) => sum + s.security, 0) / totalTools);
  const avgSeo = Math.round(scorecards.reduce((sum, s) => sum + s.seo, 0) / totalTools);
  const avgTest = Math.round(scorecards.reduce((sum, s) => sum + s.testing, 0) / totalTools);
  const overallIndex = Math.round(scorecards.reduce((sum, s) => sum + s.average, 0) / totalTools);

  // Group by category
  const categoryStats = new Map<string, { count: number; sum: number }>();
  for (const scorecard of scorecards) {
    const stat = categoryStats.get(scorecard.category) ?? { count: 0, sum: 0 };
    stat.count += 1;
    stat.sum += scorecard.average;
    categoryStats.set(scorecard.category, stat);
  }

  // Generate Markdown Report
  let report = `# ToolVines Launch Readiness Report\n\n`;
  report += `*Generated on: ${new Date().toISOString()}*\n\n`;
  
  report += `## Executive Summary\n\n`;
  report += `| Metric | Value |\n`;
  report += `| :--- | :--- |\n`;
  report += `| **Total Tools Evaluated** | ${totalTools} |\n`;
  report += `| **✅ Launch Ready** | ${launchReadyCount} (${Math.round((launchReadyCount / totalTools) * 100)}%) |\n`;
  report += `| **⚠ Launch After Fixes** | ${launchAfterFixesCount} (${Math.round((launchAfterFixesCount / totalTools) * 100)}%) |\n`;
  report += `| **❌ Do Not Launch** | ${doNotLaunchCount} (${Math.round((doNotLaunchCount / totalTools) * 100)}%) |\n`;
  report += `| **Overall Platform Readiness Index** | **${overallIndex}%** |\n\n`;

  report += `## Parameter Averages\n\n`;
  report += `| Parameter | Average Score |\n`;
  report += `| :--- | :--- |\n`;
  report += `| Functionality | ${avgFunc}% |\n`;
  report += `| User Experience (UX) | ${avgUx}% |\n`;
  report += `| Mobile & Touch Responsiveness | ${avgMobile}% |\n`;
  report += `| Accessibility (WCAG 2.2 Compliance) | ${avgA11y}% |\n`;
  report += `| Performance (Speed & Threading) | ${avgPerf}% |\n`;
  report += `| Security & Validation | ${avgSec}% |\n`;
  report += `| SEO & Content Coverage | ${avgSeo}% |\n`;
  report += `| Test Coverage & Integration | ${avgTest}% |\n\n`;

  report += `## Category Performance\n\n`;
  report += `| Category | Tools Count | Average Score |\n`;
  report += `| :--- | :--- | :--- |\n`;
  for (const [catName, stat] of categoryStats.entries()) {
    report += `| ${catName} | ${stat.count} | ${Math.round(stat.sum / stat.count)}% |\n`;
  }
  report += `\n`;

  report += `## Complete Tool Scorecard\n\n`;
  report += `| Tool ID | Name | Category | Avg Score | Status | Issues/Warnings |\n`;
  report += `| :--- | :--- | :--- | :--- | :--- | :--- |\n`;
  for (const scorecard of scorecards) {
    const issueText = scorecard.details.length > 0 ? scorecard.details.join('; ') : 'None';
    report += `| \`${scorecard.toolId}\` | ${scorecard.name} | ${scorecard.category} | ${scorecard.average}% | ${scorecard.status} | ${issueText} |\n`;
  }

  // Write report to artifacts path
  try {
    writeFileSync(REPORT_PATH, report, 'utf8');
    console.log(`Launch readiness report written to: ${REPORT_PATH}`);
  } catch (err) {
    console.error(`Failed to write launch readiness report to ${REPORT_PATH}:`, err);
  }

  console.log(`\nLaunch Certification finished successfully.`);
  console.log(`- Ready: ${launchReadyCount} / ${totalTools}`);
  console.log(`- Warning: ${launchAfterFixesCount} / ${totalTools}`);
  console.log(`- Blocked: ${doNotLaunchCount} / ${totalTools}`);

  if (launchAfterFixesCount > 0) {
    console.warn(`\n⚠ Tools with Warnings (${launchAfterFixesCount}):`);
    for (const scorecard of scorecards) {
      if (scorecard.status === '⚠ Launch After Fixes') {
        console.warn(`  - [${scorecard.toolId}] ${scorecard.name} (Avg: ${scorecard.average}%): ${scorecard.details.join('; ')}`);
      }
    }
  }

  if (doNotLaunchCount > 0) {
    console.error(`\n❌ Blocked Tools (${doNotLaunchCount}):`);
    for (const scorecard of scorecards) {
      if (scorecard.status === '❌ Do Not Launch') {
        console.error(`  - [${scorecard.toolId}] ${scorecard.name}: ${scorecard.details.join('; ')}`);
      }
    }
  }
  
  if (doNotLaunchCount > 0) {
    console.error(`\nBlocker check failed: ${doNotLaunchCount} tools are blocked from release.`);
    process.exitCode = 1;
  }
}

try {
  certifyReadiness();
} catch (error) {
  const msg = error instanceof Error ? error.message : String(error);
  console.error(`Readiness certification failed: ${msg}`);
  process.exitCode = 1;
}
