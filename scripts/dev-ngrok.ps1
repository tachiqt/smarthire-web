$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$clientRoot = Split-Path -Parent $scriptDir

. "$scriptDir\load-ngrok-env.ps1"
& npx next dev