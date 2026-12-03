@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js fehlt. Bitte von https://nodejs.org die LTS-Version installieren. & pause & exit /b)
echo Pruefe Pakete (beim ersten Mal ein paar Minuten)... & call npm install --no-audit --no-fund
echo QR-Code mit der iPhone-Kamera scannen (App Expo Go noetig).
call npx expo start
