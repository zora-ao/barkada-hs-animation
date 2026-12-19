# Run once after cloning:  powershell -ExecutionPolicy Bypass -File .\setup.ps1
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
function Test-Tool($name) { [bool](Get-Command $name -ErrorAction SilentlyContinue) }
$missing = @()
if (-not (Test-Tool node))   { $missing += 'OpenJS.NodeJS.LTS' }
if (-not (Test-Tool ffmpeg)) { $missing += 'Gyan.FFmpeg' }
if ($missing.Count) {
  Write-Host 'Please install these first, then open a NEW terminal and run setup.ps1 again:' -ForegroundColor Yellow
  $missing | ForEach-Object { Write-Host "  winget install $_" }
  exit 1
}
npm.cmd ci --prefix engine --no-audit --no-fund
if ($LASTEXITCODE) { exit 1 }
if (-not (Test-Path 'engine\.env')) { Copy-Item 'engine\.env.example' 'engine\.env'; Write-Host 'Created engine\.env (put your ElevenLabs key there if you have one).' }
node engine/tools/doctor.js
exit $LASTEXITCODE
