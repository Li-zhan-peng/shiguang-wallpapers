@echo off
chcp 65001 >nul
setlocal
title lumiwall 一键启动器

echo ==================================================
echo   lumiwall 桌面艺术画廊 · 一键启动（UTF-8）
echo ==================================================
echo.

if "%LUMIWALL_DB_USERNAME%"=="" set "LUMIWALL_DB_USERNAME=root"
if "%LUMIWALL_DB_PASSWORD%"=="" (
  set /p "LUMIWALL_DB_PASSWORD=请输入本机 MySQL (%LUMIWALL_DB_USERNAME%) 密码: "
)

if not exist "%~dp0backend\target\lumiwall-backend-0.0.1-SNAPSHOT.jar" (
  echo [1/3] 未检测到后端 JAR，正在执行 Maven 打包...
  pushd "%~dp0backend"
  call mvn -DskipTests package
  if errorlevel 1 (
    echo 后端打包失败，请检查 JDK 17 与 Maven 环境。
    pause
    exit /b 1
  )
  popd
)

echo [2/3] 正在启动 Spring Boot 后端（http://127.0.0.1:8080/api）...
start "Lumiwall Backend (8080)" cmd /k "chcp 65001 >nul && cd /d "%~dp0backend" && set "LUMIWALL_DB_USERNAME=%LUMIWALL_DB_USERNAME%" && set "LUMIWALL_DB_PASSWORD=%LUMIWALL_DB_PASSWORD%" && java -Dfile.encoding=UTF-8 -jar target\lumiwall-backend-0.0.1-SNAPSHOT.jar"

timeout /t 5 /nobreak >nul

echo [3/3] 正在启动 Vue 前端开发服务（http://127.0.0.1:5173）...
start "Lumiwall Frontend (5173)" cmd /k "chcp 65001 >nul && cd /d "%~dp0" && npm run dev"

timeout /t 3 /nobreak >nul
start http://127.0.0.1:5173
echo 已启动完成！关闭弹出的两个窗口即可停止服务。
endlocal
