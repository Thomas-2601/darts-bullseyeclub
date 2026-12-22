@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Bitte Node.js 20 oder neuer installieren. & pause & exit /b 1)
set "DARTS_CAMERA_DIR=%LOCALAPPDATA%\DartsTracker\camera"
echo Normalisierte CSV- und Journal-Dateien in:
echo %DARTS_CAMERA_DIR%\inbox
echo Keine native Autodarts-Verbindung. Beenden mit Strg+C.
start "" http://127.0.0.1:8080
node tools\serve.mjs
pause
