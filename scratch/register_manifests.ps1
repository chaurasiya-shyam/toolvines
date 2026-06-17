$registryFile = "d:\poc\TVREPO\lib\catalog\manifests\registry.ts"
$content = Get-Content -Path $registryFile -Raw

$imports = @"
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
import { validateManifestRegistryOrThrow }
"@

# Replace the single validateManifestRegistryOrThrow import to inject all new imports before it
$content = $content -replace "import { validateManifestRegistryOrThrow }", $imports

# Inject into the manifests array before the closing bracket '];'
$arrayEntries = @"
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
"@

$content = $content -replace "\];\s*validateManifestRegistryOrThrow", ($arrayEntries + "`nvalidateManifestRegistryOrThrow")

[System.IO.File]::WriteAllText($registryFile, $content, [System.Text.Encoding]::UTF8)
Write-Host "Updated registry.ts"
