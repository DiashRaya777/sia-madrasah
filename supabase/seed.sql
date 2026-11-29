-- =====================================================================
-- Data simulasi (dummy). Jalankan SETELAH schema.sql.
-- Data dasar mengikuti Laporan Personal 1, ditambah mapel keagamaan.
-- =====================================================================

insert into guru (id_guru, nip, nama_guru, email) values
 (1,'GURU-001','Siti Aminah, S.Pd.','siti.aminah@sma.test'),
 (2,'GURU-002','Budi Santoso, S.Pd.','budi.santoso@sma.test'),
 (3,'GURU-003','Rina Wulandari, S.Pd.','rina.wulandari@sma.test'),
 (4,'GURU-004','Agus Firmansyah, S.Kom.','agus.firmansyah@sma.test'),
 (5,'GURU-005','Dewi Kartika, S.Pd.','dewi.kartika@sma.test'),
 (6,'GURU-006','Ahmad Fauzi, S.Pd.I.','ahmad.fauzi@sma.test'),
 (7,'GURU-007','Nur Hidayah, S.Ag.','nur.hidayah@sma.test'),
 (8,'GURU-008','Khoirul Anam, S.Pd.I.','khoirul.anam@sma.test');

insert into mata_pelajaran (id_mapel, kode_mapel, nama_mapel, jumlah_jam_minggu, kelompok, kkm) values
 (1,'MP-001','Matematika',4,'Umum',75),
 (2,'MP-002','Bahasa Indonesia',4,'Umum',75),
 (3,'MP-003','Bahasa Inggris',3,'Umum',75),
 (4,'MP-004','Informatika',2,'Umum',75),
 (5,'MP-005','Biologi',3,'Peminatan',75),
 (6,'MP-006','Bahasa Arab',3,'Keagamaan',75),
 (7,'MP-007','Fikih',2,'Keagamaan',75),
 (8,'MP-008','Akidah Akhlak',2,'Keagamaan',75),
 (9,'MP-009','Al-Qur''an Hadis',2,'Keagamaan',75);

insert into kelas (id_kelas, nama_kelas, tingkat, tahun_ajaran, ruang, id_wali_kelas) values
 (1,'X-A','X','2026/2027','R-101',3),
 (2,'X-B','X','2026/2027','R-102',4),
 (3,'XI-A','XI','2026/2027','R-201',5),
 (4,'XI-B','XI','2026/2027','R-202',6),
 (5,'XII-A','XII','2026/2027','R-301',7);

insert into siswa (id_siswa, nis, nama_siswa, jenis_kelamin, tanggal_lahir, alamat, id_kelas) values
 (1,'2026001','Andi Pratama','L','2009-03-14','Jl. Melati No. 1',1),
 (2,'2026002','Bunga Aulia','P','2009-07-20','Jl. Kenanga No. 2',1),
 (3,'2026003','Citra Lestari','P','2009-11-02','Jl. Mawar No. 3',1),
 (4,'2026004','Dimas Saputra','L','2009-05-08','Jl. Anggrek No. 4',2),
 (5,'2026005','Eka Putri','P','2009-01-25','Jl. Cempaka No. 5',2),
 (6,'2026006','Farhan Maulana','L','2008-04-11','Jl. Dahlia No. 6',3),
 (7,'2026007','Gina Safitri','P','2008-08-17','Jl. Flamboyan No. 7',3),
 (8,'2026008','Hendra Wijaya','L','2008-02-27','Jl. Teratai No. 8',4),
 (9,'2026009','Intan Permata','P','2008-12-09','Jl. Kamboja No. 9',4),
 (10,'2026010','Joko Santoso','L','2007-06-30','Jl. Nusa Indah No. 10',5);

insert into jadwal (id_jadwal, id_kelas, id_guru, id_mapel, hari, jam_mulai, jam_selesai, ruang) values
 (1,1,1,1,'Senin','07:00','08:30','R-101'),
 (2,1,2,2,'Senin','08:30','10:00','R-101'),
 (3,2,3,3,'Selasa','07:00','08:30','R-102'),
 (4,3,4,4,'Rabu','07:00','08:30','R-201'),
 (5,3,5,5,'Rabu','08:30','10:00','R-201'),
 (6,4,1,1,'Kamis','07:00','08:30','R-202'),
 (7,4,2,2,'Jumat','08:30','10:00','R-202'),
 (8,5,3,3,'Kamis','10:00','11:30','R-301'),
 (9,1,3,3,'Selasa','08:30','10:00','R-101'),
 (10,2,1,1,'Rabu','10:00','11:30','R-102'),
 (11,4,4,4,'Jumat','07:00','08:30','R-202'),
 (12,1,6,6,'Selasa','10:00','11:30','R-101'),
 (13,1,7,7,'Rabu','07:00','08:30','R-101'),
 (14,3,6,6,'Senin','08:30','10:00','R-201'),
 (15,3,8,9,'Selasa','07:00','08:30','R-201'),
 (16,2,7,8,'Kamis','08:30','10:00','R-102');

-- Akun demo (kata sandi di-hash bcrypt oleh pgcrypto). GANTI/HAPUS setelah penilaian.
insert into users (id_user, username, password_hash, nama, role, id_guru) values
 (1,'operator',  extensions.crypt('operator123',  extensions.gen_salt('bf', 10)),'Operator Tata Usaha','operator',null),
 (2,'kurikulum', extensions.crypt('kurikulum123', extensions.gen_salt('bf', 10)),'Tim Kurikulum','kurikulum',null),
 (3,'guru1',     extensions.crypt('guru123',      extensions.gen_salt('bf', 10)),'Siti Aminah, S.Pd.','guru',1),
 (4,'guru2',     extensions.crypt('guru123',      extensions.gen_salt('bf', 10)),'Budi Santoso, S.Pd.','guru',2),
 (5,'wali1',     extensions.crypt('wali123',      extensions.gen_salt('bf', 10)),'Rina Wulandari, S.Pd. (wali kelas X-A)','wali_kelas',3);

-- 12 catatan nilai dari Laporan 1. Semua berstatus draft, kecuali nilai Joko (menunggu validasi).
insert into nilai (id_nilai, id_siswa, id_mapel, semester, tahun_ajaran, nilai_tugas, nilai_uts, nilai_uas, status_verifikasi, diinput_oleh) values
 (1,1,1,'Ganjil','2026/2027',80,78,85,'draft',3),
 (2,1,2,'Ganjil','2026/2027',88,84,90,'draft',4),
 (3,2,1,'Ganjil','2026/2027',90,86,92,'draft',3),
 (4,2,3,'Ganjil','2026/2027',78,80,82,'draft',null),
 (5,3,2,'Ganjil','2026/2027',70,72,68,'draft',4),
 (6,4,1,'Ganjil','2026/2027',85,80,88,'draft',3),
 (7,5,3,'Ganjil','2026/2027',92,90,94,'draft',null),
 (8,6,4,'Ganjil','2026/2027',84,87,89,'draft',null),
 (9,7,5,'Ganjil','2026/2027',75,78,80,'draft',null),
 (10,8,2,'Ganjil','2026/2027',88,82,85,'draft',4),
 (11,9,4,'Ganjil','2026/2027',65,70,72,'draft',null),
 (12,10,3,'Ganjil','2026/2027',81,84,86,'verified',null);

-- Sinkronkan penghitung ID setelah insert dengan ID eksplisit
select setval(pg_get_serial_sequence('guru','id_guru'),                 (select max(id_guru)   from guru));
select setval(pg_get_serial_sequence('mata_pelajaran','id_mapel'),      (select max(id_mapel)  from mata_pelajaran));
select setval(pg_get_serial_sequence('kelas','id_kelas'),               (select max(id_kelas)  from kelas));
select setval(pg_get_serial_sequence('siswa','id_siswa'),               (select max(id_siswa)  from siswa));
select setval(pg_get_serial_sequence('jadwal','id_jadwal'),             (select max(id_jadwal) from jadwal));
select setval(pg_get_serial_sequence('users','id_user'),                (select max(id_user)   from users));
select setval(pg_get_serial_sequence('nilai','id_nilai'),               (select max(id_nilai)  from nilai));
