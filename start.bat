@echo off
chcp 65001 >nul
setlocal
title lumiwall Launcher

set "ROOT=%~dp0"
if "%ROOT:~-1%"=="\" set "ROOT=%ROOT:~0,-1%"

echo ==================================================
echo   lumiwall Desktop Gallery - One-Click Start
echo ==================================================
echo.

if not defined LUMIWALL_DB_USERNAME set "LUMIWALL_DB_USERNAME=root"
if defined LUMIWALL_DB_PASSWORD goto :has_pw
set /p "LUMIWALL_DB_PASSWORD=Please enter MySQL [%LUMIWALL_DB_USERNAME%] password: "
:has_pw

if "%LUMIWALL_DB_PASSWORD%"=="" (
  echo [ERROR] MySQL password cannot be empty.
  pause
  exit /b 1
)

if exist "%ROOT%\backend\target\lumiwall-backend-0.0.1-SNAPSHOT.jar" goto :jar_ready
echo [1/3] Backend JAR not found, building with Maven...
pushd "%ROOT%\backend"
call mvn -DskipTests package
if errorlevel 1 (
  echo [ERROR] Maven build failed. Please check JDK 17 and Maven.
  popd
  pause
  exit /b 1
)
popd
:jar_ready

echo [2/3] Starting Spring Boot backend on http://127.0.0.1:8080/api ...
start "Lumiwall Backend 8080" /D "%ROOT%\backend" cmd /k "chcp 65001 >nul && java -Dfile.encoding=UTF-8 -jar target\lumiwall-backend-0.0.1-SNAPSHOT.jar"

timeout /t 5 /nobreak >nul

echo [3/3] Starting Vue frontend on http://127.0.0.1:5173 ...
start "Lumiwall Frontend 5173" /D "%ROOT%" cmd /k "chcp 65001 >nul && npm run dev"

timeout /t 3 /nobreak >nul
start "" "http://127.0.0.1:5173"

echo.
echo Done! Close the two popped-up windows to stop the servers.
pause
endlocal
