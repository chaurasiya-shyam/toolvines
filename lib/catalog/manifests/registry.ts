import type { ToolManifest } from '@/lib/catalog/types';
import { ageCalculatorManifest } from '@/lib/catalog/manifests/age-calculator.manifest';
import { aiParagraphRewriterManifest } from '@/lib/catalog/manifests/ai-paragraph-rewriter.manifest';
import { aiTextSummarizerManifest } from '@/lib/catalog/manifests/ai-text-summarizer.manifest';
import { annotationViewerManifest } from '@/lib/catalog/manifests/annotation-viewer.manifest';
import { bmiCalculatorManifest } from '@/lib/catalog/manifests/bmi-calculator.manifest';
import { cocoToYoloManifest } from '@/lib/catalog/manifests/coco-to-yolo.manifest';
import { cocoValidatorManifest } from '@/lib/catalog/manifests/coco-validator.manifest';
import { csvToJsonManifest } from '@/lib/catalog/manifests/csv-to-json.manifest';
import { datasetMergerManifest } from '@/lib/catalog/manifests/dataset-merger.manifest';
import { docTextCleanerManifest } from '@/lib/catalog/manifests/doc-text-cleaner.manifest';
import { excelToJsonManifest } from '@/lib/catalog/manifests/excel-to-json.manifest';
import { imageCollageMakerManifest } from '@/lib/catalog/manifests/image-collage-maker.manifest';
import { imageCompressorManifest } from '@/lib/catalog/manifests/image-compressor.manifest';
import { imageResizerManifest } from '@/lib/catalog/manifests/image-resizer.manifest';
import { imageToPdfManifest } from '@/lib/catalog/manifests/image-to-pdf.manifest';
import { jpgPngConverterManifest } from '@/lib/catalog/manifests/jpg-png-converter.manifest';
import { jpgWebpConverterManifest } from '@/lib/catalog/manifests/jpg-webp-converter.manifest';
import { jsonArrayToolManifest } from '@/lib/catalog/manifests/json-array-tool.manifest';
import { jsonCompareManifest } from '@/lib/catalog/manifests/json-compare.manifest';
import { jsonEscapeManifest } from '@/lib/catalog/manifests/json-escape.manifest';
import { jsonFlattenManifest } from '@/lib/catalog/manifests/json-flatten.manifest';
import { jsonFormatterManifest } from '@/lib/catalog/manifests/json-formatter.manifest';
import { jsonKeyExtractorManifest } from '@/lib/catalog/manifests/json-key-extractor.manifest';
import { jsonMergeManifest } from '@/lib/catalog/manifests/json-merge.manifest';
import { jsonMinifierManifest } from '@/lib/catalog/manifests/json-minifier.manifest';
import { jsonPatchGeneratorManifest } from '@/lib/catalog/manifests/json-patch-generator.manifest';
import { jsonSchemaGeneratorManifest } from '@/lib/catalog/manifests/json-schema-generator.manifest';
import { jsonSearchManifest } from '@/lib/catalog/manifests/json-search.manifest';
import { jsonToCsharpManifest } from '@/lib/catalog/manifests/json-to-csharp.manifest';
import { jsonToCsvManifest } from '@/lib/catalog/manifests/json-to-csv.manifest';
import { jsonToExcelManifest } from '@/lib/catalog/manifests/json-to-excel.manifest';
import { jsonToGoManifest } from '@/lib/catalog/manifests/json-to-go.manifest';
import { jsonToGraphqlManifest } from '@/lib/catalog/manifests/json-to-graphql.manifest';
import { jsonToJavaManifest } from '@/lib/catalog/manifests/json-to-java.manifest';
import { jsonToPrismaManifest } from '@/lib/catalog/manifests/json-to-prisma.manifest';
import { jsonToPythonManifest } from '@/lib/catalog/manifests/json-to-python.manifest';
import { jsonToRustManifest } from '@/lib/catalog/manifests/json-to-rust.manifest';
import { jsonToTypescriptManifest } from '@/lib/catalog/manifests/json-to-typescript.manifest';
import { jsonToXmlManifest } from '@/lib/catalog/manifests/json-to-xml.manifest';
import { jsonToYamlManifest } from '@/lib/catalog/manifests/json-to-yaml.manifest';
import { jsonToZodManifest } from '@/lib/catalog/manifests/json-to-zod.manifest';
import { jsonUnescapeManifest } from '@/lib/catalog/manifests/json-unescape.manifest';
import { jsonUnflattenManifest } from '@/lib/catalog/manifests/json-unflatten.manifest';
import { jsonValidatorManifest } from '@/lib/catalog/manifests/json-validator.manifest';
import { jsonViewerManifest } from '@/lib/catalog/manifests/json-viewer.manifest';
import { labelmeToYoloManifest } from '@/lib/catalog/manifests/labelme-to-yolo.manifest';
import { pdfMergerManifest } from '@/lib/catalog/manifests/pdf-merger.manifest';
import { pdfPageExtractorManifest } from '@/lib/catalog/manifests/pdf-page-extractor.manifest';
import { pdfToImagesManifest } from '@/lib/catalog/manifests/pdf-to-images.manifest';
import { temperatureConverterManifest } from '@/lib/catalog/manifests/temperature-converter.manifest';
import { universalImageConverterManifest } from '@/lib/catalog/manifests/universal-image-converter.manifest';
import { urlEncoderManifest } from '@/lib/catalog/manifests/url-encoder.manifest';
import { wordCounterProManifest } from '@/lib/catalog/manifests/word-counter-pro.manifest';
import { xmlToJsonManifest } from '@/lib/catalog/manifests/xml-to-json.manifest';
import { yamlToJsonManifest } from '@/lib/catalog/manifests/yaml-to-json.manifest';
import { yoloToCocoManifest } from '@/lib/catalog/manifests/yolo-to-coco.manifest';
import { yoloToLabelmeManifest } from '@/lib/catalog/manifests/yolo-to-labelme.manifest';
import { yoloValidatorManifest } from '@/lib/catalog/manifests/yolo-validator.manifest';
import { demoMinifierManifest } from '@/lib/catalog/manifests/demo-minifier.manifest';
import { demoFormatterManifest } from '@/lib/catalog/manifests/demo-formatter.manifest';
import { worldClockManifest } from '@/lib/catalog/manifests/world-clock.manifest';
import { meetingTimezoneCoordinatorManifest } from '@/lib/catalog/manifests/meeting-timezone-coordinator.manifest';
import { unixTimestampConverterManifest } from '@/lib/catalog/manifests/unix-timestamp-converter.manifest';
import { batchTimestampConverterManifest } from '@/lib/catalog/manifests/batch-timestamp-converter.manifest';
import { businessDaysCalculatorManifest } from '@/lib/catalog/manifests/business-days-calculator.manifest';
import { daysCountdownTimerManifest } from '@/lib/catalog/manifests/days-countdown-timer.manifest';
import { timeDurationCalculatorManifest } from '@/lib/catalog/manifests/time-duration-calculator.manifest';
import { militaryTimeConverterManifest } from '@/lib/catalog/manifests/military-time-converter.manifest';
import { leapYearCheckerManifest } from '@/lib/catalog/manifests/leap-year-checker.manifest';
import { weekNumberFinderManifest } from '@/lib/catalog/manifests/week-number-finder.manifest';
import { timecardCalculatorManifest } from '@/lib/catalog/manifests/timecard-calculator.manifest';
import { flightJetlagOptimizerManifest } from '@/lib/catalog/manifests/flight-jetlag-optimizer.manifest';
import { hijriGregorianConverterManifest } from '@/lib/catalog/manifests/hijri-gregorian-converter.manifest';
import { decimalTimeConverterManifest } from '@/lib/catalog/manifests/decimal-time-converter.manifest';
import { landUnitConverterManifest } from '@/lib/catalog/manifests/land-unit-converter.manifest';
import { bighaStateConverterManifest } from '@/lib/catalog/manifests/bigha-state-converter.manifest';
import { landAreaCalculatorManifest } from '@/lib/catalog/manifests/land-area-calculator.manifest';
import { propertyConstructionCalculatorsManifest } from '@/lib/catalog/manifests/property-construction-calculators.manifest';
import { surveyGisToolsManifest } from '@/lib/catalog/manifests/survey-gis-tools.manifest';
import { governmentRevenueToolsManifest } from '@/lib/catalog/manifests/government-revenue-tools.manifest';
import { professionalConstructionCalculatorManifest } from '@/lib/catalog/manifests/professional-construction-calculator.manifest';
import { emiCalculatorManifest } from '@/lib/catalog/manifests/emi-calculator.manifest';
import { loanEligibilityCalculatorManifest } from '@/lib/catalog/manifests/loan-eligibility-calculator.manifest';
import { sipCalculatorManifest } from '@/lib/catalog/manifests/sip-calculator.manifest';
import { swpCalculatorManifest } from '@/lib/catalog/manifests/swp-calculator.manifest';
import { fdCalculatorManifest } from '@/lib/catalog/manifests/fd-calculator.manifest';
import { rdCalculatorManifest } from '@/lib/catalog/manifests/rd-calculator.manifest';
import { cagrCalculatorManifest } from '@/lib/catalog/manifests/cagr-calculator.manifest';
import { inflationCalculatorManifest } from '@/lib/catalog/manifests/inflation-calculator.manifest';
import { compoundInterestCalculatorManifest } from '@/lib/catalog/manifests/compound-interest-calculator.manifest';
import { gstCalculatorManifest } from '@/lib/catalog/manifests/gst-calculator.manifest';
import { salaryCalculatorManifest } from '@/lib/catalog/manifests/salary-calculator.manifest';
import { taxCalculatorManifest } from '@/lib/catalog/manifests/tax-calculator.manifest';
import { marginCalculatorManifest } from '@/lib/catalog/manifests/margin-calculator.manifest';
import { profitCalculatorManifest } from '@/lib/catalog/manifests/profit-calculator.manifest';
import { advancedSalaryCalculatorManifest } from '@/lib/catalog/manifests/advanced-salary-calculator.manifest';
import { advancedTaxCalculatorManifest } from '@/lib/catalog/manifests/advanced-tax-calculator.manifest';
import { payrollBenefitsCalculatorManifest } from '@/lib/catalog/manifests/payroll-benefits-calculator.manifest';
import { retirementSwitchCalculatorManifest } from '@/lib/catalog/manifests/retirement-switch-calculator.manifest';
import { freelancerBusinessTaxCalculatorManifest } from '@/lib/catalog/manifests/freelancer-business-tax-calculator.manifest';
import { advancedWealthCalculatorManifest } from '@/lib/catalog/manifests/advanced-wealth-calculator.manifest';
import { calorieCalculatorManifest } from '@/lib/catalog/manifests/calorie-calculator.manifest';
import { bmrCalculatorManifest } from '@/lib/catalog/manifests/bmr-calculator.manifest';
import { bodyFatCalculatorManifest } from '@/lib/catalog/manifests/body-fat-calculator.manifest';
import { idealWeightCalculatorManifest } from '@/lib/catalog/manifests/ideal-weight-calculator.manifest';
import { pregnancyDueDateCalculatorManifest } from '@/lib/catalog/manifests/pregnancy-due-date-calculator.manifest';
import { ovulationCalculatorManifest } from '@/lib/catalog/manifests/ovulation-calculator.manifest';
import { waterIntakeCalculatorManifest } from '@/lib/catalog/manifests/water-intake-calculator.manifest';
import { gpaCalculatorManifest } from '@/lib/catalog/manifests/gpa-calculator.manifest';
import { cgpaCalculatorManifest } from '@/lib/catalog/manifests/cgpa-calculator.manifest';
import { percentageCalculatorManifest } from '@/lib/catalog/manifests/percentage-calculator.manifest';
import { gradeCalculatorManifest } from '@/lib/catalog/manifests/grade-calculator.manifest';
import { attendanceCalculatorManifest } from '@/lib/catalog/manifests/attendance-calculator.manifest';
import { youtubeMoneyCalculatorManifest } from '@/lib/catalog/manifests/youtube-money-calculator.manifest';
import { electricityBillCalculatorManifest } from '@/lib/catalog/manifests/electricity-bill-calculator.manifest';
import { solarRoiCalculatorManifest } from '@/lib/catalog/manifests/solar-roi-calculator.manifest';
import { fuelCostCalculatorManifest } from '@/lib/catalog/manifests/fuel-cost-calculator.manifest';
import { startupRunwayCalculatorManifest } from '@/lib/catalog/manifests/startup-runway-calculator.manifest';
import { cacLtvCalculatorManifest } from '@/lib/catalog/manifests/cac-ltv-calculator.manifest';
import { saasPricingCalculatorManifest } from '@/lib/catalog/manifests/saas-pricing-calculator.manifest';
import { businessValuationCalculatorManifest } from '@/lib/catalog/manifests/business-valuation-calculator.manifest';
import { validateManifestRegistryOrThrow } from '@/lib/catalog/schemas';

const defaultManifest: ToolManifest = {
  toolId: '',
  assistant: null,
  presets: [],
  schema: {
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Any',
    price: '0',
    priceCurrency: 'USD',
    faqCount: 4,
  },
};

const manifests: ToolManifest[] = [
  ageCalculatorManifest,
  aiParagraphRewriterManifest,
  aiTextSummarizerManifest,
  annotationViewerManifest,
  bmiCalculatorManifest,
  cocoToYoloManifest,
  cocoValidatorManifest,
  csvToJsonManifest,
  datasetMergerManifest,
  docTextCleanerManifest,
  excelToJsonManifest,
  imageCollageMakerManifest,
  imageCompressorManifest,
  imageResizerManifest,
  imageToPdfManifest,
  jpgPngConverterManifest,
  jpgWebpConverterManifest,
  jsonArrayToolManifest,
  jsonCompareManifest,
  jsonEscapeManifest,
  jsonFlattenManifest,
  jsonFormatterManifest,
  jsonKeyExtractorManifest,
  jsonMergeManifest,
  jsonMinifierManifest,
  jsonPatchGeneratorManifest,
  jsonSchemaGeneratorManifest,
  jsonSearchManifest,
  jsonToCsharpManifest,
  jsonToCsvManifest,
  jsonToExcelManifest,
  jsonToGoManifest,
  jsonToGraphqlManifest,
  jsonToJavaManifest,
  jsonToPrismaManifest,
  jsonToPythonManifest,
  jsonToRustManifest,
  jsonToTypescriptManifest,
  jsonToXmlManifest,
  jsonToYamlManifest,
  jsonToZodManifest,
  jsonUnescapeManifest,
  jsonUnflattenManifest,
  jsonValidatorManifest,
  jsonViewerManifest,
  labelmeToYoloManifest,
  pdfMergerManifest,
  pdfPageExtractorManifest,
  pdfToImagesManifest,
  temperatureConverterManifest,
  universalImageConverterManifest,
  urlEncoderManifest,
  wordCounterProManifest,
  xmlToJsonManifest,
  yamlToJsonManifest,
  yoloToCocoManifest,
  yoloToLabelmeManifest,
  yoloValidatorManifest,
  demoMinifierManifest,
  demoFormatterManifest,
  worldClockManifest,
  meetingTimezoneCoordinatorManifest,
  unixTimestampConverterManifest,
  batchTimestampConverterManifest,
  businessDaysCalculatorManifest,
  daysCountdownTimerManifest,
  timeDurationCalculatorManifest,
  militaryTimeConverterManifest,
  leapYearCheckerManifest,
  weekNumberFinderManifest,
  timecardCalculatorManifest,
  flightJetlagOptimizerManifest,
  hijriGregorianConverterManifest,
  decimalTimeConverterManifest,
  landUnitConverterManifest,
  bighaStateConverterManifest,
  landAreaCalculatorManifest,
  propertyConstructionCalculatorsManifest,
  surveyGisToolsManifest,
  governmentRevenueToolsManifest,
  professionalConstructionCalculatorManifest,
  emiCalculatorManifest,
  loanEligibilityCalculatorManifest,
  sipCalculatorManifest,
  swpCalculatorManifest,
  fdCalculatorManifest,
  rdCalculatorManifest,
  cagrCalculatorManifest,
  inflationCalculatorManifest,
  compoundInterestCalculatorManifest,
  gstCalculatorManifest,
  salaryCalculatorManifest,
  taxCalculatorManifest,
  marginCalculatorManifest,
  profitCalculatorManifest,
  advancedSalaryCalculatorManifest,
  advancedTaxCalculatorManifest,
  payrollBenefitsCalculatorManifest,
  retirementSwitchCalculatorManifest,
  freelancerBusinessTaxCalculatorManifest,
  advancedWealthCalculatorManifest,
  calorieCalculatorManifest,
  bmrCalculatorManifest,
  bodyFatCalculatorManifest,
  idealWeightCalculatorManifest,
  pregnancyDueDateCalculatorManifest,
  ovulationCalculatorManifest,
  waterIntakeCalculatorManifest,
  gpaCalculatorManifest,
  cgpaCalculatorManifest,
  percentageCalculatorManifest,
  gradeCalculatorManifest,
  attendanceCalculatorManifest,
  youtubeMoneyCalculatorManifest,
  electricityBillCalculatorManifest,
  solarRoiCalculatorManifest,
  fuelCostCalculatorManifest,
  startupRunwayCalculatorManifest,
  cacLtvCalculatorManifest,
  saasPricingCalculatorManifest,
  businessValuationCalculatorManifest,
];
validateManifestRegistryOrThrow(manifests);

export const registeredToolManifestIds = manifests.map((manifest) => manifest.toolId);

const manifestByToolId = new Map(manifests.map((manifest) => [manifest.toolId, manifest]));

export function getToolManifest(toolId: string): ToolManifest {
  const manifest = manifestByToolId.get(toolId);
  if (!manifest) {
    return {
      ...defaultManifest,
      toolId,
    };
  }

  return {
    ...defaultManifest,
    ...manifest,
    schema: {
      ...defaultManifest.schema,
      ...manifest.schema,
    },
    presets: manifest.presets ?? [],
    assistant: manifest.assistant ?? null,
  };
}
