@echo off
setlocal
cd /d "%~dp0"

set "TAR=%SystemRoot%\System32\tar.exe"
set "FILES=manifest.json background.js icons/16.png icons/32.png icons/48.png icons/128.png"

if not exist "%TAR%" (
  echo ERROR: tar.exe not found. Windows 10 version 1803 or later is required.
  goto :fail
)

rem Check that every file is present
set "MISSING="
for %%F in (%FILES%) do (
  if not exist "%%F" (
    echo ERROR: Missing file: %%F
    set "MISSING=1"
  )
)
if defined MISSING goto :fail

rem Read the version from manifest.json
set "VERSION="
for /f "tokens=1,2 delims=:, " %%A in (manifest.json) do (
  if "%%~A"=="version" set "VERSION=%%~B"
)
if not defined VERSION (
  echo ERROR: Could not read the version from manifest.json.
  goto :fail
)

rem Create the zip
set "OUT=dist\lastactive-%VERSION%.zip"
if not exist dist mkdir dist
if exist "%OUT%" del "%OUT%"
if exist "%OUT%" (
  echo ERROR: Could not replace %OUT%. Close any program using it.
  goto :fail
)

"%TAR%" -a -c -f "%OUT%" %FILES%
if errorlevel 1 (
  echo ERROR: Could not create the zip.
  goto :fail
)

echo.
echo Created %OUT% containing:
"%TAR%" -tf "%OUT%"
echo.
pause
exit /b 0

:fail
echo.
echo Build failed.
pause
exit /b 1