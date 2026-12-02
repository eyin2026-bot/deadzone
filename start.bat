@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js 18 or newer is required. Install it from https://nodejs.org/ then reopen this file.
  pause
  exit /b 1
)
if not exist node_modules (
  echo Installing multiplayer server dependencies...
  call npm install
  if errorlevel 1 pause & exit /b 1
)
call npm start
pause
