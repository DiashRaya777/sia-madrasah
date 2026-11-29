import { requireUser } from '@/lib/auth';
import { db, must } from '@/lib/db';
import { HARI } from '@/lib/config';
import { saveJadwal, deleteJadwal } from '@/lib/actions';
import Flash from '@/components/Flash';
import ConfirmButton from '@/components/ConfirmButton';

const hm = (t) => t.slice(0, 5);

export default async function JadwalPage({ searchParams }) {
  const user = await requireUser();
  const sp = await searchParams;
  const canEdit = user.role === 'kurikulum';

  const kelas = must(await db().from('kelas').select('id_kelas,nama_kelas').order('nama_kelas'));
  const guru = must(await db().from('guru').select('id_guru,nama_guru').order('nama_guru'));
  const mapel = must(await db().from('mata_pelajaran').select('id_mapel,nama_mapel').order('nama_mapel'));

  const fKelas = sp.kelas || '';
  const fGuru = sp.guru ?? (user.role === 'guru' && user.gid ? String(user.gid) : '');

  let q = db().from('jadwal')
    .select('id_jadwal,hari,jam_mulai,jam_selesai,ruang,kelas(nama_kelas),guru(nama_guru),mata_pelajaran(nama_mapel)');
  if (fKelas) q = q.eq('id_kelas', fKelas);
  if (fGuru) q = q.eq('id_guru', fGuru);
  const rows = must(await q).sort((a, b) => HARI.indexOf(a.hari) - HARI.indexOf(b.hari) || a.jam_mulai.localeCompare(b.jam_mulai));

  return (
    <>
      <header className="page-head">
        <h1>Jadwal pelajaran</h1>
        <p className="muted">{canEdit ? 'Penambahan jadwal ditolak bila guru, kelas, atau ruang bentrok pada waktu yang beririsan.' : 'Hanya Tim Kurikulum yang dapat mengubah jadwal.'}</p>
      </header>
      <Flash sp={sp} />

      <div className={canEdit ? 'split' : ''}>
        <section className="panel">
          <form method="get" className="filters">
            <label className="field"><span>Kelas</span>
              <select name="kelas" defaultValue={fKelas}><option value="">Semua kelas</option>
                {kelas.map((k) => <option key={k.id_kelas} value={k.id_kelas}>{k.nama_kelas}</option>)}</select></label>
            <label className="field"><span>Guru</span>
              <select name="guru" defaultValue={fGuru}><option value="">Semua guru</option>
                {guru.map((g) => <option key={g.id_guru} value={g.id_guru}>{g.nama_guru}</option>)}</select></label>
            <button className="btn ghost" type="submit">Terapkan</button>
          </form>

          {rows.length === 0 && <p className="empty">Belum ada jadwal untuk filter ini.</p>}
          {HARI.map((h) => {
            const day = rows.filter((r) => r.hari === h);
            if (!day.length) return null;
            return (
              <div key={h} className="day">
                <h3>{h}</h3>
                <div className="scroll">
                  <table>
                    <thead><tr><th>Jam</th><th>Kelas</th><th>Mata pelajaran</th><th>Guru</th><th>Ruang</th>{canEdit && <th>Aksi</th>}</tr></thead>
                    <tbody>
                      {day.map((r) => (
                        <tr key={r.id_jadwal}>
                          <td className="num">{hm(r.jam_mulai)}–{hm(r.jam_selesai)}</td>
                          <td>{r.kelas.nama_kelas}</td><td>{r.mata_pelajaran.nama_mapel}</td>
                          <td>{r.guru.nama_guru}</td><td>{r.ruang}</td>
                          {canEdit && (
                            <td className="actions">
                              <form action={deleteJadwal}><input type="hidden" name="id" value={r.id_jadwal} />
                                <ConfirmButton className="link danger" message="Hapus baris jadwal ini?">Hapus</ConfirmButton></form>
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })}
        </section>

        {canEdit && (
          <section className="panel">
            <h2>Tambah jadwal</h2>
            <form action={saveJadwal} className="stack">
              <label className="field"><span>Kelas</span>
                <select name="id_kelas" required><option value="">Pilih</option>
                  {kelas.map((k) => <option key={k.id_kelas} value={k.id_kelas}>{k.nama_kelas}</option>)}</select></label>
              <label className="field"><span>Mata pelajaran</span>
                <select name="id_mapel" required><option value="">Pilih</option>
                  {mapel.map((m) => <option key={m.id_mapel} value={m.id_mapel}>{m.nama_mapel}</option>)}</select></label>
              <label className="field"><span>Guru</span>
                <select name="id_guru" required><option value="">Pilih</option>
                  {guru.map((g) => <option key={g.id_guru} value={g.id_guru}>{g.nama_guru}</option>)}</select></label>
              <label className="field"><span>Hari</span>
                <select name="hari" required>{HARI.map((h) => <option key={h}>{h}</option>)}</select></label>
              <div className="row">
                <label className="field"><span>Jam mulai</span><input type="time" name="jam_mulai" required /></label>
                <label className="field"><span>Jam selesai</span><input type="time" name="jam_selesai" required /></label>
              </div>
              <label className="field"><span>Ruang</span><input name="ruang" required placeholder="Contoh R-101" /></label>
              <button className="btn" type="submit">Tambah jadwal</button>
            </form>
          </section>
        )}
      </div>
    </>
  );
}
