@echo off
title Multiverse Brawl - PvP Arena
cd /d "%~dp0..\.."

where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [LOI] Khong tim thay Node.js!
    echo Vui long cai dat Node.js ^(>= 18^) tai: https://nodejs.org/
    pause
    exit /b 1
)

echo Dang khoi dong Multiverse Brawl Server...
echo Local : http://localhost:8123
start "" cmd /c "timeout /t 1 /nobreak >nul && start http://localhost:8123"
node server/server.js
pause
