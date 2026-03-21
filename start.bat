@echo off
if not "%1"=="minimized" (
    start /min "" "%~f0" minimized
    exit
)

title YouTube Video Tracker
cd /d "%~dp0"

if not exist node_modules (
    echo Installing dependencies...
    npm install
)

:: Start the server in the background
start /b node src/server.js

:: Wait for server to be ready
timeout /t 2 /noq >nul

:: Open local browser
start http://localhost:3000

:: Start Tailscale Funnel (permanent URL)
echo.
echo ========================================
echo   Starting Tailscale Funnel...
echo ========================================
"C:\Program Files\Tailscale\tailscale.exe" funnel --bg 3000
echo.
echo   Access from your phone:
echo   https://desktop-iratncs.tail26fa7e.ts.net/
echo ========================================
echo.
echo   Press any key to stop the server...
pause >nul
