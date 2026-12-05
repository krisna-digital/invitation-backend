# Panduan Pemakaian

## Membuat pelanggan
Editor > **Pelanggan** > Tambah > isi nama (wajib), telepon, email > Simpan. Pelanggan tidak memerlukan akun.

## Membuat template
1. **Template** > Template Baru > nama + jenis acara.
2. Di Visual Editor atur tema, section, teks, foto, ornamen, musik. Tersimpan otomatis.
3. Kembali ke daftar: pasang thumbnail, Preview, Duplikat, atau Nonaktifkan.

Mengubah atau menghapus template tidak mengubah undangan yang sudah dibuat (konfigurasi disalin, media template ikut disalin).

## Membuat undangan
1. **Undangan** > Buat Undangan > pilih pelanggan, template (atau desain dasar), judul, slug (mis. `andi-sinta`).
2. Edit di Visual Editor:
   - Kiri: daftar section (tambah, urutkan, gandakan, sembunyikan, hapus).
   - Tengah: preview. Klik teks di preview untuk memilihnya. Ikon monitor/ponsel mengganti ukuran; ▶ memutar animasi.
   - Kanan: Isi, Gaya, Animasi, Ornamen. Tombol "Tema, pembuka & musik" untuk pengaturan global.
   - Ctrl+Z / Ctrl+Y undo-redo, Ctrl+S simpan. Di ponsel panel muncul dari bawah.
3. Tekan **Publish**. Perubahan berikutnya baru terlihat publik setelah "Terbitkan perubahan".

Tulis `{tamu}` pada teks untuk menampilkan nama penerima.
RSVP: tambahkan section RSVP lalu publish. Respons ada di halaman detail undangan (unduh CSV).

## Memberikan access token
1. Buka detail undangan > **Access token Sender** > masa berlaku > Buat token.
2. Salin token (hanya tampil sekali) dan kirim secara pribadi ke pelanggan, bersama alamat Sender.
3. Token baru otomatis mencabut yang lama. Tombol **Cabut** memutus akses dan sesi seketika.

Pelanggan: buka Sender > masukkan token > ketik nama tamu > **Copy Link** atau **Share WhatsApp**.

## Media
Foto otomatis diperkecil ke maks. 2000 px (WebP). Video dan audio tidak dikompres otomatis; disarankan video MP4 H.264 720p dan MP3 128 kbps. Bucket `media` bersifat publik: jangan unggah dokumen rahasia.
