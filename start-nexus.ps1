$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
Write-Host "Starting NEXUS Personal Command Center on http://127.0.0.1:8000 ..." -ForegroundColor Cyan
Set-Location (Join-Path $Root "backend")
& ".\.venv\Scripts\uvicorn.exe" app.main:app --host 127.0.0.1 --port 8000
