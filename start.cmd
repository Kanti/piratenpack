@echo off
chcp 65001 >nul
title Piratenpack
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 goto nonode
node -e "process.exit(Number(process.versions.node.split('.')[0]) >= 20 ? 0 : 1)"
if errorlevel 1 goto oldnode

findstr /b /c:"windows" "node_modules\.ready" >nul 2>nul
if not errorlevel 1 goto run
echo.
echo   Erster Start: Die Pakete werden geladen. Das passiert nur einmal.
echo.
call npm ci --omit=dev --no-audit --no-fund
if errorlevel 1 goto failed
echo windows>"node_modules\.ready"

:run
node "node_modules\tsx\dist\cli.mjs" src\server\main.ts %*
echo.
pause
exit /b

:nonode
echo.
echo   Node.js fehlt auf diesem Laptop. Installiere es mit diesem Befehl und starte danach neu:
echo   winget install OpenJS.NodeJS.LTS
echo.
pause
exit /b 1

:oldnode
echo.
echo   Diese Node-Version ist zu alt. Der Test braucht Version 20 oder neuer:
echo   winget upgrade OpenJS.NodeJS.LTS
echo.
pause
exit /b 1

:failed
echo.
echo   Die Pakete konnten nicht geladen werden. Die Meldung steht weiter oben.
echo.
pause
exit /b 1
