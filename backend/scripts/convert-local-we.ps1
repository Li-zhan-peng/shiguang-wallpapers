param(
    [string]$SourceRoot = '',
    [Parameter(Mandatory = $true)][string]$OutDir,
    [Parameter(Mandatory = $true)][string]$Manifest,
    [int]$Limit = 6
)
# 只读取本机 Wallpaper Engine 工坊壁纸自带的预览图，裁成 16:9 的 JPEG 供本地演示导入。
# 不读取 .pkg / .mp4 等壁纸本体，不修改 Wallpaper Engine 目录下的任何文件。
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

function Find-WorkshopDirs {
    $roots = New-Object System.Collections.Generic.List[string]
    foreach ($reg in @('HKCU:\Software\Valve\Steam', 'HKLM:\SOFTWARE\WOW6432Node\Valve\Steam', 'HKLM:\SOFTWARE\Valve\Steam')) {
        try {
            $item = Get-ItemProperty -Path $reg -ErrorAction SilentlyContinue
            if ($item) {
                if ($item.SteamPath) { [void]$roots.Add([string]$item.SteamPath) }
                if ($item.InstallPath) { [void]$roots.Add([string]$item.InstallPath) }
            }
        } catch {}
    }
    $pf86 = [Environment]::GetEnvironmentVariable('ProgramFiles(x86)')
    $pf = [Environment]::GetEnvironmentVariable('ProgramFiles')
    foreach ($p in @(
        (Join-Path $pf86 'Steam'), (Join-Path $pf 'Steam'),
        'C:\Steam', 'D:\Steam', 'C:\steam', 'D:\steam',
        'C:\SteamLibrary', 'D:\SteamLibrary', 'E:\SteamLibrary', 'E:\Steam'
    )) {
        if ($p -and $p.Trim()) { [void]$roots.Add($p) }
    }
    if ($env:LUMIWALL_STEAM_ROOTS) {
        foreach ($p in ($env:LUMIWALL_STEAM_ROOTS -split ';')) {
            if ($p -and $p.Trim()) { [void]$roots.Add($p.Trim()) }
        }
    }

    $libraries = New-Object System.Collections.Generic.List[string]
    foreach ($r in $roots) {
        if (-not (Test-Path -LiteralPath $r)) { continue }
        $vdf = Join-Path $r 'steamapps\libraryfolders.vdf'
        if (Test-Path -LiteralPath $vdf) {
            try {
                $txt = Get-Content -LiteralPath $vdf -Raw -ErrorAction SilentlyContinue
                if ($txt) {
                    foreach ($m in [regex]::Matches($txt, '"path"\s+"([^"]+)"')) {
                        $lib = [regex]::Replace($m.Groups[1].Value, '\\\\', '\')
                        [void]$libraries.Add($lib)
                    }
                }
            } catch {}
        }
    }
    foreach ($l in $libraries) { [void]$roots.Add($l) }

    $result = New-Object System.Collections.Generic.List[string]
    $seen = @{}
    foreach ($r in $roots) {
        if (-not (Test-Path -LiteralPath $r)) { continue }
        foreach ($candidate in @(
            (Join-Path $r 'steamapps\workshop\content\431960'),
            (Join-Path $r 'workshop\content\431960')
        )) {
            if (Test-Path -LiteralPath $candidate) {
                $full = (Resolve-Path -LiteralPath $candidate).Path
                if (-not $seen.ContainsKey($full)) {
                    $seen[$full] = $true
                    [void]$result.Add($full)
                }
            }
        }
    }
    return @($result)
}

if ($Limit -lt 1) { $Limit = 1 }
if ($Limit -gt 20) { $Limit = 20 }

$dirs = @()
if ($SourceRoot.Trim()) {
    if (-not (Test-Path -LiteralPath $SourceRoot)) {
        Write-Host ("指定的 Wallpaper Engine 工坊目录不存在: {0}" -f $SourceRoot)
        exit 2
    }
    $dirs = @((Resolve-Path -LiteralPath $SourceRoot).Path)
} else {
    $dirs = @(Find-WorkshopDirs)
}
if ($dirs.Count -eq 0) {
    Write-Host 'NO_WORKSHOP_DIR'
    exit 2
}

New-Item -ItemType Directory -Force -Path $OutDir | Out-Null
$jpegCodec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() |
    Where-Object { $_.MimeType -eq 'image/jpeg' } | Select-Object -First 1
$encParams = New-Object System.Drawing.Imaging.EncoderParameters 1
$encParams.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter -ArgumentList @(
    [System.Drawing.Imaging.Encoder]::Quality, [long]86
)

$candidates = @()
foreach ($dir in $dirs) {
    foreach ($d in (Get-ChildItem -LiteralPath $dir -Directory -ErrorAction SilentlyContinue)) {
        $preview = $null
        foreach ($name in @('preview.jpg', 'preview.png', 'preview.gif')) {
            $candidate = Join-Path $d.FullName $name
            if (Test-Path -LiteralPath $candidate) { $preview = $candidate; break }
        }
        if (-not $preview) { continue }
        $title = ''
        $project = Join-Path $d.FullName 'project.json'
        if (Test-Path -LiteralPath $project) {
            try {
                $json = Get-Content -LiteralPath $project -Raw -Encoding UTF8 | ConvertFrom-Json
                if ($json.title) { $title = [string]$json.title }
            } catch {}
        }
        $candidates += [pscustomobject]@{
            id = $d.Name
            preview = $preview
            title = $title
            mtime = (Get-Item -LiteralPath $preview).LastWriteTime
            sourceDir = $dir
        }
    }
}

$results = New-Object System.Collections.ArrayList
foreach ($c in ($candidates | Sort-Object mtime -Descending)) {
    if ($results.Count -ge $Limit) { break }
    $out = Join-Path $OutDir ($c.id + '.jpg')
    try {
        $img = [System.Drawing.Image]::FromFile($c.preview)
        try {
            $targetRatio = 16.0 / 9.0
            $ratio = [double]$img.Width / [double]$img.Height
            if ($ratio -gt $targetRatio) {
                $srcH = $img.Height
                $srcW = [int][Math]::Round($srcH * $targetRatio)
            } else {
                $srcW = $img.Width
                $srcH = [int][Math]::Round($srcW / $targetRatio)
            }
            if ($srcW -lt 16 -or $srcH -lt 9) { $img.Dispose(); continue }
            $sx = [int][Math]::Floor(($img.Width - $srcW) / 2)
            $sy = [int][Math]::Floor(($img.Height - $srcH) / 2)
            $targetW = 1920
            $targetH = 1080
            $bmp = New-Object System.Drawing.Bitmap -ArgumentList $targetW, $targetH, ([System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
            try {
                $g = [System.Drawing.Graphics]::FromImage($bmp)
                try {
                    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
                    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
                    $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
                    $g.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
                    $dst = New-Object System.Drawing.Rectangle -ArgumentList 0, 0, $targetW, $targetH
                    $srcRect = New-Object System.Drawing.Rectangle -ArgumentList $sx, $sy, $srcW, $srcH
                    $g.DrawImage($img, $dst, $srcRect, [System.Drawing.GraphicsUnit]::Pixel)
                } finally { $g.Dispose() }
                $bmp.Save($out, $jpegCodec, $encParams)
            } finally { $bmp.Dispose() }
        } finally {
            if ($img) { $img.Dispose() }
        }
        $fi = Get-Item -LiteralPath $out
        if ($fi.Length -lt 5000) {
            Remove-Item -LiteralPath $out -Force -ErrorAction SilentlyContinue
            continue
        }
        [void]$results.Add([pscustomobject]@{
            id = $c.id
            title = $c.title
            previewPath = $out
            sourceDir = $c.sourceDir
            bytes = $fi.Length
        })
        Write-Host ("[local-we] {0}  {1}  {2:N0} bytes" -f $c.id, $c.title, $fi.Length)
    } catch {
        Write-Host ("[local-we] skip {0}: {1}" -f $c.id, $_.Exception.Message)
    }
}

$payload = [pscustomobject]@{
    dirs = @($dirs)
    scanned = $candidates.Count
    items = @($results)
}
[System.IO.File]::WriteAllText(
    $Manifest,
    ($payload | ConvertTo-Json -Depth 5),
    (New-Object System.Text.UTF8Encoding($false))
)
Write-Host ("IMPORT_READY {0} {1}" -f $results.Count, $Manifest)
exit 0
