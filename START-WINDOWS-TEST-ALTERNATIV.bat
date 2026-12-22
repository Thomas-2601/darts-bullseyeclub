@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js 20 oder neuer installieren. & pause & exit /b 1)
node tools\start-test.mjs --app-port=8087 --camera-port=8092
pause
