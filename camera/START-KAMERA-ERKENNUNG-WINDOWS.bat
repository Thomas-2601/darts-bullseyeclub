@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js Version 20 oder neuer installieren. Empfohlen Node 24 LTS.
  echo Offizielle Downloadseite: https://nodejs.org/
  pause
  exit /b 1
)
node tools\launch.mjs
set "RESULT=%ERRORLEVEL%"
if not "%RESULT%"=="0" pause
exit /b %RESULT%
