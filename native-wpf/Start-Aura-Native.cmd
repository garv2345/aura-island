@echo off
cd /d "%~dp0"
if not exist "%~dp0publish\Aura.Native.exe" (
  echo Build the prototype first with powershell -File Build.ps1
  exit /b 1
)
start "" "%~dp0publish\Aura.Native.exe" --open
