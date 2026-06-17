$manifests = @(
  @("bmr-calculator", "HealthApplication"),
  @("body-fat-calculator", "HealthApplication"),
  @("ideal-weight-calculator", "HealthApplication"),
  @("pregnancy-due-date-calculator", "HealthApplication"),
  @("ovulation-calculator", "HealthApplication"),
  @("water-intake-calculator", "HealthApplication"),
  
  @("gpa-calculator", "EducationalApplication"),
  @("cgpa-calculator", "EducationalApplication"),
  @("percentage-calculator", "EducationalApplication"),
  @("grade-calculator", "EducationalApplication"),
  @("attendance-calculator", "EducationalApplication"),
  
  @("youtube-money-calculator", "BusinessApplication"),
  @("electricity-bill-calculator", "BusinessApplication"),
  @("solar-roi-calculator", "BusinessApplication"),
  @("fuel-cost-calculator", "BusinessApplication"),
  @("startup-runway-calculator", "BusinessApplication"),
  @("cac-ltv-calculator", "BusinessApplication"),
  @("saas-pricing-calculator", "BusinessApplication"),
  @("business-valuation-calculator", "BusinessApplication")
)

foreach ($item in $manifests) {
  $id = $item[0]
  $cat = $item[1]
  
  $parts = $id -split '-'
  $pascal = ""
  foreach ($part in $parts) {
    $pascal += $part.Substring(0,1).ToUpper() + $part.Substring(1)
  }
  $varName = $pascal.Substring(0,1).ToLower() + $pascal.Substring(1) + "Manifest"
  
  $content = "import type { ToolManifest } from '@/lib/catalog/types';`n`nexport const $($varName): ToolManifest = {`n  toolId: '$id',`n  schema: {`n    applicationCategory: '$cat',`n    operatingSystem: 'Any',`n    price: '0',`n    priceCurrency: 'USD',`n    faqCount: 4,`n  },`n};`n"

  $filePath = "d:\poc\TVREPO\lib\catalog\manifests\$id.manifest.ts"
  [System.IO.File]::WriteAllText($filePath, $content, [System.Text.Encoding]::UTF8)
  Write-Host "Created $id.manifest.ts"
}
