@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Bitte Node.js 20 oder neuer installieren. & pause & exit /b 1)
echo Lokale Darts Tracker Journal-Bruecke - kein direkter Autodarts-Client.
set /p INPUT=Pfad zur normalisierten Journal-Datei: 
if "%INPUT%"=="" exit /b 1
node tools\camera-journal-windows.mjs "%INPUT%" "%~dp0kamera-journal.json"
pause
