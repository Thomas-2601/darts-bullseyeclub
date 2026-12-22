@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Bitte Node.js 24 installieren. & pause & exit /b 1)
set "DIAG=%USERPROFILE%\Desktop\autodarts-diagnose-%RANDOM%-%RANDOM%.json"
echo Autodarts starten, dann einige Darts werfen und entfernen.
echo Es werden nur Datenstrukturen gespeichert, keine Nachrichtenwerte.
node tools\autodarts-probe.mjs "%DIAG%"
pause
