@echo off
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js fehlt. Bitte von https://nodejs.org die LTS-Version installieren. & pause & exit /b)
echo Pruefe Pakete... & call npm install --no-audit --no-fund
echo Baue die Handy-Version (dauert etwa eine Minute)...
if exist docs-build rmdir /s /q docs-build
set FITLAB_BASE=/fitlab
set CI=1
call npx expo export --platform web --output-dir docs-build || (echo Fehler beim Bauen. & pause & exit /b)
call node scripts/pwa.mjs docs-build /fitlab
echo.
echo Fertig! Lade jetzt ALLES aus dem Ordner "docs-build" bei GitHub hoch (siehe ANLEITUNG-Handy.txt).
start "" "%~dp0docs-build"
pause
