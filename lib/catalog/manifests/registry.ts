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
import { imageToTextManifest } from '@/lib/catalog/manifests/image-to-text.manifest';
import { svgToPngManifest } from '@/lib/catalog/manifests/svg-to-png.manifest';
import { batchImageCompressorManifest } from '@/lib/catalog/manifests/batch-image-compressor.manifest';
import { imageUpscalerManifest } from '@/lib/catalog/manifests/image-upscaler.manifest';
import { videoEditorManifest } from '@/lib/catalog/manifests/video-editor.manifest';
import { screenshotMockupSuiteManifest } from '@/lib/catalog/manifests/screenshot-mockup-suite.manifest';
import { socialMediaResizerManifest } from '@/lib/catalog/manifests/social-media-resizer.manifest';
import { instagramResizerManifest } from '@/lib/catalog/manifests/instagram-resizer.manifest';
import { facebookResizerManifest } from '@/lib/catalog/manifests/facebook-resizer.manifest';
import { youtubeResizerManifest } from '@/lib/catalog/manifests/youtube-resizer.manifest';
import { linkedinResizerManifest } from '@/lib/catalog/manifests/linkedin-resizer.manifest';
import { twitterResizerManifest } from '@/lib/catalog/manifests/twitter-resizer.manifest';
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
import { wordToPdfManifest } from '@/lib/catalog/manifests/word-to-pdf.manifest';
import { pdfToWordManifest } from '@/lib/catalog/manifests/pdf-to-word.manifest';
import { wordDocumentViewerManifest } from '@/lib/catalog/manifests/word-document-viewer.manifest';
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
import { imageDiffViewerManifest } from '@/lib/catalog/manifests/image-diff-viewer.manifest';
import { aesEncryptionDecryptionManifest } from '@/lib/catalog/manifests/aes-encryption-decryption.manifest';
import { hmacGeneratorManifest } from '@/lib/catalog/manifests/hmac-generator.manifest';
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
import { lengthConverterManifest } from '@/lib/catalog/manifests/length-converter.manifest';
import { weightConverterManifest } from '@/lib/catalog/manifests/weight-converter.manifest';
import { volumeConverterManifest } from '@/lib/catalog/manifests/volume-converter.manifest';
import { speedConverterManifest } from '@/lib/catalog/manifests/speed-converter.manifest';
import { pressureConverterManifest } from '@/lib/catalog/manifests/pressure-converter.manifest';
import { energyConverterManifest } from '@/lib/catalog/manifests/energy-converter.manifest';
import { powerConverterManifest } from '@/lib/catalog/manifests/power-converter.manifest';
import { torqueConverterManifest } from '@/lib/catalog/manifests/torque-converter.manifest';
import { densityConverterManifest } from '@/lib/catalog/manifests/density-converter.manifest';
import { fuelEconomyConverterManifest } from '@/lib/catalog/manifests/fuel-economy-converter.manifest';
import { dataStorageConverterManifest } from '@/lib/catalog/manifests/data-storage-converter.manifest';
import { frequencyConverterManifest } from '@/lib/catalog/manifests/frequency-converter.manifest';
import { angleConverterManifest } from '@/lib/catalog/manifests/angle-converter.manifest';
import { areaConverterManifest } from '@/lib/catalog/manifests/area-converter.manifest';
import { currencyConverterManifest } from '@/lib/catalog/manifests/currency-converter.manifest';
import { caseConverterManifest } from '@/lib/catalog/manifests/case-converter.manifest';
import { removeDuplicateLinesManifest } from '@/lib/catalog/manifests/remove-duplicate-lines.manifest';
import { textSorterManifest } from '@/lib/catalog/manifests/text-sorter.manifest';
import { textReverserManifest } from '@/lib/catalog/manifests/text-reverser.manifest';
import { slugGeneratorManifest } from '@/lib/catalog/manifests/slug-generator.manifest';
import { characterCounterManifest } from '@/lib/catalog/manifests/character-counter.manifest';
import { lineCounterManifest } from '@/lib/catalog/manifests/line-counter.manifest';
import { readingTimeCalculatorManifest } from '@/lib/catalog/manifests/reading-time-calculator.manifest';
import { keywordDensityCheckerManifest } from '@/lib/catalog/manifests/keyword-density-checker.manifest';
import { textDiffCheckerManifest } from '@/lib/catalog/manifests/text-diff-checker.manifest';
import { findReplaceToolManifest } from '@/lib/catalog/manifests/find-replace-tool.manifest';
import { regexTesterManifest } from '@/lib/catalog/manifests/regex-tester.manifest';
import { regexGeneratorManifest } from '@/lib/catalog/manifests/regex-generator.manifest';
import { markdownEditorManifest } from '@/lib/catalog/manifests/markdown-editor.manifest';
import { markdownToHtmlManifest } from '@/lib/catalog/manifests/markdown-to-html.manifest';
import { htmlToMarkdownManifest } from '@/lib/catalog/manifests/html-to-markdown.manifest';
import { removeExtraSpacesManifest } from '@/lib/catalog/manifests/remove-extra-spaces.manifest';
import { removeEmptyLinesManifest } from '@/lib/catalog/manifests/remove-empty-lines.manifest';
import { randomTextGeneratorManifest } from '@/lib/catalog/manifests/random-text-generator.manifest';
import { loremIpsumGeneratorManifest } from '@/lib/catalog/manifests/lorem-ipsum-generator.manifest';
import { base64EncoderDecoderManifest } from '@/lib/catalog/manifests/base64-encoder-decoder.manifest';
import { hashGeneratorManifest } from '@/lib/catalog/manifests/hash-generator.manifest';
import { sha256GeneratorManifest } from '@/lib/catalog/manifests/sha256-generator.manifest';
import { md5GeneratorManifest } from '@/lib/catalog/manifests/md5-generator.manifest';
import { uuidGeneratorManifest } from '@/lib/catalog/manifests/uuid-generator.manifest';
import { passwordGeneratorManifest } from '@/lib/catalog/manifests/password-generator.manifest';
import { passwordStrengthCheckerManifest } from '@/lib/catalog/manifests/password-strength-checker.manifest';
import { jwtDecoderManifest } from '@/lib/catalog/manifests/jwt-decoder.manifest';
import { jwtGeneratorManifest } from '@/lib/catalog/manifests/jwt-generator.manifest';
import { urlParserManifest } from '@/lib/catalog/manifests/url-parser.manifest';
import { htmlFormatterManifest } from '@/lib/catalog/manifests/html-formatter.manifest';
import { cssFormatterManifest } from '@/lib/catalog/manifests/css-formatter.manifest';
import { jsFormatterManifest } from '@/lib/catalog/manifests/js-formatter.manifest';
import { sqlFormatterManifest } from '@/lib/catalog/manifests/sql-formatter.manifest';
import { xmlFormatterManifest } from '@/lib/catalog/manifests/xml-formatter.manifest';
import { xmlValidatorManifest } from '@/lib/catalog/manifests/xml-validator.manifest';
import { yamlValidatorManifest } from '@/lib/catalog/manifests/yaml-validator.manifest';
import { csvViewerManifest } from '@/lib/catalog/manifests/csv-viewer.manifest';
import { csvFormatterManifest } from '@/lib/catalog/manifests/csv-formatter.manifest';
import { curlGeneratorManifest } from '@/lib/catalog/manifests/curl-generator.manifest';
import { apiRequestBuilderManifest } from '@/lib/catalog/manifests/api-request-builder.manifest';
import { httpHeaderParserManifest } from '@/lib/catalog/manifests/http-header-parser.manifest';
import { userAgentParserManifest } from '@/lib/catalog/manifests/user-agent-parser.manifest';
import { colorPickerManifest } from '@/lib/catalog/manifests/color-picker.manifest';
import { colorContrastCheckerManifest } from '@/lib/catalog/manifests/color-contrast-checker.manifest';
import { cssBoxShadowGeneratorManifest } from '@/lib/catalog/manifests/css-box-shadow-generator.manifest';
import { cssGradientGeneratorManifest } from '@/lib/catalog/manifests/css-gradient-generator.manifest';
import { glassmorphismGeneratorManifest } from '@/lib/catalog/manifests/glassmorphism-generator.manifest';
import { neumorphismGeneratorManifest } from '@/lib/catalog/manifests/neumorphism-generator.manifest';
import { flexboxPlaygroundManifest } from '@/lib/catalog/manifests/flexbox-playground.manifest';
import { cssGridGeneratorManifest } from '@/lib/catalog/manifests/css-grid-generator.manifest';
import { svgBlobGeneratorManifest } from '@/lib/catalog/manifests/svg-blob-generator.manifest';
import { svgWaveGeneratorManifest } from '@/lib/catalog/manifests/svg-wave-generator.manifest';
import { cssAnimationGeneratorManifest } from '@/lib/catalog/manifests/css-animation-generator.manifest';
import { cssButtonGeneratorManifest } from '@/lib/catalog/manifests/css-button-generator.manifest';
import { imageCropperManifest } from '@/lib/catalog/manifests/image-cropper.manifest';
import { imageRotatorManifest } from '@/lib/catalog/manifests/image-rotator.manifest';
import { imageWatermarkToolManifest } from '@/lib/catalog/manifests/image-watermark-tool.manifest';
import { imageBackgroundRemoverManifest } from '@/lib/catalog/manifests/image-background-remover.manifest';
import { imageMetadataViewerManifest } from '@/lib/catalog/manifests/image-metadata-viewer.manifest';
import { exifViewerManifest } from '@/lib/catalog/manifests/exif-viewer.manifest';
import { colorPaletteExtractorManifest } from '@/lib/catalog/manifests/color-palette-extractor.manifest';
import { qrCodeGeneratorManifest } from '@/lib/catalog/manifests/qr-code-generator.manifest';
import { qrCodeScannerManifest } from '@/lib/catalog/manifests/qr-code-scanner.manifest';
import { barcodeGeneratorManifest } from '@/lib/catalog/manifests/barcode-generator.manifest';
import { pdfCompressorManifest } from '@/lib/catalog/manifests/pdf-compressor.manifest';
import { pdfSplitterManifest } from '@/lib/catalog/manifests/pdf-splitter.manifest';
import { pdfRotatorManifest } from '@/lib/catalog/manifests/pdf-rotator.manifest';
import { pdfPageRemoverManifest } from '@/lib/catalog/manifests/pdf-page-remover.manifest';
import { pdfUnlockerManifest } from '@/lib/catalog/manifests/pdf-unlocker.manifest';
import { pdfProtectorManifest } from '@/lib/catalog/manifests/pdf-protector.manifest';
import { pdfWatermarkToolManifest } from '@/lib/catalog/manifests/pdf-watermark-tool.manifest';
import { pdfPageNumberingManifest } from '@/lib/catalog/manifests/pdf-page-numbering.manifest';
import { pdfMetadataViewerManifest } from '@/lib/catalog/manifests/pdf-metadata-viewer.manifest';
import { pdfOcrToolManifest } from '@/lib/catalog/manifests/pdf-ocr-tool.manifest';
import { pdfSignatureVerifierManifest } from '@/lib/catalog/manifests/pdf-signature-verifier.manifest';
import { pdfSignerManifest } from '@/lib/catalog/manifests/pdf-signer.manifest';
import { pdfPasswordRemoverManifest } from '@/lib/catalog/manifests/pdf-password-remover.manifest';
import { commitMessageGeneratorManifest } from '@/lib/catalog/manifests/commit-message-generator.manifest';
import { readmeGeneratorManifest } from '@/lib/catalog/manifests/readme-generator.manifest';
import { userStoryGeneratorManifest } from '@/lib/catalog/manifests/user-story-generator.manifest';
import { sqlQueryGeneratorManifest } from '@/lib/catalog/manifests/sql-query-generator.manifest';
import { bashCommandGeneratorManifest } from '@/lib/catalog/manifests/bash-command-generator.manifest';
import { excelFormulaGeneratorManifest } from '@/lib/catalog/manifests/excel-formula-generator.manifest';
import { metaDescriptionGeneratorManifest } from '@/lib/catalog/manifests/meta-description-generator.manifest';
import { blogTitleGeneratorManifest } from '@/lib/catalog/manifests/blog-title-generator.manifest';
import { meetingNotesSummarizerManifest } from '@/lib/catalog/manifests/meeting-notes-summarizer.manifest';
import { promptGeneratorManifest } from '@/lib/catalog/manifests/prompt-generator.manifest';
import { promptRefinerManifest } from '@/lib/catalog/manifests/prompt-refiner.manifest';
import { aiEmailWriterManifest } from '@/lib/catalog/manifests/ai-email-writer.manifest';
import { aiResumeBuilderManifest } from '@/lib/catalog/manifests/ai-resume-builder.manifest';
import { aiCoverLetterGeneratorManifest } from '@/lib/catalog/manifests/ai-cover-letter-generator.manifest';
import { aiActionItemExtractorManifest } from '@/lib/catalog/manifests/ai-action-item-extractor.manifest';
import { aiJobDescriptionGeneratorManifest } from '@/lib/catalog/manifests/ai-job-description-generator.manifest';
import { aiSopGeneratorManifest } from '@/lib/catalog/manifests/ai-sop-generator.manifest';
import { aiDocumentationGeneratorManifest } from '@/lib/catalog/manifests/ai-documentation-generator.manifest';
import { homeLoanEmiCalculatorManifest } from '@/lib/catalog/manifests/home-loan-emi-calculator.manifest';
import { propertyTaxCalculatorManifest } from '@/lib/catalog/manifests/property-tax-calculator.manifest';
import { rentVsBuyCalculatorManifest } from '@/lib/catalog/manifests/rent-vs-buy-calculator.manifest';
import { downPaymentCalculatorManifest } from '@/lib/catalog/manifests/down-payment-calculator.manifest';
import { mortgageCalculatorManifest } from '@/lib/catalog/manifests/mortgage-calculator.manifest';
import { rentalYieldCalculatorManifest } from '@/lib/catalog/manifests/rental-yield-calculator.manifest';
import { propertyAppreciationCalculatorManifest } from '@/lib/catalog/manifests/property-appreciation-calculator.manifest';
import { constructionCostCalculatorManifest } from '@/lib/catalog/manifests/construction-cost-calculator.manifest';
import { homeRenovationCalculatorManifest } from '@/lib/catalog/manifests/home-renovation-calculator.manifest';
import { interiorCostCalculatorManifest } from '@/lib/catalog/manifests/interior-cost-calculator.manifest';
import { concreteCalculatorManifest } from '@/lib/catalog/manifests/concrete-calculator.manifest';
import { cementCalculatorManifest } from '@/lib/catalog/manifests/cement-calculator.manifest';
import { sandCalculatorManifest } from '@/lib/catalog/manifests/sand-calculator.manifest';
import { brickCalculatorManifest } from '@/lib/catalog/manifests/brick-calculator.manifest';
import { tileCalculatorManifest } from '@/lib/catalog/manifests/tile-calculator.manifest';
import { paintCalculatorManifest } from '@/lib/catalog/manifests/paint-calculator.manifest';
import { steelWeightCalculatorManifest } from '@/lib/catalog/manifests/steel-weight-calculator.manifest';
import { excavationCalculatorManifest } from '@/lib/catalog/manifests/excavation-calculator.manifest';
import { plasterCalculatorManifest } from '@/lib/catalog/manifests/plaster-calculator.manifest';
import { aggregateCalculatorManifest } from '@/lib/catalog/manifests/aggregate-calculator.manifest';
import { solarPanelCalculatorManifest } from '@/lib/catalog/manifests/solar-panel-calculator.manifest';
import { batteryBackupCalculatorManifest } from '@/lib/catalog/manifests/battery-backup-calculator.manifest';
import { upsCalculatorManifest } from '@/lib/catalog/manifests/ups-calculator.manifest';
import { inverterCalculatorManifest } from '@/lib/catalog/manifests/inverter-calculator.manifest';
import { powerConsumptionCalculatorManifest } from '@/lib/catalog/manifests/power-consumption-calculator.manifest';
import { kwToHpConverterManifest } from '@/lib/catalog/manifests/kw-to-hp-converter.manifest';
import { energyCostCalculatorManifest } from '@/lib/catalog/manifests/energy-cost-calculator.manifest';
import { evChargingCostCalculatorManifest } from '@/lib/catalog/manifests/ev-charging-cost-calculator.manifest';
import { mileageCalculatorManifest } from '@/lib/catalog/manifests/mileage-calculator.manifest';
import { tripCostCalculatorManifest } from '@/lib/catalog/manifests/trip-cost-calculator.manifest';
import { carLoanCalculatorManifest } from '@/lib/catalog/manifests/car-loan-calculator.manifest';
import { bikeLoanCalculatorManifest } from '@/lib/catalog/manifests/bike-loan-calculator.manifest';
import { vehicleDepreciationCalculatorManifest } from '@/lib/catalog/manifests/vehicle-depreciation-calculator.manifest';
import { evSavingsCalculatorManifest } from '@/lib/catalog/manifests/ev-savings-calculator.manifest';
import { roadTripPlannerCalculatorManifest } from '@/lib/catalog/manifests/road-trip-planner-calculator.manifest';
import { fuelEfficiencyConverterManifest } from '@/lib/catalog/manifests/fuel-efficiency-converter.manifest';
import { carAffordabilityCalculatorManifest } from '@/lib/catalog/manifests/car-affordability-calculator.manifest';
import { amazonFeeCalculatorManifest } from '@/lib/catalog/manifests/amazon-fee-calculator.manifest';
import { flipkartFeeCalculatorManifest } from '@/lib/catalog/manifests/flipkart-fee-calculator.manifest';
import { shopifyProfitCalculatorManifest } from '@/lib/catalog/manifests/shopify-profit-calculator.manifest';
import { productMarginCalculatorManifest } from '@/lib/catalog/manifests/product-margin-calculator.manifest';
import { breakEvenCalculatorManifest } from '@/lib/catalog/manifests/break-even-calculator.manifest';
import { roiCalculatorManifest } from '@/lib/catalog/manifests/roi-calculator.manifest';
import { sellingPriceCalculatorManifest } from '@/lib/catalog/manifests/selling-price-calculator.manifest';
import { commissionCalculatorManifest } from '@/lib/catalog/manifests/commission-calculator.manifest';
import { shippingCostCalculatorManifest } from '@/lib/catalog/manifests/shipping-cost-calculator.manifest';
import { marketplaceFeeCalculatorManifest } from '@/lib/catalog/manifests/marketplace-fee-calculator.manifest';
import { youtubeThumbnailDownloaderManifest } from '@/lib/catalog/manifests/youtube-thumbnail-downloader.manifest';
import { youtubeTagGeneratorManifest } from '@/lib/catalog/manifests/youtube-tag-generator.manifest';
import { youtubeTitleGeneratorManifest } from '@/lib/catalog/manifests/youtube-title-generator.manifest';
import { instagramEngagementCalculatorManifest } from '@/lib/catalog/manifests/instagram-engagement-calculator.manifest';
import { tiktokEngagementCalculatorManifest } from '@/lib/catalog/manifests/tiktok-engagement-calculator.manifest';
import { hashtagGeneratorManifest } from '@/lib/catalog/manifests/hashtag-generator.manifest';
import { thumbnailAspectRatioCalculatorManifest } from '@/lib/catalog/manifests/thumbnail-aspect-ratio-calculator.manifest';
import { influencerRateCalculatorManifest } from '@/lib/catalog/manifests/influencer-rate-calculator.manifest';
import { cpmCalculatorManifest } from '@/lib/catalog/manifests/cpm-calculator.manifest';
import { ctrCalculatorManifest } from '@/lib/catalog/manifests/ctr-calculator.manifest';
import { roasCalculatorManifest } from '@/lib/catalog/manifests/roas-calculator.manifest';
import { burnRateCalculatorManifest } from '@/lib/catalog/manifests/burn-rate-calculator.manifest';
import { profitForecastCalculatorManifest } from '@/lib/catalog/manifests/profit-forecast-calculator.manifest';
import { invoiceGeneratorManifest } from '@/lib/catalog/manifests/invoice-generator.manifest';
import { quoteGeneratorManifest } from '@/lib/catalog/manifests/quote-generator.manifest';
import { marksPercentageCalculatorManifest } from '@/lib/catalog/manifests/marks-percentage-calculator.manifest';
import { studyHoursCalculatorManifest } from '@/lib/catalog/manifests/study-hours-calculator.manifest';
import { examScorePredictorManifest } from '@/lib/catalog/manifests/exam-score-predictor.manifest';
import { rankPredictorManifest } from '@/lib/catalog/manifests/rank-predictor.manifest';
import { proteinIntakeCalculatorManifest } from '@/lib/catalog/manifests/protein-intake-calculator.manifest';
import { pregnancyWeekCalculatorManifest } from '@/lib/catalog/manifests/pregnancy-week-calculator.manifest';
import { satelliteTrackerManifest } from '@/lib/catalog/manifests/satellite-tracker.manifest';
import { lifeTimelineSimulatorManifest } from '@/lib/catalog/manifests/life-timeline-simulator.manifest';
import { randomCuriosityGeneratorManifest } from '@/lib/catalog/manifests/random-curiosity-generator.manifest';
import { howInternetWorksManifest } from '@/lib/catalog/manifests/how-internet-works.manifest';
import { howHttpsWorksManifest } from '@/lib/catalog/manifests/how-https-works.manifest';
import { howGpsWorksManifest } from '@/lib/catalog/manifests/how-gps-works.manifest';
import { howUpiWorksManifest } from '@/lib/catalog/manifests/how-upi-works.manifest';
import { howCloudComputingWorksManifest } from '@/lib/catalog/manifests/how-cloud-computing-works.manifest';
import { howBanksCreateMoneyManifest } from '@/lib/catalog/manifests/how-banks-create-money.manifest';
import { birthdayUniverseExplorerManifest } from '@/lib/catalog/manifests/birthday-universe-explorer.manifest';
import { skyAtYourBirthManifest } from '@/lib/catalog/manifests/sky-at-your-birth.manifest';
import { solarSystemExplorerManifest } from '@/lib/catalog/manifests/solar-system-explorer.manifest';
import { rocketLaunchSimulatorManifest } from '@/lib/catalog/manifests/rocket-launch-simulator.manifest';
import { earthDayNightSimulatorManifest } from '@/lib/catalog/manifests/earth-day-night-simulator.manifest';
import { antipodeFinderManifest } from '@/lib/catalog/manifests/antipode-finder.manifest';
import { internetRouteSimulatorManifest } from '@/lib/catalog/manifests/internet-route-simulator.manifest';
import { floodSimulatorManifest } from '@/lib/catalog/manifests/flood-simulator.manifest';
import { worldPopulationSimulatorManifest } from '@/lib/catalog/manifests/world-population-simulator.manifest';
import { countryStatsManifest } from '@/lib/catalog/manifests/country-stats.manifest';
import {
  whatIfEarthStoppedSpinningManifest,
  whatIfMoonDisappearedManifest,
  whatIfGravityDoubledManifest,
  whatIfEarthWasTwiceBiggerManifest,
  whatIfHumansLived200YearsManifest,
  whatIfDinosaursNeverWentExtinctManifest
} from '@/lib/catalog/manifests/what-if-scenarios.manifest';
import { humanBodyExplorerManifest } from '@/lib/catalog/manifests/human-body-explorer.manifest';
import { earthHistoryTimelineManifest } from '@/lib/catalog/manifests/earth-history-timeline.manifest';
import { biodataMakerManifest } from '@/lib/catalog/manifests/biodata-maker.manifest';
import { resumeBuilderManifest } from '@/lib/catalog/manifests/resume-builder.manifest';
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
  videoEditorManifest,
  socialMediaResizerManifest,
  instagramResizerManifest,
  facebookResizerManifest,
  youtubeResizerManifest,
  linkedinResizerManifest,
  twitterResizerManifest,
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
  wordToPdfManifest,
  pdfToWordManifest,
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
  lengthConverterManifest,
  weightConverterManifest,
  volumeConverterManifest,
  speedConverterManifest,
  pressureConverterManifest,
  energyConverterManifest,
  powerConverterManifest,
  torqueConverterManifest,
  densityConverterManifest,
  fuelEconomyConverterManifest,
  dataStorageConverterManifest,
  frequencyConverterManifest,
  angleConverterManifest,
  areaConverterManifest,
  currencyConverterManifest,
  caseConverterManifest,
  removeDuplicateLinesManifest,
  textSorterManifest,
  textReverserManifest,
  slugGeneratorManifest,
  characterCounterManifest,
  lineCounterManifest,
  readingTimeCalculatorManifest,
  keywordDensityCheckerManifest,
  textDiffCheckerManifest,
  findReplaceToolManifest,
  regexTesterManifest,
  regexGeneratorManifest,
  markdownEditorManifest,
  markdownToHtmlManifest,
  htmlToMarkdownManifest,
  removeExtraSpacesManifest,
  removeEmptyLinesManifest,
  randomTextGeneratorManifest,
  loremIpsumGeneratorManifest,
  base64EncoderDecoderManifest,
  hashGeneratorManifest,
  sha256GeneratorManifest,
  md5GeneratorManifest,
  uuidGeneratorManifest,
  passwordGeneratorManifest,
  passwordStrengthCheckerManifest,
  jwtDecoderManifest,
  jwtGeneratorManifest,
  urlParserManifest,
  htmlFormatterManifest,
  cssFormatterManifest,
  jsFormatterManifest,
  sqlFormatterManifest,
  xmlFormatterManifest,
  xmlValidatorManifest,
  yamlValidatorManifest,
  csvViewerManifest,
  csvFormatterManifest,
  curlGeneratorManifest,
  apiRequestBuilderManifest,
  httpHeaderParserManifest,
  userAgentParserManifest,
  colorPickerManifest,
  colorContrastCheckerManifest,
  cssBoxShadowGeneratorManifest,
  cssGradientGeneratorManifest,
  glassmorphismGeneratorManifest,
  neumorphismGeneratorManifest,
  flexboxPlaygroundManifest,
  cssGridGeneratorManifest,
  svgBlobGeneratorManifest,
  svgWaveGeneratorManifest,
  cssAnimationGeneratorManifest,
  cssButtonGeneratorManifest,
  imageCropperManifest,
  imageRotatorManifest,
  imageWatermarkToolManifest,
  imageBackgroundRemoverManifest,
  imageMetadataViewerManifest,
  exifViewerManifest,
  colorPaletteExtractorManifest,
  qrCodeGeneratorManifest,
  qrCodeScannerManifest,
  barcodeGeneratorManifest,
  pdfCompressorManifest,
  pdfSplitterManifest,
  pdfRotatorManifest,
  pdfPageRemoverManifest,
  pdfUnlockerManifest,
  pdfPasswordRemoverManifest,
  pdfProtectorManifest,
  pdfWatermarkToolManifest,
  pdfPageNumberingManifest,
  pdfMetadataViewerManifest,
  pdfOcrToolManifest,
  pdfSignatureVerifierManifest,
  pdfSignerManifest,
  commitMessageGeneratorManifest,
  readmeGeneratorManifest,
  userStoryGeneratorManifest,
  sqlQueryGeneratorManifest,
  bashCommandGeneratorManifest,
  excelFormulaGeneratorManifest,
  metaDescriptionGeneratorManifest,
  blogTitleGeneratorManifest,
  meetingNotesSummarizerManifest,
  promptGeneratorManifest,
  promptRefinerManifest,
  aiEmailWriterManifest,
  aiResumeBuilderManifest,
  aiCoverLetterGeneratorManifest,
  aiActionItemExtractorManifest,
  aiJobDescriptionGeneratorManifest,
  aiSopGeneratorManifest,
  aiDocumentationGeneratorManifest,
  homeLoanEmiCalculatorManifest,
  propertyTaxCalculatorManifest,
  rentVsBuyCalculatorManifest,
  downPaymentCalculatorManifest,
  mortgageCalculatorManifest,
  rentalYieldCalculatorManifest,
  propertyAppreciationCalculatorManifest,
  constructionCostCalculatorManifest,
  homeRenovationCalculatorManifest,
  interiorCostCalculatorManifest,
  concreteCalculatorManifest,
  cementCalculatorManifest,
  sandCalculatorManifest,
  brickCalculatorManifest,
  tileCalculatorManifest,
  paintCalculatorManifest,
  steelWeightCalculatorManifest,
  excavationCalculatorManifest,
  plasterCalculatorManifest,
  aggregateCalculatorManifest,
  solarPanelCalculatorManifest,
  batteryBackupCalculatorManifest,
  upsCalculatorManifest,
  inverterCalculatorManifest,
  powerConsumptionCalculatorManifest,
  kwToHpConverterManifest,
  energyCostCalculatorManifest,
  evChargingCostCalculatorManifest,
  mileageCalculatorManifest,
  tripCostCalculatorManifest,
  carLoanCalculatorManifest,
  bikeLoanCalculatorManifest,
  vehicleDepreciationCalculatorManifest,
  evSavingsCalculatorManifest,
  roadTripPlannerCalculatorManifest,
  fuelEfficiencyConverterManifest,
  carAffordabilityCalculatorManifest,
  amazonFeeCalculatorManifest,
  flipkartFeeCalculatorManifest,
  shopifyProfitCalculatorManifest,
  productMarginCalculatorManifest,
  breakEvenCalculatorManifest,
  roiCalculatorManifest,
  sellingPriceCalculatorManifest,
  commissionCalculatorManifest,
  shippingCostCalculatorManifest,
  marketplaceFeeCalculatorManifest,
  youtubeThumbnailDownloaderManifest,
  youtubeTagGeneratorManifest,
  youtubeTitleGeneratorManifest,
  instagramEngagementCalculatorManifest,
  tiktokEngagementCalculatorManifest,
  hashtagGeneratorManifest,
  thumbnailAspectRatioCalculatorManifest,
  influencerRateCalculatorManifest,
  cpmCalculatorManifest,
  ctrCalculatorManifest,
  roasCalculatorManifest,
  burnRateCalculatorManifest,
  profitForecastCalculatorManifest,
  invoiceGeneratorManifest,
  quoteGeneratorManifest,
  marksPercentageCalculatorManifest,
  studyHoursCalculatorManifest,
  examScorePredictorManifest,
  rankPredictorManifest,
  proteinIntakeCalculatorManifest,
  pregnancyWeekCalculatorManifest,
  satelliteTrackerManifest,
  lifeTimelineSimulatorManifest,
  randomCuriosityGeneratorManifest,
  howInternetWorksManifest,
  howHttpsWorksManifest,
  howGpsWorksManifest,
  howUpiWorksManifest,
  howCloudComputingWorksManifest,
  howBanksCreateMoneyManifest,
  birthdayUniverseExplorerManifest,
  skyAtYourBirthManifest,
  solarSystemExplorerManifest,
  rocketLaunchSimulatorManifest,
  earthDayNightSimulatorManifest,
  antipodeFinderManifest,
  internetRouteSimulatorManifest,
  floodSimulatorManifest,
  worldPopulationSimulatorManifest,
  countryStatsManifest,
  whatIfEarthStoppedSpinningManifest,
  whatIfMoonDisappearedManifest,
  whatIfGravityDoubledManifest,
  whatIfEarthWasTwiceBiggerManifest,
  whatIfHumansLived200YearsManifest,
  whatIfDinosaursNeverWentExtinctManifest,
  humanBodyExplorerManifest,
  earthHistoryTimelineManifest,
  biodataMakerManifest,
  resumeBuilderManifest,
  screenshotMockupSuiteManifest,
  wordDocumentViewerManifest,
  imageDiffViewerManifest,
  aesEncryptionDecryptionManifest,
  hmacGeneratorManifest,
  imageToTextManifest,
  svgToPngManifest,
  batchImageCompressorManifest,
  imageUpscalerManifest,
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
