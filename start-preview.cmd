@echo off
setlocal
cd /d "%~dp0"

if not exist "node_modules" (
  echo [1/2] Installing dependencies with npm ci ...
  call npm.cmd ci
  if errorlevel 1 exit /b 1
)

echo.
echo [2/2] Starting local preview at http://127.0.0.1:4321/math-security-docs/
echo Keep this window open while viewing. Press Ctrl+C to stop.
echo.

call npm.cmd run dev -- --host 127.0.0.1 --port 4321
