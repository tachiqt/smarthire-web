param(
  [Parameter(Mandatory = $true)]
  [ValidateSet('build', 'start')]
  [string]$Action
)

. "$PSScriptRoot\load-ngrok-env.ps1"

if ($Action -eq 'build') {
  Write-Host "Building frontend (production + ngrok URLs)..." -ForegroundColor Cyan
  & npx next build
  exit $LASTEXITCODE
}

Write-Host "Starting frontend (production) on port $env:PORT..." -ForegroundColor Cyan

$standaloneDir = Join-Path $clientRoot ".next\standalone"
$standaloneServer = Join-Path $standaloneDir "server.js"

if (Test-Path $standaloneServer) {
  $staticSrc = Join-Path $clientRoot ".next\static"
  $staticDest = Join-Path $standaloneDir ".next\static"
  $publicSrc = Join-Path $clientRoot "public"
  $publicDest = Join-Path $standaloneDir "public"

  if (Test-Path $staticSrc) {
    Copy-Item -Path $staticSrc -Destination $staticDest -Recurse -Force
  }
  if (Test-Path $publicSrc) {
    Copy-Item -Path $publicSrc -Destination $publicDest -Recurse -Force
  }

  Set-Location $standaloneDir
  & node server.js
  exit $LASTEXITCODE
}

& npx next start -p $env:PORT -H $env:HOSTNAME
