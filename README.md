# invitation-backend — KRISNA DIGITAL INVITATION

Backend tunggal (Supabase) untuk Editor, Sender, dan Viewer.

| Folder | Isi |
|---|---|
| `supabase/migrations` | skema, index, trigger, RLS, fungsi SQL, bucket + Storage policies |
| `supabase/functions` | 11 Edge Functions + `_shared` |
| `shared` | kontrak JSON konfigurasi undangan + ornamen bawaan (sumber asli) |
| `tests` | uji migrasi & RLS di PostgreSQL |
| `docs` | instalasi, API, panduan pemakaian, status |

Mulai dari [docs/INSTALASI.md](docs/INSTALASI.md). Baca juga [docs/STATUS.md](docs/STATUS.md).

Setelah mengubah `shared/`, jalankan `node scripts/sync-shared.mjs`, lalu commit semua repo dan deploy ulang functions.
