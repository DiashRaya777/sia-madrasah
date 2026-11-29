import Link from 'next/link';
import { requireUser } from '@/lib/auth';
import { db, must } from '@/lib/db';
import { buildLaporan, JENIS } from '@/lib/laporan';
import { getScope, allowKelas, allowMapel } from '@/lib/scope';

export default async function LaporanPage({ searchParams }) {
  const user = await requireUser();
  const sp = await searchParams;
  const lap = await buildLaporan(user, sp);

  const sc = await getScope(user);
  const kelas = must(await db().from('kelas').select('id_kelas,nama_kelas').order('nama_kelas')).filter((k) => allowKelas(sc, k.id_kelas));
  const mapel = must(await db().from('mata_pelajaran').select('id_mapel,nama_mapel').order('nama_mapel')).filter((m) => allowMapel(sc, m.id_mapel));

  const keep = { kelas: sp.kelas || '', mapel: sp.mapel || '', semester: lap.semester, tahun: lap.tahun };
  const qs = (extra) => new URLSearchParams({ ...keep, ...extra }).toString();
  const needsNilai = lap.jenis !== 'siswa_kelas';

  return (
    <>
      <header className="page-head">
        <h1>Laporan dan rekap</h1>
        <p className="muted">Tampilan layar dan berkas CSV memakai sumber data yang sama.</p>
      </header>

      <nav className="tabs" aria-label="Jenis laporan">
        {Object.entries(JENIS).map(([k, l]) => (
          <Link key={k} href={`/laporan?${qs({ jenis: k })}`} className={lap.jenis === k ? 'active' : ''} aria-current={lap.jenis === k ? 'page' : undefined}>{l}</Link>
        ))}
      </nav>

      <section className="panel">
        <form method="get" className="filters">
          <input type="hidden" name="jenis" value={lap.jenis} />
          <label className="field"><span>Kelas</span>
            <select name="kelas" defaultValue={keep.kelas}><option value="">Semua kelas</option>
              {kelas.map((k) => <option key={k.id_kelas} value={k.id_kelas}>{k.nama_kelas}</option>)}</select></label>
          {needsNilai && (
            <>
              {lap.jenis === 'rekap_mapel' && (
                <label className="field"><span>Mata pelajaran</span>
                  <select name="mapel" defaultValue={keep.mapel}><option value="">Pilih mapel</option>
                    {mapel.map((m) => <option key={m.id_mapel} value={m.id_mapel}>{m.nama_mapel}</option>)}</select></label>
              )}
              <label className="field"><span>Semester</span>
                <select name="semester" defaultValue={lap.semester}><option>Ganjil</option><option>Genap</option></select></label>
              <label className="field"><span>Tahun ajaran</span>
                <input name="tahun" defaultValue={lap.tahun} pattern="\d{4}/\d{4}" /></label>
            </>
          )}
          <button className="btn ghost" type="submit">Tampilkan</button>
        </form>
      </section>

      <section className="panel">
        <div className="head-row">
          <h2>{lap.title}{needsNilai ? `, ${lap.semester} ${lap.tahun}` : ''}</h2>
          <a className="btn ghost" href={`/laporan/export?${qs({ jenis: lap.jenis })}`}>Unduh CSV</a>
        </div>
        {lap.note && <p className="empty">{lap.note}</p>}
        {lap.summary.length > 0 && (
          <dl className="facts tight">{lap.summary.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>
        )}
        {!lap.note && (
          <div className="scroll">
            <table>
              <thead><tr>{lap.headers.map((h) => <th key={h}>{h}</th>)}</tr></thead>
              <tbody>
                {lap.rows.length === 0 && <tr><td colSpan={lap.headers.length} className="empty">Tidak ada data untuk filter ini.</td></tr>}
                {lap.rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
