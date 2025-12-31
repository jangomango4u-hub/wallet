@echo off
echo ============================================
echo Digital Riyal Coin Factory - Complete Setup
echo ============================================
echo.

echo Step 1: Checking Node.js...
node --version >nul 2>&1
if errorlevel 1 (
    echo Node.js not found! Please install from:
    echo https://nodejs.org
    pause
    exit
)

echo Step 2: Creating project structure...
mkdir digital-riyal-factory
cd digital-riyal-factory

echo Step 3: Creating frontend (index.html)...
echo. > index.html
(
echo Paste the HTML code from above here
) > index.html

echo Step 4: Creating backend (server.js)...
echo. > server.js
(
echo Paste the server.js code from above here
) > server.js

echo Step 5: Creating package.json...
echo. > package.json
(
echo Paste the package.json code from above here
) > package.json

echo Step 6: Installing dependencies...
npm install

echo Step 7: Starting server...
start cmd /k "npm start"

echo Step 8: Opening frontend...
timeout /t 3 /nobreak >nul
start http://localhost:3000

echo.
echo ============================================
echo SETUP COMPLETE!
echo ============================================
echo.
echo Frontend: http://localhost:3000
echo Backend API: http://localhost:3000/api
echo.
echo Press any key to open the application...
pause >nul
start index.html