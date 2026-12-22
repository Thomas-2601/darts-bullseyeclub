@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Bitte Node.js 20 oder neuer installieren. & pause & exit /b 1)
echo Lokale CSV-zu-Journal-Bruecke. Nur Darts Tracker CSV, kein nativer Autodarts-Client.
set /p INPUT=Pfad zur normalisierten CSV-Datei: 
if "%INPUT%"=="" exit /b 1
set /p OUTPUT=Pfad zum sitzungsbezogenen Journal JSON (neu oder fortsetzen): 
if "%OUTPUT%"=="" exit /b 1
node tools\camera-intake-windows.mjs "%INPUT%" "%OUTPUT%"
pause
