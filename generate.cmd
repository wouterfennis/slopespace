@echo off
cd /d "%~dp0"
node generate.js dimensions.json out
if errorlevel 1 (
  echo.
  echo Something went wrong. Check dimensions.json and that Node.js is installed.
) else (
  echo.
  echo Done. Open out\tekeningenboek.html
)
pause
