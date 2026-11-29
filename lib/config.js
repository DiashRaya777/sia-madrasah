export const ROLE_LABEL = {
  operator: 'Admin / Operator',
  kurikulum: 'Tim Kurikulum',
  guru: 'Guru mata pelajaran',
  wali_kelas: 'Wali kelas',
};

export const HARI = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
export const ALL_ROLES = ['operator', 'kurikulum', 'guru', 'wali_kelas'];

// Konfigurasi data master: satu halaman CRUD generik untuk empat entitas.
export const ENTITIES = {
  siswa: {
    table: 'siswa', pk: 'id_siswa', title: 'Data siswa', order: 'nis',
    view: ['operator', 'kurikulum'], edit: ['operator'],
    fields: [
      { name: 'nis', label: 'NIS', required: true },
      { name: 'nama_siswa', label: 'Nama siswa', required: true },
      { name: 'jenis_kelamin', label: 'Jenis kelamin', type: 'select', required: true,
        options: [['L', 'Laki-laki'], ['P', 'Perempuan']] },
      { name: 'tanggal_lahir', label: 'Tanggal lahir', type: 'date', required: true },
      { name: 'alamat', label: 'Alamat', required: true },
      { name: 'id_kelas', label: 'Kelas', type: 'select', ref: 'kelas', required: true },
    ],
  },
  kelas: {
    table: 'kelas', pk: 'id_kelas', title: 'Data kelas', order: 'nama_kelas',
    view: ['operator', 'kurikulum'], edit: ['operator'],
    fields: [
      { name: 'nama_kelas', label: 'Nama kelas', required: true },
      { name: 'tingkat', label: 'Tingkat', type: 'select', required: true,
        options: [['X', 'X'], ['XI', 'XI'], ['XII', 'XII']] },
      { name: 'tahun_ajaran', label: 'Tahun ajaran (contoh 2026/2027)', required: true,
        pattern: '^\\d{4}/\\d{4}$', patternMsg: 'Format tahun ajaran harus seperti 2026/2027.' },
      { name: 'ruang', label: 'Ruang', required: true },
      { name: 'id_wali_kelas', label: 'Wali kelas', type: 'select', ref: 'guru' },
    ],
  },
  guru: {
    table: 'guru', pk: 'id_guru', title: 'Data guru', order: 'nip',
    view: ['operator', 'kurikulum'], edit: ['operator'],
    fields: [
      { name: 'nip', label: 'NIP', required: true },
      { name: 'nama_guru', label: 'Nama guru', required: true },
      { name: 'email', label: 'Email', type: 'email', required: true,
        pattern: '^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$', patternMsg: 'Format email tidak valid.' },
    ],
  },
  mapel: {
    table: 'mata_pelajaran', pk: 'id_mapel', title: 'Data mata pelajaran', order: 'kode_mapel',
    view: ['operator', 'kurikulum'], edit: ['operator'],
    fields: [
      { name: 'kode_mapel', label: 'Kode mapel', required: true },
      { name: 'nama_mapel', label: 'Nama mata pelajaran', required: true },
      { name: 'jumlah_jam_minggu', label: 'Jam per minggu', type: 'number', min: 1, max: 20, required: true },
      { name: 'kelompok', label: 'Kelompok', type: 'select', required: true,
        options: [['Umum', 'Umum'], ['Keagamaan', 'Keagamaan'], ['Peminatan', 'Peminatan']] },
      { name: 'kkm', label: 'KKM', type: 'number', min: 0, max: 100, required: true },
    ],
  },
};
