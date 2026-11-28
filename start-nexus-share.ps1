$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path

$ips = Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue |
    Where-Object { $_.IPAddress -notlike "127.*" -and $_.IPAddress -notlike "169.254.*" } |
    Select-Object -ExpandProperty IPAddress

Write-Host "Starting NEXUS in Shareable LAN Mode (0.0.0.0:8000)..." -ForegroundColor Cyan
Write-Host "Your URL:   http://127.0.0.1:8000" -ForegroundColor Green
foreach ($ip in $ips) {
    Write-Host "Friend URL: http://${ip}:8000" -ForegroundColor Yellow
}
Write-Host "Tip: Your friend can click 'Create Account' on that URL to get their own private workspace." -ForegroundColor Gray

Set-Location (Join-Path $Root "backend")
& ".\.venv\Scripts\uvicorn.exe" app.main:app --host 0.0.0.0 --port 8000
