param(
    [Parameter(Mandatory = $true)]
    [string]$ProjectMarker,

    [int]$SelfPid = $PID
)

$escapedMarker = [regex]::Escape($ProjectMarker)

function Test-IsProtectedNodeProcess([string]$commandLine) {
    if ($commandLine -match '(?i)next[\\/]+dist') { return $true }
    if ($commandLine -match '(?i)next(\.cmd|\.js)?"?\s+(dev|start)\b') { return $true }
    if ($commandLine -match '(?i)start-server\.js') { return $true }
    if ($commandLine -match '(?i)cursor-agent-host|\\cursor\\resources\\') { return $true }
    return $false
}

$pids = @(
    Get-CimInstance Win32_Process -Filter "name = 'node.exe'" |
        ForEach-Object {
            if ($_.ProcessId -eq $SelfPid) { return }
            if ($null -eq $_.CommandLine) { return }
            if (Test-IsProtectedNodeProcess $_.CommandLine) { return }
            if ($_.CommandLine -match $escapedMarker) { $_.ProcessId }
        }
)

if ($pids.Count -eq 0) {
    exit 0
}

Write-Host "Stopping $($pids.Count) project Node process(es) to release the Prisma engine lock..."

foreach ($processId in $pids) {
    Stop-Process -Id $processId -Force -ErrorAction SilentlyContinue
}

Start-Sleep -Seconds 3
exit 0
