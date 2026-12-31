# lumiwall 一键启动脚本（PowerShell，UTF-8 无乱码，不把密码写入仓库）
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$backendDir = Join-Path $root 'backend'
$jarPath = Join-Path $backendDir 'target\lumiwall-backend-0.0.1-SNAPSHOT.jar'

$dbUser = if ($env:LUMIWALL_DB_USERNAME) { $env:LUMIWALL_DB_USERNAME } else { 'root' }
if ($env:LUMIWALL_DB_PASSWORD) {
    $dbPass = $env:LUMIWALL_DB_PASSWORD
} else {
    $sec = Read-Host "请输入本机 MySQL ($dbUser) 密码" -AsSecureString
    $ptr = [System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($sec)
    try { $dbPass = [System.Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr) } finally { [System.Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr) }
}

if (-not (Test-Path $jarPath)) {
    Write-Host '[1/3] 正在打包 Spring Boot 后端...' -ForegroundColor Cyan
    Push-Location $backendDir
    mvn -DskipTests package
    if ($LASTEXITCODE -ne 0) { Pop-Location; exit 1 }
    Pop-Location
}

Write-Host '[2/3] 启动后端 (http://127.0.0.1:8080/api)...' -ForegroundColor Cyan
$backendCmd = "[Console]::OutputEncoding=[System.Text.Encoding]::UTF8; Set-Location '$backendDir'; `$env:LUMIWALL_DB_USERNAME='$dbUser'; `$env:LUMIWALL_DB_PASSWORD='$dbPass'; java '-Dfile.encoding=UTF-8' -jar target\lumiwall-backend-0.0.1-SNAPSHOT.jar"
Start-Process powershell -ArgumentList '-NoExit', '-Command', $backendCmd

Start-Sleep -Seconds 5
Write-Host '[3/3] 启动前端 (http://127.0.0.1:5173)...' -ForegroundColor Cyan
Start-Process powershell -ArgumentList '-NoExit', '-Command', "Set-Location '$root'; npm run dev"

Start-Sleep -Seconds 3
Start-Process 'http://127.0.0.1:5173'
Write-Host '启动完成！关闭弹出的两个窗口即可停止服务。' -ForegroundColor Green
