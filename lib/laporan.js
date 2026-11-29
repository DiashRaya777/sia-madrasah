import 'server-only';
import { db, must } from './db';
import { nilaiAkhir, statusNilai, STATUS_LABEL, fmt } from './nilai';
import { getScope, allowKelas, allowPair } from './scope';

export const JENIS = {
  siswa_kelas: 'Siswa per kelas',
  rekap_mapel: 'Rekap nilai per mapel',
  ringkasan_siswa: 'Ringkasan nilai per siswa',
};

// Satu sumber data untuk tampilan layar dan ekspor CSV, sehingga keduanya selalu identik.
export async function buildLaporan(user, p) {
  const sc = await getScope(user);
  const jenis = JENIS[p.jenis] ? p.jenis : 'siswa_kelas';
  const kelasId = p.kelas ? Number(p.kelas) : null;
  const mapelId = p.mapel ? Number(p.mapel) : null;
  const semester = p.semester === 'Genap' ? 'Genap' : 'Ganjil';
  const tahun = /^\d{4}\/\d{4}$/.test(p.tahun || '') ? p.tahun : '2026/2027';
  const out = { jenis, title: JENIS[jenis], headers: [], rows: [], summary: [], note: null, semester, tahun };

  if (jenis === 'siswa_kelas') {
    const kelas = must(await db().from('kelas').select('id_kelas,nama_kelas,tingkat').order('tingkat').order('nama_kelas'))
      .filter((k) => allowKelas(sc, k.id_kelas));
    const siswa = must(await db().from('siswa').select('nis,nama_siswa,jenis_kelamin,tanggal_lahir,id_kelas').order('nama_siswa'));
    const kelasMap = new Map(kelas.map((k) => [k.id_kelas, k]));
    const rows = siswa.filter((s) => kelasMap.has(s.id_kelas) && (!kelasId || s.id_kelas === kelasId));
    rows.sort((a, b) => kelasMap.get(a.id_kelas).nama_kelas.localeCompare(kelasMap.get(b.id_kelas).nama_kelas) || a.nama_siswa.localeCompare(b.nama_siswa));
    out.headers = ['Kelas', 'NIS', 'Nama siswa', 'Jenis kelamin', 'Tanggal lahir'];
    out.rows = rows.map((s) => [kelasMap.get(s.id_kelas).nama_kelas, s.nis, s.nama_siswa, s.jenis_kelamin, s.tanggal_lahir]);
    out.summary = kelas
      .filter((k) => !kelasId || k.id_kelas === kelasId)
      .map((k) => [k.nama_kelas, `${siswa.filter((s) => s.id_kelas === k.id_kelas).length} siswa`]);
    return out;
  }

  if (jenis === 'rekap_mapel' && !mapelId) {
    out.note = 'Pilih mata pelajaran terlebih dahulu.';
    out.headers = ['Kelas', 'NIS', 'Nama siswa', 'Tugas', 'UTS', 'UAS', 'Nilai akhir', 'Status', 'Verifikasi'];
    return out;
  }

  let q = db()
    .from('nilai')
    .select('nilai_tugas,nilai_uts,nilai_uas,status_verifikasi,id_mapel,siswa!inner(nis,nama_siswa,id_kelas,kelas(nama_kelas)),mata_pelajaran(nama_mapel,kkm)')
    .eq('semester', semester)
    .eq('tahun_ajaran', tahun);
  if (mapelId) q = q.eq('id_mapel', mapelId);
  if (kelasId) q = q.eq('siswa.id_kelas', kelasId);
  const data = must(await q).filter((n) => allowPair(sc, n.siswa.id_kelas, n.id_mapel));

  if (jenis === 'rekap_mapel') {
    data.sort((a, b) => a.siswa.kelas.nama_kelas.localeCompare(b.siswa.kelas.nama_kelas) || a.siswa.nama_siswa.localeCompare(b.siswa.nama_siswa));
    out.headers = ['Kelas', 'NIS', 'Nama siswa', 'Tugas', 'UTS', 'UAS', 'Nilai akhir', 'Status', 'Verifikasi'];
    const akhir = data.map((n) => nilaiAkhir(n));
    out.rows = data.map((n, i) => [
      n.siswa.kelas.nama_kelas, n.siswa.nis, n.siswa.nama_siswa,
      fmt(n.nilai_tugas), fmt(n.nilai_uts), fmt(n.nilai_uas), fmt(akhir[i]),
      statusNilai(akhir[i], n.mata_pelajaran.kkm), STATUS_LABEL[n.status_verifikasi],
    ]);
    if (data.length) {
      const tuntas = data.filter((n, i) => akhir[i] >= Number(n.mata_pelajaran.kkm)).length;
      out.summary = [
        ['Jumlah nilai', String(data.length)],
        ['Rata-rata', fmt(akhir.reduce((a, b) => a + b, 0) / akhir.length)],
        ['Tertinggi', fmt(Math.max(...akhir))],
        ['Terendah', fmt(Math.min(...akhir))],
        ['Tuntas', `${tuntas} dari ${data.length}`],
      ];
    }
    return out;
  }

  // ringkasan_siswa: rata-rata nilai akhir per siswa (setara query 4.6 pada Laporan 1)
  const per = new Map();
  for (const n of data) {
    const key = n.siswa.nis;
    const a = nilaiAkhir(n);
    const r = per.get(key) || { nis: key, nama: n.siswa.nama_siswa, kelas: n.siswa.kelas.nama_kelas, total: 0, jml: 0, remedial: 0 };
    r.total += a; r.jml += 1;
    if (a < Number(n.mata_pelajaran.kkm)) r.remedial += 1;
    per.set(key, r);
  }
  const list = [...per.values()].sort((a, b) => b.total / b.jml - a.total / a.jml);
  out.headers = ['NIS', 'Nama siswa', 'Kelas', 'Jumlah mapel', 'Rata-rata nilai akhir', 'Mapel remedial'];
  out.rows = list.map((r) => [r.nis, r.nama, r.kelas, String(r.jml), fmt(r.total / r.jml), String(r.remedial)]);
  return out;
}
