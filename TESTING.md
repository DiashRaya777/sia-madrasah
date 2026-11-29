# Skenario pengujian (bahan Bab III laporan)

Gunakan data dari `supabase/seed.sql` pada kondisi awal. Kolom *Hasil aktual* dan *Status* diisi sendiri saat pengujian, disertai screenshot.

| ID | Skenario | Akun | Langkah dan data uji | Hasil yang diharapkan |
|---|---|---|---|---|
| T-01 | Login gagal | - | Username `guru1`, kata sandi `salah` | Tetap di /login, muncul "Username atau kata sandi salah." |
| T-02 | Halaman terlindungi tanpa login | - | Buka `/nilai` tanpa login | Dialihkan ke /login |
| T-03 | Login berhasil | guru1 | Username `guru1`, kata sandi `guru123` | Masuk ke Beranda; menu hanya Beranda, Jadwal, Nilai, Laporan |
| T-04 | Pembatasan peran | guru1 | Buka `/master/siswa` | Dialihkan ke Beranda dengan pesan "Akses ditolak" |
| T-05 | Validasi NIS ganda | operator | Tambah siswa dengan NIS `2026001` | Ditolak: "NIS sudah dipakai siswa lain." |
| T-06 | Tambah siswa valid | operator | NIS `2026011`, nama bebas, kelas X-A | Data tampil di tabel |
| T-07 | Impor CSV | operator | Unggah `public/contoh-siswa.csv`, lalu unggah lagi | Pertama: 2 siswa ditambahkan; kedua: ditolak karena NIS sudah terdaftar |
| T-08 | Integritas relasi | operator | Hapus siswa NIS `2026001` | Ditolak karena masih direferensikan tabel lain (setara Gambar 19 Laporan 1) |
| T-09 | Bentrok guru | kurikulum | Siti Aminah, X-B, Matematika, Senin 07:30–09:00, R-102 | Ditolak: "Bentrok guru..." |
| T-10 | Bentrok kelas | kurikulum | Kelas X-A, Senin 08:00–09:00, guru Dewi Kartika, mapel Biologi, R-301 | Ditolak: "Bentrok kelas..." |
| T-11 | Bentrok ruang | kurikulum | X-B, Dewi Kartika, Biologi, Senin 07:00–08:30, R-101 | Ditolak: "Bentrok ruang..." |
| T-12 | Jadwal valid | kurikulum | X-B, Dewi Kartika, Biologi, Senin 10:30–12:00, R-102 | Ditambahkan; muncul pada hari Senin |
| T-13 | Pembatasan kelas guru | guru1 | Menu Nilai: lihat pilihan kelas dan mapel | Hanya X-A, X-B, XI-B dan Matematika |
| T-14 | Perhitungan nilai akhir | guru1 | X-A, Matematika, Ganjil 2026/2027: lihat Andi (80/78/85) | Nilai akhir 81.40, Tuntas |
| T-15 | Input nilai baru | guru1 | Isi Citra Lestari: 60 / 65 / 62, Simpan sebagai draft | Nilai akhir 62.30, Perlu remedial, status Draft |
| T-16 | Validasi rentang nilai | guru1 | Isi nilai 120 pada salah satu kolom | Ditolak, tidak ada data tersimpan |
| T-17 | Verifikasi dicegah jika belum lengkap | wali1 | Sebelum T-15: Nilai, X-A, Matematika, klik Verifikasi | Ditolak: "Nilai belum lengkap: 1 siswa..." |
| T-18 | Verifikasi wali kelas | wali1 | Setelah T-15: ulangi verifikasi | 3 nilai menjadi Terverifikasi |
| T-19 | Kunci setelah verifikasi | guru1 | Buka X-A Matematika lagi | Kolom nilai tidak dapat diubah (hanya baca) |
| T-20 | Pembatasan wali kelas | wali1 | Menu Nilai: pilihan kelas | Hanya X-A |
| T-21 | Validasi operator | operator | Nilai, XII-A, Bahasa Inggris, klik Validasi | Status Joko Santoso menjadi Tervalidasi |
| T-22 | Kembalikan ke draft | operator | Pada X-A Matematika, klik Kembalikan ke draft | Status kembali Draft dan guru dapat mengubah |
| T-23 | Laporan siswa per kelas | operator | Laporan, Siswa per kelas | Jumlah per kelas awal: X-A 3, X-B 2, XI-A 2, XI-B 2, XII-A 1 (sama dengan Gambar 13 Laporan 1) |
| T-24 | Ringkasan per siswa | operator | Laporan, Ringkasan nilai per siswa | Urutan teratas Eka Putri 92.20 (sama dengan Gambar 14 Laporan 1) |
| T-25 | Rekap per mapel | kurikulum | Laporan, Rekap per mapel, Matematika | Rata-rata, tertinggi, terendah, dan jumlah tuntas tampil |
| T-26 | Ekspor CSV | kurikulum | Klik Unduh CSV pada T-25 | Isi CSV identik dengan tabel di layar |
| T-27 | Cakupan laporan guru | guru2 | Laporan, Rekap per mapel | Pilihan mapel hanya Bahasa Indonesia; data hanya kelas yang diampu |
| T-28 | Logout | semua | Klik Keluar, lalu tombol Back browser | Kembali ke /login; halaman terproteksi tidak dapat dibuka |
