param([string]$Deck, [string]$OutDir, [int[]]$Slides = @(), [int]$Width = 1600, [int]$Height = 900)
# Renders each slide in its final click state (slide-NN.png). For slides listed in -Slides, also renders every click (slide-NN-cK.png).
$ErrorActionPreference = "Stop"
New-Item -ItemType Directory -Force $OutDir | Out-Null
Get-ChildItem $OutDir -Filter "slide-*.png" | Remove-Item -Force
$out = (Resolve-Path $OutDir).Path
$wasRunning = [bool](Get-Process POWERPNT -ErrorAction SilentlyContinue)
$pp = New-Object -ComObject PowerPoint.Application
try {
    # Open(FileName, ReadOnly, Untitled, WithWindow): untitled copy, never saved
    $p = $pp.Presentations.Open((Resolve-Path $Deck).Path, -1, -1, 0)
    $n = $p.Slides.Count
    for ($i = 1; $i -le $n; $i++) {
        $slide = $p.Slides.Item($i)
        $info = @()
        foreach ($sh in $slide.Shapes) {
            if ($sh.Name -match '^b(\d+)(?:e(\d+))?_(\d+)$') {
                $ex = 0; if ($Matches[2]) { $ex = [int]$Matches[2] }
                $info += [pscustomobject]@{ Shape = $sh; In = [int]$Matches[1]; Out = $ex }
            }
        }
        $max = 0
        foreach ($it in $info) { if ($it.In -gt $max) { $max = $it.In }; if ($it.Out -gt $max) { $max = $it.Out } }
        $clicks = @($max)
        if ($Slides -contains $i) { $clicks = 0..$max }
        foreach ($c in $clicks) {
            foreach ($it in $info) { $it.Shape.Visible = [int](($it.In -le $c) -and (($it.Out -eq 0) -or ($it.Out -gt $c))) * -1 }
            $name = "slide-{0:D2}.png" -f $i
            if ($Slides -contains $i) { $name = "slide-{0:D2}-c{1}.png" -f $i, $c }
            $slide.Export((Join-Path $out $name), "PNG", $Width, $Height)
        }
    }
    "slides: $n"
    $p.Close()
} finally {
    if (-not $wasRunning -and $pp.Presentations.Count -eq 0) { $pp.Quit() }
    [System.Runtime.Interopservices.Marshal]::ReleaseComObject($pp) | Out-Null
}
