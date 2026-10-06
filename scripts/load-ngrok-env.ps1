$ErrorActionPreference = "Stop"
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$clientRoot = Split-Path -Parent $scriptDir
$envFile = Join-Path $clientRoot ".env.ngrok.local"

if (-not (Test-Path $envFile)) {
  Write-Error "Missing $envFile"
}

Get-Content $envFile | ForEach-Object {
  if ($_ -match '^\s*#' -or $_ -notmatch '=') { return }
  $name, $value = $_ -split '=', 2
  Set-Item -Path "env:$($name.Trim())" -Value $value.Trim()
}

Set-Location $clientRoot
