@echo off
cd /d "%~dp0"
if exist "%LOCALAPPDATA%\Programs\Aura Island\Aura Island.exe" (
  start "" "%LOCALAPPDATA%\Programs\Aura Island\Aura Island.exe"
  exit /b 0
)
if not exist "node_modules\electron" (
  echo Install the project dependencies first with npm ci.
  pause
  exit /b 1
)
call npm start
