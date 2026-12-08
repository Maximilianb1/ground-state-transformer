param([string]$Deck, [string]$OutDir)
$ErrorActionPreference = "Stop"
New-Item -ItemType Directory -Force $OutDir | Out-Null
Get-ChildItem $OutDir -Filter "slide-*.png" | Remove-Item -Force
$wasRunning = [bool](Get-Process POWERPNT -ErrorAction SilentlyContinue)
$pp = New-Object -ComObject PowerPoint.Application
try {
    # Open(FileName, ReadOnly, Untitled, WithWindow)
    $p = $pp.Presentations.Open((Resolve-Path $Deck).Path, -1, 0, 0)
    $n = $p.Slides.Count
    for ($i = 1; $i -le $n; $i++) {
        $f = Join-Path (Resolve-Path $OutDir).Path ("slide-{0:D2}.png" -f $i)
        $p.Slides.Item($i).Export($f, "PNG", 1600, 900)
    }
    "slides: $n"
    $p.Close()
} finally {
    if (-not $wasRunning -and $pp.Presentations.Count -eq 0) { $pp.Quit() }
    [System.Runtime.Interopservices.Marshal]::ReleaseComObject($pp) | Out-Null
}
