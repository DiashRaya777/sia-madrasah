import { requireUser } from '@/lib/auth';
import { db, must } from '@/lib/db';
import { nilaiAkhir, statusNilai, STATUS_LABEL, fmt } from '@/lib/nilai';
import { saveNilai, nilaiTransition } from '@/lib/actions';
import Flash from '@/components/Flash';

const uniq = (pairs) => [...new Map(pairs).entries()];

export default async function NilaiPage({ searchParams }) {
  const user = await requireUser(['guru', 'wali_kelas', 'operator']);
  const sp = await searchParams;
  const semester = sp.semester === 'Genap' ? 'Genap' : 'Ganjil';
  const tahun = /^\d{4}\/\d{4}$/.test(sp.tahun || '') ? sp.tahun : '2026/2027';

  // Pilihan kelas/mapel dibatasi sesuai peran.
  let kelasList; let mapelList; let pairs = null;
  if (user.role === 'guru') {
    const j = must(await db().from('jadwal').select('id_kelas,id_mapel,kelas(nama_kelas),mata_pelajaran(nama_mapel)').eq('id_guru', user.gid ?? -1));
    pairs = new Set(j.map((r) => `${r.id_kelas}:${r.id_mapel}`));
    kelasList = uniq(j.map((r) => [r.id_kelas, r.kelas.nama_kelas]));
    mapelList = uniq(j.map((r) => [r.id_mapel, r.mata_pelajaran.nama_mapel]));
  } else {
    const k = user.role === 'wali_kelas'
      ? must(await db().from('kelas').select('id_kelas,nama_kelas').eq('id_wali_kelas', user.gid ?? -1).order('nama_kelas'))
      : must(await db().from('kelas').select('id_kelas,nama_kelas').order('nama_kelas'));
    kelasList = k.map((x) => [x.id_kelas, x.nama_kelas]);
    mapelList = must(await db().from('mata_pelajaran').select('id_mapel,nama_mapel').order('nama_mapel')).map((x) => [x.id_mapel, x.nama_mapel]);
  }

  const kelasId = kelasList.find((k) => String(k[0]) === sp.kelas)?.[0] ?? null;
  const mapelId = mapelList.find((m) => String(m[0]) === sp.mapel)?.[0] ?? null;
  const ampu = user.role !== 'guru' || (kelasId && mapelId && pairs.has(`${kelasId}:${mapelId}`));

  let view = null;
  if (kelasId && mapelId && ampu) {
    const siswa = must(await db().from('siswa').select('id_siswa,nis,nama_siswa').eq('id_kelas', kelasId).order('nama_siswa'));
    const mapel = must(await db().from('mata_pelajaran').select('nama_mapel,kkm').eq('id_mapel', mapelId).single());
    const ids = siswa.map((s) => s.id_siswa);
    const nilai = ids.length
      ? must(await db().from('nilai').select('*').in('id_siswa', ids).eq('id_mapel', mapelId).eq('semester', semester).eq('tahun_ajaran', tahun))
      : [];
    const by = new Map(nilai.map((n) => [n.id_siswa, n]));
    const rows = siswa.map((s) => {
      const n = by.get(s.id_siswa);
      const akhir = n ? nilaiAkhir(n) : null;
      return { s, n, akhir, status: n ? statusNilai(akhir, mapel.kkm) : null };
    });
    const c = (st) => rows.filter((r) => r.n?.status_verifikasi === st).length;
    view = { mapel, rows, draft: c('draft'), verified: c('verified'), validated: c('validated'), kosong: rows.filter((r) => !r.n).length };
  }

  const canInput = user.role === 'guru' && view;
  const hidden = (
    <>
      <input type="hidden" name="id_kelas" value={kelasId ?? ''} />
      <input type="hidden" name="id_mapel" value={mapelId ?? ''} />
      <input type="hidden" name="semester" value={semester} />
      <input type="hidden" name="tahun" value={tahun} />
    </>
  );

  return (
    <>
      <header className="page-head">
        <h1>Nilai siswa</h1>
        <p className="muted">
          Guru menginput, wali kelas memverifikasi kelengkapan, operator memvalidasi. Nilai akhir = tugas 30% + UTS 30% + UAS 40%.
        </p>
      </header>
      <Flash sp={sp} />

      <section className="panel">
        <form method="get" className="filters">
          <label className="field"><span>Kelas</span>
            <select name="kelas" defaultValue={kelasId ?? ''} required><option value="">Pilih kelas</option>
              {kelasList.map(([id, l]) => <option key={id} value={id}>{l}</option>)}</select></label>
          <label className="field"><span>Mata pelajaran</span>
            <select name="mapel" defaultValue={mapelId ?? ''} required><option value="">Pilih mapel</option>
              {mapelList.map(([id, l]) => <option key={id} value={id}>{l}</option>)}</select></label>
          <label className="field"><span>Semester</span>
            <select name="semester" defaultValue={semester}><option>Ganjil</option><option>Genap</option></select></label>
          <label className="field"><span>Tahun ajaran</span>
            <input name="tahun" defaultValue={tahun} pattern="\d{4}/\d{4}" /></label>
          <button className="btn ghost" type="submit">Tampilkan</button>
        </form>
        {user.role === 'guru' && kelasList.length === 0 && <p className="empty">Anda belum memiliki jadwal mengajar, sehingga belum ada kelas yang dapat diisi.</p>}
        {user.role === 'wali_kelas' && kelasList.length === 0 && <p className="empty">Akun ini belum ditetapkan sebagai wali kelas.</p>}
        {kelasId && mapelId && !ampu && <p className="flash err">Anda tidak mengampu mata pelajaran ini pada kelas tersebut.</p>}
      </section>

      {view && (
        <section className="panel">
          <div className="head-row">
            <h2>{view.mapel.nama_mapel}, semester {semester} {tahun}</h2>
            <p className="muted small">KKM {Number(view.mapel.kkm)}</p>
          </div>
          <ol className="rail compact" aria-label="Status nilai pada kelompok ini">
            <li><b>{view.draft}</b><span>Draft</span></li>
            <li><b>{view.verified}</b><span>Terverifikasi</span></li>
            <li><b>{view.validated}</b><span>Tervalidasi</span></li>
            {view.kosong > 0 && <li className="warn"><b>{view.kosong}</b><span>Belum ada nilai</span></li>}
          </ol>

          {(() => {
            const table = (
              <div className="scroll">
                <table>
                  <thead><tr><th>Siswa</th><th>NIS</th><th>Tugas</th><th>UTS</th><th>UAS</th><th>Nilai akhir</th><th>Hasil</th><th>Verifikasi</th></tr></thead>
                  <tbody>
                    {view.rows.length === 0 && <tr><td colSpan="8" className="empty">Kelas ini belum memiliki siswa.</td></tr>}
                    {view.rows.map(({ s, n, akhir, status }) => {
                      const locked = n && n.status_verifikasi !== 'draft';
                      const cell = (p, v) => canInput
                        ? <input className="score" type="number" inputMode="decimal" min="0" max="100" step="0.01"
                            name={`${p}_${s.id_siswa}`} defaultValue={v ?? ''} readOnly={locked} aria-label={`${p === 't' ? 'Tugas' : p === 'u' ? 'UTS' : 'UAS'} ${s.nama_siswa}`} />
                        : (v == null ? '—' : fmt(v));
                      return (
                        <tr key={s.id_siswa}>
                          <td>{s.nama_siswa}</td><td className="num">{s.nis}</td>
                          <td>{cell('t', n?.nilai_tugas)}</td><td>{cell('u', n?.nilai_uts)}</td><td>{cell('a', n?.nilai_uas)}</td>
                          <td className="num strong">{akhir == null ? '—' : fmt(akhir)}</td>
                          <td>{status ? <span className={`tag ${status === 'Tuntas' ? 'good' : 'bad'}`}>{status}</span> : '—'}</td>
                          <td>{n ? <span className={`tag st-${n.status_verifikasi}`}>{STATUS_LABEL[n.status_verifikasi]}</span> : <span className="muted">Belum diinput</span>}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            );
            return canInput ? (
              <form action={saveNilai} className="stack">
                {hidden}
                {table}
                <div className="row"><button className="btn" type="submit">Simpan sebagai draft</button>
                  <span className="muted small">Nilai yang sudah diverifikasi terkunci dan tidak dapat diubah guru.</span></div>
              </form>
            ) : table;
          })()}

          {(user.role === 'wali_kelas' || user.role === 'operator') && (
            <form action={nilaiTransition} className="row actions-bar">
              {hidden}
              {user.role === 'wali_kelas' && view.draft > 0 && <button className="btn" name="act" value="verify" type="submit">Verifikasi nilai</button>}
              {user.role === 'operator' && view.verified > 0 && <button className="btn" name="act" value="validate" type="submit">Validasi dan kunci nilai</button>}
              {((user.role === 'wali_kelas' && view.verified > 0) || (user.role === 'operator' && view.verified + view.validated > 0)) &&
                <button className="btn ghost" name="act" value="reject" type="submit">Kembalikan ke draft</button>}
            </form>
          )}
        </section>
      )}
    </>
  );
}
