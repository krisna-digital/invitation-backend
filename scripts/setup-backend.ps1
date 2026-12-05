# Pakai: .\scripts\setup-backend.ps1 -ProjectRef abcd1234
param([Parameter(Mandatory)][string]$ProjectRef, [string]$Origins = "https://krisna-digital.github.io")
$ErrorActionPreference = "Stop"
Set-Location (Join-Path $PSScriptRoot "..")
function Run { param([string[]]$a) & npx --yes supabase@latest @a; if ($LASTEXITCODE -ne 0) { throw "Gagal: supabase $($a -join ' ')" } }
Run @("login")
Run @("link", "--project-ref", $ProjectRef)
Run @("db", "push")
Run @("config", "push")
Run @("secrets", "set", "ALLOWED_ORIGINS=$Origins")
Run @("functions", "deploy")
Write-Host "Backend selesai." -ForegroundColor Green
