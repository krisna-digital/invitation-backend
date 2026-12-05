# Status Pengujian & Keterbatasan

## Sudah diuji
- Migrasi + uji RLS pada PostgreSQL 16 dengan tiruan skema `auth`/`storage` (anon ditolak, user non-admin tidak melihat data, hash token tidak terbaca).
- `deno check` seluruh Edge Functions.
- `npm run build` ketiga frontend.
- Uji browser Chromium dengan backend **tiruan**: Viewer pada 320/360/375/390/414/768/1024/1440 px tanpa overflow horizontal, buka undangan, lightbox, RSVP, 404, nama tamu berisi HTML tampil sebagai teks; Sender (320, 1440); Editor (390, 1440): login, preview, autosave, undo, tambah ornamen.

## BELUM diuji
- Proyek Supabase sungguhan (Auth, Storage, eksekusi Edge Functions, upload file). Lakukan uji penerimaan di bawah.
- Skrip PowerShell dan workflow GitHub Actions belum pernah dijalankan.
- Perangkat fisik, Safari/iOS, Firefox; performa pada ponsel kelas menengah; pemutaran musik/video nyata.
- Lebar 320-1440 untuk Viewer diuji dengan animasi dikurangi dan font bawaan (Google Fonts diblokir saat uji).

## Keterbatasan yang diketahui
- Editor: posisi elemen diatur lewat angka (offset, perataan, urutan), belum drag-and-drop di canvas.
- Komponen UI bergaya shadcn/ui ditulis langsung (Radix Dialog + cva), bukan hasil CLI shadcn.
- Kode memakai JavaScript, bukan TypeScript (Edge Functions TypeScript).
- Responsive image `srcset` belum ada; hanya kompresi saat unggah. Video/audio tidak ditranskode.
- Ukuran bundel utama Viewer sekitar 180 KB gzip.
- Media berada di bucket publik, termasuk media draft (URL acak, tetapi bukan rahasia). Tidak ada bucket privat.
- Menghapus undangan/template tidak otomatis membersihkan semua file template di Storage.
- Font tambahan: tambahkan ke `FONTS` di `shared/config.js`.
- Belum ada desain template siap jual; tersedia satu desain dasar dan 6 preset palet.

## Uji penerimaan setelah deploy
1. Login admin; akun non-admin harus ditolak.
2. Buat pelanggan, template, unggah foto/musik/video, buat undangan dari template.
3. Draft: tautan publik harus "tidak ditemukan". Publish: tampil. Unpublish: hilang.
4. Buat token, pakai di Sender, buka tautan di ponsel, putar musik.
5. Cabut token: Sender harus keluar.
6. Kirim RSVP dan cek di Editor.
