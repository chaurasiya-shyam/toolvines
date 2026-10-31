<#
.SYNOPSIS
  ToolVines SEO CLI Helper - Dispatches Claude SEO Python scripts in PowerShell.
.EXAMPLE
  .\seo doctor
  .\seo audit https://www.toolvines.com
  .\seo schema https://www.toolvines.com/tools/image-compressor
  .\seo technical https://www.toolvines.com
  .\seo sitemap https://www.toolvines.com
  .\seo agentic https://www.toolvines.com
#>

param(
    [Parameter(Position=0, Mandatory=$true)]
    [string]$Command,

    [Parameter(Position=1, ValueFromRemainingArguments=$true)]
    [string[]]$ArgsList
)

$PythonExe = "C:\Users\chaur\.claude\skills\seo\.venv\Scripts\python.exe"
$ScriptsDir = "C:\Users\chaur\.claude\skills\seo\scripts"
$RuntimePy = Join-Path $ScriptsDir "runtime.py"

if (-not (Test-Path $PythonExe)) {
    Write-Error "SEO Python runtime not found at: $PythonExe"
    exit 1
}

$TargetUrl = if ($ArgsList.Count -gt 0) { $ArgsList[0] } else { "https://www.toolvines.com" }

switch ($Command.ToLower()) {
    "doctor" {
        Write-Host "Running Claude SEO Doctor..." -ForegroundColor Cyan
        & $PythonExe $RuntimePy doctor --json
    }
    "sitemap" {
        Write-Host "Auditing sitemaps for $TargetUrl..." -ForegroundColor Cyan
        & $PythonExe (Join-Path $ScriptsDir "sitemap_discovery.py") $TargetUrl --json
    }
    "agentic" {
        Write-Host "Auditing AI Agent and Bot matrix for $TargetUrl..." -ForegroundColor Cyan
        & $PythonExe (Join-Path $ScriptsDir "agentic_check.py") $TargetUrl --ua-matrix --json
    }
    "schema" {
        Write-Host "Validating structured data schema for $TargetUrl..." -ForegroundColor Cyan
        $json = & $PythonExe (Join-Path $ScriptsDir "fetch_page.py") $TargetUrl --json | ConvertFrom-Json
        $json.structured_data | ConvertTo-Json -Depth 6
    }
    "technical" {
        Write-Host "Running technical SEO audit on $TargetUrl..." -ForegroundColor Cyan
        $json = & $PythonExe (Join-Path $ScriptsDir "fetch_page.py") $TargetUrl --json | ConvertFrom-Json
        [PSCustomObject]@{
            url = $json.url
            status_code = $json.status_code
            is_spa = $json.is_spa
            headers = [PSCustomObject]@{
                content_type = $json.headers."Content-Type"
                cache_control = $json.headers."Cache-Control"
                content_security_policy = $json.headers."Content-Security-Policy"
                strict_transport_security = $json.headers."Strict-Transport-Security"
                link_rel = $json.headers."Link"
            }
            canonical = ($json.content | Select-String -Pattern '<link[^>]*rel="canonical"[^>]*href="([^"]+)"').Matches.Groups[1].Value
            schema_blocks = $json.structured_data.block_count
        } | ConvertTo-Json -Depth 4
    }
    "audit" {
        Write-Host "==========================================" -ForegroundColor Green
        Write-Host " Full SEO Audit: $TargetUrl" -ForegroundColor Green
        Write-Host "==========================================" -ForegroundColor Green
        
        Write-Host "`n[1/3] Checking Sitemap Discovery..." -ForegroundColor Cyan
        & $PythonExe (Join-Path $ScriptsDir "sitemap_discovery.py") $TargetUrl --json

        Write-Host "`n[2/3] Checking Agent & Crawler Access Matrix..." -ForegroundColor Cyan
        & $PythonExe (Join-Path $ScriptsDir "agentic_check.py") $TargetUrl --ua-matrix --json

        Write-Host "`n[3/3] Inspecting HTTP, Canonicals & Schemas..." -ForegroundColor Cyan
        & $PythonExe (Join-Path $ScriptsDir "fetch_page.py") $TargetUrl --json
    }
    "render" {
        Write-Host "Rendering page with Playwright (mobile)..." -ForegroundColor Cyan
        & $PythonExe (Join-Path $ScriptsDir "render_page.py") $TargetUrl --viewport mobile --json
    }
    "programmatic" {
        Write-Host "Validating programmatic routes and SEO rules..." -ForegroundColor Cyan
        pnpm validate-seo
        pnpm audit-seo
    }
    "indexnow" {
        Write-Host "Submitting canonical URLs to IndexNow (Bing, Yandex, Naver, Seznam, Yep, Amazon)..." -ForegroundColor Cyan
        pnpm tsx scripts/submit-indexnow.ts @ArgsList
    }
    default {
        # Fallback to runtime.py run <command>
        Write-Host "Dispatching $Command via runtime.py..." -ForegroundColor Cyan
        & $PythonExe $RuntimePy run "$Command.py" @ArgsList
    }
}

