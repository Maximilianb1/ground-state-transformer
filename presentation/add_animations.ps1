param([string]$Deck)
# Shapes named b<k>_<n> fade in on click k. Shapes named b<k>e<j>_<n> fade in on click k (k=0: visible from the start)
# and fade out on click j. Everything that happens on the same click runs together.
$ErrorActionPreference = "Stop"
$path = (Resolve-Path $Deck).Path
$wasRunning = [bool](Get-Process POWERPNT -ErrorAction SilentlyContinue)
$pp = New-Object -ComObject PowerPoint.Application
try {
    $p = $pp.Presentations.Open($path, 0, 0, 0)
    $total = 0
    foreach ($slide in $p.Slides) {
        $seq = $slide.TimeLine.MainSequence
        while ($seq.Count -gt 0) { $seq.Item(1).Delete() }
        $events = @()
        foreach ($sh in $slide.Shapes) {
            if ($sh.Name -match '^b(\d+)(?:e(\d+))?_(\d+)$') {
                $k = [int]$Matches[1]; $order = [int]$Matches[3]
                if ($k -gt 0) { $events += [pscustomobject]@{ Click = $k; Exit = 0; Order = $order; Shape = $sh } }
                if ($Matches[2]) { $events += [pscustomobject]@{ Click = [int]$Matches[2]; Exit = 1; Order = $order; Shape = $sh } }
            }
        }
        $first = @{}
        foreach ($ev in ($events | Sort-Object Click, @{ Expression = 'Exit'; Descending = $true }, Order)) {
            $trigger = 2
            if (-not $first.ContainsKey($ev.Click)) { $trigger = 1; $first[$ev.Click] = $true }
            $eff = $seq.AddEffect($ev.Shape, 10, 0, $trigger)
            if ($ev.Exit) { $eff.Exit = -1 }
            $eff.Timing.Duration = 0.35
            $total++
        }
    }
    $p.Save()
    $p.Close()
    "animation effects: $total"
} finally {
    if (-not $wasRunning -and $pp.Presentations.Count -eq 0) { $pp.Quit() }
    [System.Runtime.Interopservices.Marshal]::ReleaseComObject($pp) | Out-Null
}
