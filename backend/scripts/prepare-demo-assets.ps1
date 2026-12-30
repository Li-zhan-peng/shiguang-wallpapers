param(
    [string]$SourceRoot = 'D:\steam\steamapps\workshop\content\431960',
    [string]$OutDir = (Join-Path $PSScriptRoot 'demo-assets')
)
# Builds 16:9 demo wallpapers from local Wallpaper Engine workshop preview images.
# The previews are square, so each one is center-cropped to 16:9 and resized.
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

$items = @(
    @{ slug = 'hutao-lantern-2025';   id = '3414302294'; width = 3840 },
    @{ slug = 'hutao-lantern-smile';  id = '3414373395'; width = 2560 },
    @{ slug = 'cat-and-486';          id = '3363102712'; width = 1920 },
    @{ slug = 'soyorin-love';         id = '3363273542'; width = 1920 },
    @{ slug = 'anon-guitar';          id = '3507329166'; width = 2560 },
    @{ slug = 'soyo-spring';          id = '3533683422'; width = 1920 },
    @{ slug = 'hutao-window';         id = '3427824116'; width = 1920 },
    @{ slug = 'rem-pool-4k';          id = '3232532463'; width = 3840 },
    @{ slug = 'mygo-music-player';    id = '3235968161'; width = 1920 },
    @{ slug = 'spring-river';         id = '3166087186'; width = 2560 },
    @{ slug = 'firefly-white-flowers'; id = '3174856311'; width = 1920 },
    @{ slug = 'ganyu-neon';           id = '3313801357'; width = 2560 },
    @{ slug = 'neon-firefly';         id = '3263498411'; width = 1920 },
    @{ slug = 'shu-blue-mountains';   id = '3272028949'; width = 1920 },
    @{ slug = 'odette-starlight';     id = '3778560160'; width = 2560 },
    @{ slug = 'perlica-rain';         id = '3862618416'; width = 1920 },
    @{ slug = 'field-breeze';         id = '3043084196'; width = 1920 },
    @{ slug = 'dusk-cloud-sea';       id = '1195626192'; width = 1920 },
    @{ slug = 'lycoris-street';       id = '2938505415'; width = 1920 },
    @{ slug = 'pending-starlight';    id = '3778560160'; width = 1920 },
    @{ slug = 'pending-pool';         id = '3232532463'; width = 1920 },
    @{ slug = 'rejected-crop-test';   id = '3174856311'; width = 1920 },
    @{ slug = 'offline-night-test';   id = '3235968161'; width = 1920 }
)

New-Item -ItemType Directory -Force -Path $OutDir | Out-Null
$jpegCodec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' } | Select-Object -First 1
$encParams = New-Object System.Drawing.Imaging.EncoderParameters 1
$encParams.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter -ArgumentList @([System.Drawing.Imaging.Encoder]::Quality, [long]86)

foreach ($it in $items) {
    $src = Join-Path (Join-Path $SourceRoot $it.id) 'preview.jpg'
    if (-not (Test-Path -LiteralPath $src)) { throw "Missing workshop preview: $src" }
    $out = Join-Path $OutDir ($it.slug + '.jpg')
    $img = [System.Drawing.Image]::FromFile($src)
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
        $sx = [int][Math]::Floor(($img.Width - $srcW) / 2)
        $sy = [int][Math]::Floor(($img.Height - $srcH) / 2)
        $targetW = [int]$it.width
        $targetH = [int]($targetW * 9 / 16)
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
    } finally { $img.Dispose() }
    $fi = Get-Item -LiteralPath $out
    Write-Host ("{0}  {1}x{2}  {3:N0} bytes" -f $it.slug, $targetW, $targetH, $fi.Length)
}
Write-Host ("Prepared {0} demo images in {1}" -f $items.Count, $OutDir)
