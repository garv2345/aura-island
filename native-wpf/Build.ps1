param([switch]$Audit)
$ErrorActionPreference='Stop'
$projectRoot=Split-Path -Parent $PSScriptRoot
$dotnetPath=Join-Path $projectRoot '.tools\dotnet\dotnet.exe'
if(-not (Test-Path -LiteralPath $dotnetPath)){
  $sdkCommand=Get-Command dotnet -ErrorAction SilentlyContinue
  if(-not $sdkCommand){throw 'Install the Microsoft .NET 10 SDK to build. The published executable does not need the SDK.'}
  $dotnetPath=$sdkCommand.Source
}
$env:DOTNET_CLI_TELEMETRY_OPTOUT='1'
& $dotnetPath publish (Join-Path $PSScriptRoot 'Aura.Native.csproj') -c Release -r win-x64 --self-contained true -p:PublishSingleFile=true -p:IncludeNativeLibrariesForSelfExtract=true -p:DebugType=None -p:DebugSymbols=false -o (Join-Path $PSScriptRoot 'publish') --nologo
if($LASTEXITCODE -ne 0){throw 'Native build failed.'}
if($Audit){
  Push-Location $projectRoot
  try{
    $probe=Start-Process -FilePath (Join-Path $PSScriptRoot 'publish\Aura.Native.exe') -ArgumentList '--audit' -WindowStyle Hidden -PassThru -Wait
    Get-Content -LiteralPath 'test-output\native-audit.json'
    if($probe.ExitCode -ne 0){throw 'Native audit failed.'}
  } finally {Pop-Location}
}
