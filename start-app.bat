@echo off
setlocal

cd /d "%~dp0"

start "Sweety Backend" cmd /k "cd /d "%~dp0server" && npm start"
start "Sweety Frontend" cmd /k "cd /d "%~dp0client" && npm run dev -- --host 127.0.0.1"

timeout /t 5 /nobreak >nul
start "" "http://127.0.0.1:5173"
