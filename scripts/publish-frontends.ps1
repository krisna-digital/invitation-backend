# Jalankan dari mana saja. Keempat folder repo harus berada dalam satu folder induk.
# Butuh: git, GitHub CLI (gh auth login), organisasi/akun krisna-digital.
param(
  [Parameter(Mandatory)][string]$SupabaseUrl,
  [Parameter(Mandatory)][string]$AnonKey,
  [string]$Owner = "krisna-digital"
)
$ErrorActionPreference = "Stop"
if ($AnonKey -like "sb_secret_*") { throw "Itu secret key. Gunakan publishable/anon key." }
$root = Resolve-Path (Join-Path $PSScriptRoot "..\..")
function Check { if ($LASTEXITCODE -ne 0) { throw "Perintah gagal (lihat pesan di atas)" } }
$base = "https://$Owner.github.io"
foreach ($repo in "invitation-backend", "invitation-viewer", "invitation-sender", "invitation-editor") {
  Set-Location (Join-Path $root $repo)
  if (-not (Test-Path .git)) { git init -b main; Check; git add -A; Check; git commit -m "Initial release"; Check }
  gh repo create "$Owner/$repo" --public; Check
  git remote add origin "https://github.com/$Owner/$repo.git"; Check
  if ($repo -ne "invitation-backend") {
    gh variable set VITE_SUPABASE_URL --body $SupabaseUrl --repo "$Owner/$repo"; Check
    gh variable set VITE_SUPABASE_ANON_KEY --body $AnonKey --repo "$Owner/$repo"; Check
    gh variable set VITE_VIEWER_URL --body "$base/invitation-viewer/" --repo "$Owner/$repo"; Check
    gh variable set VITE_EDITOR_ORIGIN --body $base --repo "$Owner/$repo"; Check
    gh api -X POST "repos/$Owner/$repo/pages" -f build_type=workflow | Out-Null; Check
  }
  git push -u origin main; Check
}
Write-Host "Selesai. Pantau tab Actions di tiap repository." -ForegroundColor Green
