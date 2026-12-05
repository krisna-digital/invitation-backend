# Instalasi & Deployment (Windows PowerShell)

## Prasyarat
Node.js 22+, Git, GitHub CLI, akun Supabase.

```powershell
winget install OpenJS.NodeJS.LTS Git.Git GitHub.cli
gh auth login
```

Ekstrak arsip sehingga keempat folder berada dalam satu folder induk, misalnya `C:\krisna\`.
Jika PowerShell menolak menjalankan skrip: `Set-ExecutionPolicy -Scope Process Bypass`.

## 1. Supabase
1. Dashboard Supabase > **New project**. Catat *Project Ref*, password database, *Project URL*, dan *publishable/anon key* (Project Settings > API Keys).
2. Jalankan:
```powershell
cd C:\krisna\invitation-backend
.\scripts\setup-backend.ps1 -ProjectRef PROJECT_REF
```
Skrip menjalankan migrasi (tabel, RLS, bucket `media`, policies), mengirim konfigurasi, mengatur `ALLOWED_ORIGINS`, dan men-deploy semua Edge Functions. Tidak ada tabel yang dibuat manual.

3. Dashboard > Authentication > Sign In / Providers: pastikan **Allow new users to sign up** nonaktif.
4. Dashboard > Storage > Settings: batas ukuran file global minimal 50 MB.

## 2. Administrator pertama
1. Authentication > Users > **Add user** (email + password, centang *Auto Confirm User*).
2. SQL Editor, jalankan sekali (ganti email):
```sql
update public.profiles set role = 'admin'
where id = (select id from auth.users where email = 'admin@contoh.com');
```

## 3. GitHub Pages
```powershell
cd C:\krisna\invitation-backend
.\scripts\publish-frontends.ps1 -SupabaseUrl "https://PROJECT_REF.supabase.co" -AnonKey "PUBLISHABLE_KEY"
```
Skrip membuat 4 repository **publik**, mengisi variabel Actions, mengaktifkan Pages, lalu push. Jika repository sudah ada, buat langkah ini manual:
- Settings > Pages > Source: **GitHub Actions**
- Settings > Secrets and variables > Actions > **Variables**: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_VIEWER_URL`, `VITE_EDITOR_ORIGIN` (`https://krisna-digital.github.io`)
- `git push`

Hasil:
- Editor: https://krisna-digital.github.io/invitation-editor/
- Sender: https://krisna-digital.github.io/invitation-sender/
- Viewer: https://krisna-digital.github.io/invitation-viewer/

**Jangan pernah** memasukkan secret / service_role key ke repository atau variabel frontend.

## Menjalankan lokal
```powershell
cd C:\krisna\invitation-viewer   # ulangi untuk editor dan sender, masing-masing di jendela terpisah
Copy-Item .env.example .env      # isi URL dan anon key
npm ci
npm run dev
```
Port: viewer 5173, editor 5174, sender 5175. Untuk lokal, isi `.env`:
- Viewer: `VITE_EDITOR_ORIGIN=http://localhost:5174`
- Editor & Sender: `VITE_VIEWER_URL=http://localhost:5173/invitation-viewer/`

Tambahkan origin lokal ke backend saat pengembangan:
```powershell
npx supabase secrets set "ALLOWED_ORIGINS=https://krisna-digital.github.io,http://localhost:5173,http://localhost:5174,http://localhost:5175"
```

## Domain / akun berbeda
Ubah `ALLOWED_ORIGINS`, variabel `VITE_VIEWER_URL` dan `VITE_EDITOR_ORIGIN`, serta `base` di `vite.config.js` bila nama repo berubah.
