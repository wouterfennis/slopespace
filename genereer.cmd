@echo off
cd /d "%~dp0"
node genereer.js maten.json uitvoer
if errorlevel 1 (
  echo.
  echo Er ging iets mis. Controleer maten.json en of Node.js is geinstalleerd.
) else (
  echo.
  echo Klaar. Open uitvoer\tekeningenboek.html
)
pause
