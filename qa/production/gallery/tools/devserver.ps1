# Starts an offline dev server for screenshots and stops it (only it) if memory headroom gets too low.
# The live database address is replaced with a dead local one, so nothing is written to it.
$ErrorActionPreference = "Stop"
$repo = (Resolve-Path "$PSScriptRoot\..\..\..\..").Path
$web = Join-Path $repo "web"
$tmp = Join-Path $repo "qa\ink\tmp"
New-Item -ItemType Directory -Force $tmp | Out-Null

$env:TEMP = $tmp
$env:TMP = $tmp
$env:NEXT_TELEMETRY_DISABLED = "1"
$env:NEXT_PUBLIC_RENDER_TEST = "1"
$env:NEXT_PUBLIC_INK_PREVIEW = "1"
$env:NEXT_PUBLIC_SUPABASE_URL = "http://127.0.0.1:9"
$env:NEXT_PUBLIC_SUPABASE_ANON_KEY = "offline-audit"
$env:SUPABASE_SERVICE_ROLE_KEY = "offline-audit"
$env:NODE_OPTIONS = "--max-old-space-size=1536"

$p = Start-Process -FilePath "node" -ArgumentList "node_modules\next\dist\bin\next", "dev", "--webpack", "-p", "3100" `
  -WorkingDirectory $web -PassThru -WindowStyle Hidden `
  -RedirectStandardOutput "$tmp\dev.log" -RedirectStandardError "$tmp\dev.err.log"
"server pid $($p.Id)  http://localhost:3100"

while (-not $p.HasExited) {
  Start-Sleep -Seconds 2
  $freeMB = [int]((Get-CimInstance Win32_OperatingSystem).FreeVirtualMemory / 1024)
  if ($freeMB -lt 500) {
    "STOPPED: memory headroom fell to $freeMB MB"
    & taskkill /PID $p.Id /T /F | Out-Null
    break
  }
}
"server ended"
