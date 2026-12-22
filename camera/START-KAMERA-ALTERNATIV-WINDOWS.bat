@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js Version 20 oder neuer installieren: https://nodejs.org/
  pause
  exit /b 1
)
node tools\launch.mjs --port=8092
set "RESULT=%ERRORLEVEL%"
if not "%RESULT%"=="0" pause
exit /b %RESULT%
