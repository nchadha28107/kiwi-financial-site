# Builds every brand asset from the 5000x5000 master in tools-build\brand-source\logo-original.png.
# The artwork is never redrawn: it is only cropped and scaled down (never up), so edges stay sharp.
#   powershell -ExecutionPolicy Bypass -File tools-build\build-brand-assets.ps1

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

$root   = Split-Path $PSScriptRoot -Parent
$imgDir = Join-Path $root 'assets\images'
$src    = Join-Path $PSScriptRoot 'brand-source\logo-original.png'

Add-Type -TypeDefinition @"
using System;
using System.Drawing;
using System.Drawing.Imaging;
using System.Drawing.Drawing2D;

public static class Img {
    static Bitmap Once(Image src, int w, int h) {
        Bitmap bmp = new Bitmap(w, h, PixelFormat.Format32bppArgb);
        bmp.SetResolution(96, 96);
        using (Graphics g = Graphics.FromImage(bmp)) {
            g.CompositingQuality = CompositingQuality.HighQuality;
            g.InterpolationMode  = InterpolationMode.HighQualityBicubic;
            g.SmoothingMode      = SmoothingMode.HighQuality;
            g.PixelOffsetMode    = PixelOffsetMode.HighQuality;
            using (ImageAttributes ia = new ImageAttributes()) {
                ia.SetWrapMode(WrapMode.TileFlipXY);
                g.DrawImage(src, new Rectangle(0, 0, w, h), 0, 0, src.Width, src.Height, GraphicsUnit.Pixel, ia);
            }
        }
        return bmp;
    }

    // Halves repeatedly until close to the target, so large downscales stay clean instead of aliasing.
    public static Bitmap Resize(Image src, int w, int h) {
        Image cur = src; bool own = false;
        while (cur.Width / 2 >= w * 1.0 && cur.Height / 2 >= h * 1.0) {
            Bitmap next = Once(cur, cur.Width / 2, cur.Height / 2);
            if (own) cur.Dispose();
            cur = next; own = true;
        }
        Bitmap res = Once(cur, w, h);
        if (own) cur.Dispose();
        return res;
    }

    public static Bitmap Crop(Image src, int x, int y, int w, int h, Color fill) {
        Bitmap bmp = new Bitmap(w, h, PixelFormat.Format32bppArgb);
        bmp.SetResolution(96, 96);
        using (Graphics g = Graphics.FromImage(bmp)) {
            g.Clear(fill);
            g.DrawImage(src, new Rectangle(0, 0, w, h), x, y, w, h, GraphicsUnit.Pixel);
        }
        return bmp;
    }

    // Bounding box of pixels for which pred(r,g,b) is true. mode 0 = anything unlike the background, 1 = coral kiwi only.
    public static int[] Bounds(Bitmap src, int mode) {
        int w = src.Width, h = src.Height;
        BitmapData d = src.LockBits(new Rectangle(0, 0, w, h), ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
        byte[] s = new byte[d.Stride * h];
        System.Runtime.InteropServices.Marshal.Copy(d.Scan0, s, 0, s.Length);
        src.UnlockBits(d);
        int minX = w, minY = h, maxX = -1, maxY = -1;
        for (int y = 0; y < h; y++) {
            for (int x = 0; x < w; x++) {
                int i = y * d.Stride + x * 4;
                int b = s[i], g = s[i + 1], r = s[i + 2];
                bool hit = mode == 1
                    ? (r > 180 && g < 140 && b < 140)
                    : (Math.Abs(r - 11) + Math.Abs(g - 6) + Math.Abs(b - 51) > 60);
                if (!hit) continue;
                if (x < minX) minX = x; if (x > maxX) maxX = x;
                if (y < minY) minY = y; if (y > maxY) maxY = y;
            }
        }
        return new int[] { minX, minY, maxX, maxY };
    }
}
"@ -ReferencedAssemblies System.Drawing, System.Drawing.Primitives 2>$null

function Save-Png($bmp, $path) {
    $bmp.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
    Write-Host ("  wrote {0} ({1}x{2})" -f (Split-Path $path -Leaf), $bmp.Width, $bmp.Height)
}

$navy = [System.Drawing.ColorTranslator]::FromHtml('#0B0633')
$orig = New-Object System.Drawing.Bitmap $src
Write-Host "Master: $($orig.Width) x $($orig.Height)"

# ---------------------------------------------------------------- full lockup (mark + name + tagline)
# Cropped to the artwork with an even margin, then padded to 200:104 so every <img width=200 height=104> stays correct.
$b  = [Img]::Bounds($orig, 0)
$cw = $b[2] - $b[0] + 1; $ch = $b[3] - $b[1] + 1
Write-Host "Lockup bounds: ($($b[0]),$($b[1])) -> ($($b[2]),$($b[3]))"
$aspect = 200.0 / 104.0
$m  = [int]([Math]::Max($cw, $ch) * 0.06)
$bw = $cw + 2 * $m; $bh = $ch + 2 * $m
if ($bw / $bh -lt $aspect) { $bw = [int][Math]::Round($bh * $aspect) } else { $bh = [int][Math]::Round($bw / $aspect) }
$bx = [int]($b[0] + $cw / 2 - $bw / 2); $by = [int]($b[1] + $ch / 2 - $bh / 2)
$lockup = [Img]::Crop($orig, $bx, $by, $bw, $bh, $navy)

$master = [Img]::Resize($lockup, 1200, 624)
Save-Png $master (Join-Path $imgDir 'logo-master.png')
foreach ($w in 200, 400, 600) {
    $v = [Img]::Resize($lockup, $w, [int][Math]::Round($w * 104 / 200))
    $name = switch ($w) { 200 { 'logo.png' } 400 { 'logo@2x.png' } 600 { 'logo@3x.png' } }
    Save-Png $v (Join-Path $imgDir $name)
    $v.Dispose()
}
$lockup.Dispose()

# ---------------------------------------------------------------- kiwi mark (favicons, app icons)
$k  = [Img]::Bounds($orig, 1)
$kw = $k[2] - $k[0] + 1; $kh = $k[3] - $k[1] + 1
Write-Host "Kiwi bounds: ($($k[0]),$($k[1])) -> ($($k[2]),$($k[3]))"
$side = [Math]::Max($kw, $kh)
$box  = [int]($side * 1.22)          # tight enough to keep the divider line out of frame
$kx = [int]($k[0] + $kw / 2 - $box / 2); $ky = [int]($k[1] + $kh / 2 - $box / 2)
$markSrc = [Img]::Crop($orig, $kx, $ky, $box, $box, $navy)
$mark = [Img]::Resize($markSrc, 512, 512)
$markSrc.Dispose()
Save-Png $mark (Join-Path $imgDir 'logomark-512.png')
Save-Png $mark (Join-Path $imgDir 'android-chrome-512x512.png')
$m192 = [Img]::Resize($mark, 192, 192); Save-Png $m192 (Join-Path $imgDir 'android-chrome-192x192.png'); $m192.Dispose()

# Apple touch icon - white plate, mark inset (iOS does not round transparent art well)
$apple = New-Object System.Drawing.Bitmap 180, 180
$g = [System.Drawing.Graphics]::FromImage($apple)
$g.Clear([System.Drawing.Color]::White)
$g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$inner = [Img]::Resize($mark, 150, 150)
$g.DrawImage($inner, 15, 15, 150, 150)
$g.Dispose(); $inner.Dispose()
Save-Png $apple (Join-Path $imgDir 'apple-touch-icon.png')
$apple.Dispose()

# favicon.ico (16/32/48, PNG-encoded) plus plain PNG favicons
$sizes   = 16, 32, 48
$streams = @()
foreach ($s in $sizes) {
    $f  = [Img]::Resize($mark, $s, $s)
    $ms = New-Object System.IO.MemoryStream
    $f.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png)
    $streams += , @{ size = $s; bytes = $ms.ToArray() }
    $ms.Dispose(); $f.Dispose()
}
$ico = New-Object System.IO.MemoryStream
$bw2 = New-Object System.IO.BinaryWriter $ico
$bw2.Write([UInt16]0); $bw2.Write([UInt16]1); $bw2.Write([UInt16]$streams.Count)
$offset = 6 + 16 * $streams.Count
foreach ($e in $streams) {
    $bw2.Write([Byte]$e.size); $bw2.Write([Byte]$e.size)
    $bw2.Write([Byte]0); $bw2.Write([Byte]0)
    $bw2.Write([UInt16]1); $bw2.Write([UInt16]32)
    $bw2.Write([UInt32]$e.bytes.Length); $bw2.Write([UInt32]$offset)
    $offset += $e.bytes.Length
}
foreach ($e in $streams) { $bw2.Write($e.bytes) }
$bw2.Flush()
[System.IO.File]::WriteAllBytes((Join-Path $root 'favicon.ico'), $ico.ToArray())
$bw2.Dispose(); $ico.Dispose()
Write-Host "  wrote favicon.ico (16/32/48)"
foreach ($s in 16, 32) {
    $f = [Img]::Resize($mark, $s, $s)
    Save-Png $f (Join-Path $imgDir "favicon-$s.png")
    $f.Dispose()
}

# ---------------------------------------------------------------- OG image 1200x630
$og = New-Object System.Drawing.Bitmap 1200, 630
$g  = [System.Drawing.Graphics]::FromImage($og)
$g.SmoothingMode     = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit
$g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$g.Clear($navy)

function Add-Glow($gfx, $x, $y, $d, $color, $alpha) {
    $p = New-Object System.Drawing.Drawing2D.GraphicsPath
    $p.AddEllipse($x, $y, $d, $d)
    $br = New-Object System.Drawing.Drawing2D.PathGradientBrush $p
    $br.CenterColor    = [System.Drawing.Color]::FromArgb($alpha, $color.R, $color.G, $color.B)
    $br.SurroundColors = @([System.Drawing.Color]::FromArgb(0, 12, 6, 52))
    $gfx.FillPath($br, $p)
    $br.Dispose(); $p.Dispose()
}
Add-Glow $g -260 -200 820 ([System.Drawing.ColorTranslator]::FromHtml('#00B89C')) 60
Add-Glow $g  880  330 760 ([System.Drawing.ColorTranslator]::FromHtml('#FF4948')) 45

# Lockup already contains the tagline, so it sits on a flat plate in the exact logo colour.
$ogLogo = [Img]::Resize($master, 440, [int][Math]::Round(440 * $master.Height / $master.Width))
$logoX = [int]((1200 - 440) / 2)
$logoY = 60
$g.FillRectangle((New-Object System.Drawing.SolidBrush $navy), ($logoX - 20), ($logoY - 10), 480, ($ogLogo.Height + 20))
$g.DrawImage($ogLogo, $logoX, $logoY, 440, $ogLogo.Height)
$logoBottom = $logoY + $ogLogo.Height
$ogLogo.Dispose()

$fmt = New-Object System.Drawing.StringFormat
$fmt.Alignment = [System.Drawing.StringAlignment]::Center
$apos  = [string][char]0x2019
$fontA = New-Object System.Drawing.Font 'Segoe UI Semibold', 34, ([System.Drawing.FontStyle]::Bold)
$g.DrawString("Auckland${apos}s Independent Mortgage Advisers", $fontA, [System.Drawing.Brushes]::White,
    (New-Object System.Drawing.RectangleF 0, ($logoBottom + 30), 1200, 70), $fmt)
$fontB = New-Object System.Drawing.Font 'Segoe UI', 22
$brB   = New-Object System.Drawing.SolidBrush ([System.Drawing.ColorTranslator]::FromHtml('#9591B6'))
$dot = [string][char]0x00B7
$g.DrawString("We compare 35+ lenders  $dot  Free initial consultation  $dot  027 303 0000", $fontB, $brB,
    (New-Object System.Drawing.RectangleF 0, ($logoBottom + 96), 1200, 50), $fmt)
$g.FillRectangle((New-Object System.Drawing.SolidBrush ([System.Drawing.ColorTranslator]::FromHtml('#00B89C'))), 0, 606, 1200, 24)
$g.Dispose()
Save-Png $og (Join-Path $imgDir 'og-image.png')
$og.Dispose()

$mark.Dispose(); $master.Dispose(); $orig.Dispose()
Write-Host "`nBrand assets built."
