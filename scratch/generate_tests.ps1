$tests = @(
  # Health family calculators
  @("calorie-calculator", "CalorieCalculator", "HealthFamilyCalculators"),
  @("bmr-calculator", "BmrCalculator", "HealthFamilyCalculators"),
  @("body-fat-calculator", "BodyFatCalculator", "HealthFamilyCalculators"),
  @("ideal-weight-calculator", "IdealWeightCalculator", "HealthFamilyCalculators"),
  @("pregnancy-due-date-calculator", "PregnancyDueDateCalculator", "HealthFamilyCalculators"),
  @("ovulation-calculator", "OvulationCalculator", "HealthFamilyCalculators"),
  @("water-intake-calculator", "WaterIntakeCalculator", "HealthFamilyCalculators"),

  # Education calculators
  @("gpa-calculator", "GpaCalculator", "EducationCalculators"),
  @("cgpa-calculator", "CgpaCalculator", "EducationCalculators"),
  @("percentage-calculator", "PercentageCalculator", "EducationCalculators"),
  @("grade-calculator", "GradeCalculator", "EducationCalculators"),
  @("attendance-calculator", "AttendanceCalculator", "EducationCalculators"),

  # Business/Creator/Startup calculators
  @("youtube-money-calculator", "YoutubeMoneyCalculator", "BusinessCreatorCalculators"),
  @("electricity-bill-calculator", "ElectricityBillCalculator", "BusinessCreatorCalculators"),
  @("solar-roi-calculator", "SolarRoiCalculator", "BusinessCreatorCalculators"),
  @("fuel-cost-calculator", "FuelCostCalculator", "BusinessCreatorCalculators"),
  @("startup-runway-calculator", "StartupRunwayCalculator", "BusinessCreatorCalculators"),
  @("cac-ltv-calculator", "CacLtvCalculator", "BusinessCreatorCalculators"),
  @("saas-pricing-calculator", "SaasPricingCalculator", "BusinessCreatorCalculators"),
  @("business-valuation-calculator", "BusinessValuationCalculator", "BusinessCreatorCalculators")
)

foreach ($item in $tests) {
  $id = $item[0]
  $name = $item[1]
  $engine = $item[2]
  
  $content = "import { defineToolTests } from '@/test-utils/tool-test-factory';`nimport $($engine) from '@/components/tools/calculators/$($engine)';`n`ndefineToolTests({`n  Component: $($engine),`n  toolId: '$id',`n});`n"
  
  $filePath = "d:\poc\TVREPO\components\tools\calculators\$name.test.tsx"
  [System.IO.File]::WriteAllText($filePath, $content, [System.Text.Encoding]::UTF8)
  Write-Host "Created $name.test.tsx"
}
