@echo off
setlocal

set "ROOT=%~dp0"

echo Starting Jontro backend...
start "Jontro Backend" /D "%ROOT%server" node index.js

echo Waiting for backend to start...
timeout /t 3 /nobreak >nul

echo Starting Jontro frontend...
start "Jontro Frontend" /D "%ROOT%client" python -m http.server 8080

echo Waiting for frontend to start...
timeout /t 2 /nobreak >nul

echo Opening browser...
start "" "http://localhost:8080"

echo.
echo Backend:  http://localhost:5000
echo Frontend: http://localhost:8080
echo.
echo Close the two command windows to stop the app.
pause
