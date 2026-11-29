-- =====================================================================
-- SIA Madrasah (prototipe) - skema PostgreSQL untuk Supabase
-- Jalankan di Supabase: SQL Editor > New query > tempel > Run
-- PERHATIAN: skrip ini menghapus tabel lama dengan nama yang sama.
-- =====================================================================

create extension if not exists pgcrypto with schema extensions;

drop table if exists nilai, jadwal, siswa, users, kelas, mata_pelajaran, guru cascade;

-- Tabel inti dari Laporan Personal 1 (dengan penyesuaian tipe data PostgreSQL)
create table guru (
  id_guru    serial primary key,
  nip        varchar(30)  not null,
  nama_guru  varchar(100) not null,
  email      varchar(100) not null,
  constraint uq_guru_nip   unique (nip),
  constraint uq_guru_email unique (email)
);

create table mata_pelajaran (
  id_mapel          serial primary key,
  kode_mapel        varchar(15)  not null,
  nama_mapel        varchar(100) not null,
  jumlah_jam_minggu smallint     not null check (jumlah_jam_minggu between 1 and 20),
  -- Tambahan Laporan 3 (mendukung strategi fokus ceruk madrasah)
  kelompok          varchar(12)  not null default 'Umum'
                    check (kelompok in ('Umum','Keagamaan','Peminatan')),
  kkm               numeric(5,2) not null default 75 check (kkm between 0 and 100),
  constraint uq_mapel_kode unique (kode_mapel)
);

create table kelas (
  id_kelas      serial primary key,
  nama_kelas    varchar(20) not null,
  tingkat       varchar(3)  not null check (tingkat in ('X','XI','XII')),
  tahun_ajaran  varchar(9)  not null check (tahun_ajaran ~ '^[0-9]{4}/[0-9]{4}$'),
  ruang         varchar(20) not null,
  -- Tambahan Laporan 3 (wali kelas memverifikasi nilai kelasnya)
  id_wali_kelas integer references guru(id_guru) on update cascade on delete set null,
  constraint uq_kelas_tahun unique (nama_kelas, tahun_ajaran)
);

create table siswa (
  id_siswa      serial primary key,
  nis           varchar(20)  not null,
  nama_siswa    varchar(100) not null,
  jenis_kelamin char(1)      not null check (jenis_kelamin in ('L','P')),
  tanggal_lahir date         not null,
  alamat        varchar(255) not null,
  id_kelas      integer      not null references kelas(id_kelas) on update cascade on delete restrict,
  constraint uq_siswa_nis unique (nis)
);

create table jadwal (
  id_jadwal   serial primary key,
  id_kelas    integer     not null references kelas(id_kelas)          on update cascade on delete restrict,
  id_guru     integer     not null references guru(id_guru)            on update cascade on delete restrict,
  id_mapel    integer     not null references mata_pelajaran(id_mapel) on update cascade on delete restrict,
  hari        varchar(6)  not null check (hari in ('Senin','Selasa','Rabu','Kamis','Jumat','Sabtu')),
  jam_mulai   time        not null,
  jam_selesai time        not null,
  ruang       varchar(20) not null,
  check (jam_selesai > jam_mulai)
);

create table users (
  id_user       serial primary key,
  username      varchar(40)  not null,
  password_hash varchar(100) not null,
  nama          varchar(100) not null,
  role          varchar(12)  not null check (role in ('operator','kurikulum','guru','wali_kelas')),
  id_guru       integer references guru(id_guru) on update cascade on delete restrict,
  constraint uq_users_username unique (username)
);

create table nilai (
  id_nilai          serial primary key,
  id_siswa          integer      not null references siswa(id_siswa)          on update cascade on delete restrict,
  id_mapel          integer      not null references mata_pelajaran(id_mapel) on update cascade on delete restrict,
  semester          varchar(6)   not null check (semester in ('Ganjil','Genap')),
  tahun_ajaran      varchar(9)   not null check (tahun_ajaran ~ '^[0-9]{4}/[0-9]{4}$'),
  nilai_tugas       numeric(5,2) not null check (nilai_tugas between 0 and 100),
  nilai_uts         numeric(5,2) not null check (nilai_uts   between 0 and 100),
  nilai_uas         numeric(5,2) not null check (nilai_uas   between 0 and 100),
  -- Tambahan Laporan 3 (alur guru -> wali kelas -> operator)
  status_verifikasi varchar(10)  not null default 'draft'
                    check (status_verifikasi in ('draft','verified','validated')),
  diinput_oleh      integer references users(id_user) on delete set null,
  constraint uq_nilai_periode unique (id_siswa, id_mapel, semester, tahun_ajaran)
);

create index idx_siswa_kelas  on siswa(id_kelas);
create index idx_jadwal_guru  on jadwal(id_guru, hari);
create index idx_jadwal_kelas on jadwal(id_kelas, hari);

-- Keamanan: aplikasi mengakses data lewat server (service role).
-- RLS diaktifkan tanpa policy, dan hak akses anon/authenticated dicabut,
-- sehingga data tidak dapat dibaca langsung melalui API publik Supabase.
alter table guru           enable row level security;
alter table mata_pelajaran enable row level security;
alter table kelas          enable row level security;
alter table siswa          enable row level security;
alter table jadwal         enable row level security;
alter table users          enable row level security;
alter table nilai          enable row level security;

revoke all on all tables    in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
