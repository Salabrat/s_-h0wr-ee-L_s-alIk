@echo off
echo Starting server and ngrok...

REM Start the Node.js server in background
start "Node Server" cmd /c "npm start"

REM Wait a moment for server to start
timeout /t 3 /nobreak >nul

REM Start ngrok for port 3000
echo Starting ngrok tunnel...
ngrok http 3000

echo.
echo Server is running locally on http://localhost:3000
echo Ngrok tunnel is being created...
echo.
pause
