Add-Type -AssemblyName System.Drawing
$bitmap=New-Object Drawing.Bitmap(256,256)
$graphics=[Drawing.Graphics]::FromImage($bitmap);$graphics.SmoothingMode=[Drawing.Drawing2D.SmoothingMode]::AntiAlias
$graphics.Clear([Drawing.Color]::Transparent)
$back=New-Object Drawing.Drawing2D.GraphicsPath
$back.AddArc(85,26,48,48,180,90);$back.AddArc(187,26,48,48,270,90);$back.AddArc(187,120,48,48,0,90);$back.AddLine(199,168,199,190);$back.AddLine(199,190,169,168);$back.AddLine(169,168,109,168);$back.AddArc(85,120,48,48,90,90);$back.CloseFigure()
$backBrush=New-Object Drawing.Drawing2D.LinearGradientBrush([Drawing.Point]::new(85,26),[Drawing.Point]::new(230,185),[Drawing.Color]::FromArgb(255,154,54,252),[Drawing.Color]::FromArgb(255,89,24,199))
$graphics.FillPath($backBrush,$back)
$pen=New-Object Drawing.Pen([Drawing.Color]::White,8);$pen.StartCap=[Drawing.Drawing2D.LineCap]::Round;$pen.EndCap=[Drawing.Drawing2D.LineCap]::Round
$graphics.DrawLine($pen,168,52,171,61);$graphics.DrawLine($pen,140,73,204,73);$graphics.DrawLine($pen,153,86,195,123);$graphics.DrawBezier($pen,191,83,183,106,167,119,145,128)
$front=New-Object Drawing.Drawing2D.GraphicsPath
$front.AddArc(20,79,50,50,180,90);$front.AddArc(125,79,50,50,270,90);$front.AddArc(125,169,50,50,0,90);$front.AddLine(151,219,65,219);$front.AddLine(65,219,35,241);$front.AddLine(35,241,35,214);$front.AddArc(20,169,50,50,90,90);$front.CloseFigure()
$frontBrush=New-Object Drawing.Drawing2D.LinearGradientBrush([Drawing.Point]::new(25,80),[Drawing.Point]::new(175,225),[Drawing.Color]::FromArgb(255,255,42,110),[Drawing.Color]::FromArgb(255,189,27,211))
$graphics.FillPath($frontBrush,$front)
$pen.Width=10;$graphics.DrawLine($pen,61,181,91,117);$graphics.DrawLine($pen,91,117,121,181);$graphics.DrawLine($pen,74,158,108,158)
$memory=New-Object IO.MemoryStream;$bitmap.Save($memory,[Drawing.Imaging.ImageFormat]::Png);$png=$memory.ToArray()
[IO.File]::WriteAllBytes((Join-Path $PSScriptRoot 'Brand.png'),$png)
$icon=New-Object IO.MemoryStream;$writer=New-Object IO.BinaryWriter($icon)
$writer.Write([uint16]0);$writer.Write([uint16]1);$writer.Write([uint16]1);$writer.Write([byte]0);$writer.Write([byte]0);$writer.Write([byte]0);$writer.Write([byte]0);$writer.Write([uint16]1);$writer.Write([uint16]32);$writer.Write([uint32]$png.Length);$writer.Write([uint32]22);$writer.Write($png)
[IO.File]::WriteAllBytes((Join-Path $PSScriptRoot 'Brand.ico'),$icon.ToArray())
$writer.Dispose();$icon.Dispose();$memory.Dispose();$graphics.Dispose();$pen.Dispose();$front.Dispose();$back.Dispose();$backBrush.Dispose();$frontBrush.Dispose();$bitmap.Dispose()
