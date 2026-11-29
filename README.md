# SIA Madrasah (Laporan Personal 3)

Aplikasi web sistem informasi akademik pendukung untuk madrasah, kelanjutan Laporan Personal 1 (basis data) dan 2 (strategi diferensiasi dan fokus ceruk).

- **Web:** Next.js 15 (App Router, Server Actions), dideploy di **Vercel**
- **Database:** PostgreSQL di **Supabase**
- **Akses data:** hanya dari server memakai service role key. RLS aktif tanpa policy dan hak `anon`/`authenticated` dicabut, sehingga data tidak bisa dibaca langsung lewat API publik Supabase.
- **Autentikasi:** tabel `users` dengan hash bcrypt, sesi berupa cookie JWT `httpOnly` (8 jam), pemeriksaan peran di middleware, setiap halaman, dan setiap server action.

## Lima fitur utama

| # | Fitur | Peran | Asal kebutuhan |
|---|---|---|---|
| 1 | Login dan akses berbasis peran | semua | Laporan 1 dan 2: hak akses belum ada |
| 2 | Data master (siswa, kelas, guru, mapel): CRUD, validasi, impor CSV siswa | operator (kurikulum hanya melihat) | Wawancara no. 5: kamus data, validasi, impor-ekspor |
| 3 | Jadwal dengan deteksi bentrok guru, kelas, dan ruang | kurikulum | Wawancara no. 3, Laporan 1 bagian 5.2 |
| 4 | Input nilai dan alur persetujuan: guru (draft) → wali kelas (verifikasi) → operator (validasi, terkunci); nilai akhir dan status tuntas dihitung otomatis | guru, wali kelas, operator | Wawancara no. 2 |
| 5 | Laporan (siswa per kelas, rekap per mapel, ringkasan per siswa) dengan ekspor CSV | semua, dibatasi cakupan peran | Wawancara no. 4 |

Perubahan skema dari Laporan 1: tabel baru `users`; kolom baru `kelas.id_wali_kelas`, `mata_pelajaran.kelompok`, `mata_pelajaran.kkm`, `nilai.status_verifikasi`, `nilai.diinput_oleh`; mapel keagamaan ditambahkan pada data simulasi. Tipe MySQL dipetakan ke PostgreSQL (`ENUM` menjadi `CHECK`, `AUTO_INCREMENT` menjadi `serial`).

## Cara menjalankan dan deploy

### 1. Supabase
1. Buat project baru di <https://supabase.com>.
2. Buka **SQL Editor**, jalankan isi `supabase/schema.sql`, lalu `supabase/seed.sql`.
3. Buka **Project Settings → API**. Catat **Project URL** dan kunci **service_role** (di dashboard terbaru bisa bernama *secret key*). Kunci ini rahasia dan tidak boleh masuk repo atau diberi awalan `NEXT_PUBLIC_`.

### 2. Jalankan lokal (opsional, disarankan untuk screenshot awal)
```bash
npm install
cp .env.example .env.local      # isi SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, SESSION_SECRET
npm run dev                     # http://localhost:3000
```
Buat `SESSION_SECRET` dengan `openssl rand -base64 32`.

### 3. Vercel
1. Dorong folder ini ke repositori GitHub baru (`.env*` sudah diabaikan oleh `.gitignore`).
2. Di Vercel: **Add New → Project**, impor repositori. Framework terdeteksi otomatis sebagai Next.js.
3. Tambahkan Environment Variables: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SESSION_SECRET`, `SHOW_DEMO_ACCOUNTS=true`.
4. **Deploy**. URL publik berbentuk `https://nama-project.vercel.app`; gunakan URL ini pada Bab Deployment laporan.
5. Jika memungkinkan, pilih region fungsi Vercel yang dekat dengan region project Supabase agar respons lebih cepat.

Catatan: project Supabase gratis dapat dijeda otomatis bila lama tidak dipakai. Buka dashboard sebelum demo atau penilaian dan pastikan statusnya aktif.

## Akun demo (data simulasi)

| Username | Kata sandi | Peran |
|---|---|---|
| operator | operator123 | Admin / operator |
| kurikulum | kurikulum123 | Tim kurikulum |
| guru1 | guru123 | Guru Matematika (Siti Aminah) |
| guru2 | guru123 | Guru Bahasa Indonesia (Budi Santoso) |
| wali1 | wali123 | Wali kelas X-A (Rina Wulandari) |

Setelah penilaian selesai, ganti kata sandi atau hapus baris akun demo dan set `SHOW_DEMO_ACCOUNTS=false`.

## Struktur singkat

```
app/            halaman (login, beranda, master/[entity], jadwal, nilai, laporan, laporan/export)
lib/actions.js  seluruh server action (login, CRUD, impor, jadwal, nilai, transisi status)
lib/laporan.js  sumber data laporan, dipakai layar dan CSV
lib/config.js   konfigurasi entitas master, peran, hari
supabase/       schema.sql dan seed.sql
TESTING.md      skenario pengujian untuk Bab Pengujian
```

## Batasan yang disengaja
- Deteksi bentrok jadwal dilakukan di aplikasi (bukan constraint database), sehingga dua pengguna yang menyimpan bersamaan secara teoretis dapat lolos bersamaan.
- Tidak ada pembatasan percobaan login dan tidak ada manajemen akun dari antarmuka.
- Tidak ada integrasi EMIS/RDM; pertukaran data hanya lewat impor/ekspor CSV.
- Tabel menampilkan maksimal 1000 baris per kueri (batas bawaan Supabase).
