@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js 20 oder neuer installieren. & pause & exit /b 1)
if "%~1"=="" (
 echo Abgeschlossene Messsitzung JSON auf diese BAT-Datei ziehen.
 pause
 exit /b 1
)
node tools\transfer-session.mjs "%~1"
pause
