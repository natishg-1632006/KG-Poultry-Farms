param(
    [Parameter(Mandatory = $true)]
    [string]$VersionName
)

$ErrorActionPreference = "Stop"

Write-Host "Building web bundle for v$VersionName..." -ForegroundColor Cyan
npm run build
if ($LASTEXITCODE -ne 0) {
    throw "npm run build failed."
}

$outDir = Join-Path $PSScriptRoot "..\release-bundles"
if (-not (Test-Path $outDir)) {
    New-Item -ItemType Directory -Path $outDir | Out-Null
}

$zipPath = Join-Path $outDir "kg-web-v$VersionName.zip"
if (Test-Path $zipPath) {
    Remove-Item $zipPath -Force
}

$distPath = Join-Path $PSScriptRoot "..\dist\*"
Compress-Archive -Path $distPath -DestinationPath $zipPath -Force

$item = Get-Item $zipPath
$checksum = (Get-FileHash -Path $zipPath -Algorithm SHA256).Hash.ToLower()
Write-Host ""
Write-Host "Live update bundle ready!" -ForegroundColor Green
Write-Host "File     : $($item.FullName)"
Write-Host "Size     : $([math]::Round($item.Length / 1MB, 2)) MB"
Write-Host "Checksum : $checksum"
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Yellow
Write-Host "1. Upload $($item.Name) to Firebase Storage / GitHub Releases."
Write-Host "2. In Firebase Realtime DB, update 'webUpdate' with a higher versionCode, versionName '$VersionName', bundleUrl, and checksum '$checksum'."
