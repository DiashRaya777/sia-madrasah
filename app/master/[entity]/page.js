import { notFound } from 'next/navigation';
import Link from 'next/link';
import { ENTITIES } from '@/lib/config';
import { requireUser } from '@/lib/auth';
import { db, must } from '@/lib/db';
import { saveEntity, deleteEntity, importSiswa } from '@/lib/actions';
import Flash from '@/components/Flash';
import ConfirmButton from '@/components/ConfirmButton';

const REF = {
  kelas: { table: 'kelas', id: 'id_kelas', label: 'nama_kelas' },
  guru: { table: 'guru', id: 'id_guru', label: 'nama_guru' },
};

export default async function MasterPage({ params, searchParams }) {
  const { entity } = await params;
  const cfg = ENTITIES[entity];
  if (!cfg) notFound();
  const user = await requireUser(cfg.view);
  const sp = await searchParams;
  const canEdit = cfg.edit.includes(user.role);
  const q = (sp.q || '').trim().toLowerCase();

  const all = must(await db().from(cfg.table).select('*').order(cfg.order));
  const opts = {};
  for (const f of cfg.fields) {
    if (f.ref && !opts[f.ref]) {
      const r = REF[f.ref];
      const data = must(await db().from(r.table).select(`${r.id},${r.label}`).order(r.label));
      opts[f.ref] = data.map((x) => [x[r.id], x[r.label]]);
    }
  }
  const show = (f, v) => {
    if (v == null || v === '') return '—';
    if (f.ref) return opts[f.ref].find((o) => o[0] === v)?.[1] ?? String(v);
    if (f.options) return f.options.find((o) => o[0] === v)?.[1] ?? String(v);
    return String(v);
  };
  const rows = q ? all.filter((r) => cfg.fields.some((f) => show(f, r[f.name]).toLowerCase().includes(q))) : all;
  const editing = canEdit && sp.edit ? all.find((r) => String(r[cfg.pk]) === sp.edit) : null;

  return (
    <>
      <header className="page-head">
        <h1>{cfg.title}</h1>
        <p className="muted">{all.length} data tersimpan{canEdit ? '' : '. Anda hanya dapat melihat data ini.'}</p>
      </header>
      <Flash sp={sp} />

      <div className={canEdit ? 'split' : ''}>
        <section className="panel">
          <form className="search" method="get">
            <input name="q" defaultValue={sp.q || ''} placeholder="Cari data" aria-label="Cari data" />
            <button className="btn ghost" type="submit">Cari</button>
            {q && <Link href={`/master/${entity}`} className="textlink">Hapus pencarian</Link>}
          </form>
          <div className="scroll">
            <table>
              <thead>
                <tr>{cfg.fields.map((f) => <th key={f.name}>{f.label.replace(/ \(.*\)/, '')}</th>)}{canEdit && <th>Aksi</th>}</tr>
              </thead>
              <tbody>
                {rows.length === 0 && <tr><td colSpan={cfg.fields.length + 1} className="empty">Tidak ada data yang cocok.</td></tr>}
                {rows.map((r) => (
                  <tr key={r[cfg.pk]}>
                    {cfg.fields.map((f) => <td key={f.name}>{show(f, r[f.name])}</td>)}
                    {canEdit && (
                      <td className="actions">
                        <Link href={`/master/${entity}?edit=${r[cfg.pk]}`} className="textlink">Ubah</Link>
                        <form action={deleteEntity.bind(null, entity)}>
                          <input type="hidden" name="id" value={r[cfg.pk]} />
                          <ConfirmButton className="link danger" message="Hapus data ini?">Hapus</ConfirmButton>
                        </form>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {canEdit && (
          <div className="stack">
            <section className="panel" key={editing ? editing[cfg.pk] : 'new'}>
              <h2>{editing ? 'Ubah data' : 'Tambah data'}</h2>
              <form action={saveEntity.bind(null, entity)} className="stack">
                {editing && <input type="hidden" name="id" value={editing[cfg.pk]} />}
                {cfg.fields.map((f) => (
                  <label className="field" key={f.name}>
                    <span>{f.label}{f.required ? '' : ' (opsional)'}</span>
                    {f.type === 'select' ? (
                      <select name={f.name} defaultValue={editing?.[f.name] ?? ''} required={f.required}>
                        <option value="">Pilih</option>
                        {(f.ref ? opts[f.ref] : f.options).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                      </select>
                    ) : (
                      <input
                        name={f.name} type={f.type || 'text'} required={f.required}
                        defaultValue={editing?.[f.name] ?? ''}
                        {...(f.min != null ? { min: f.min } : {})} {...(f.max != null ? { max: f.max } : {})}
                      />
                    )}
                  </label>
                ))}
                <div className="row">
                  <button className="btn" type="submit">{editing ? 'Simpan perubahan' : 'Tambah data'}</button>
                  {editing && <Link href={`/master/${entity}`} className="textlink">Batal</Link>}
                </div>
              </form>
            </section>

            {entity === 'siswa' && (
              <section className="panel">
                <h2>Impor siswa dari CSV</h2>
                <p className="muted small">
                  Kolom wajib: <code>nis, nama_siswa, jenis_kelamin, tanggal_lahir, alamat, nama_kelas</code>.
                  Tanggal berformat YYYY-MM-DD. <a href="/contoh-siswa.csv" className="textlink">Unduh contoh</a>.
                </p>
                <form action={importSiswa} className="stack">
                  <input type="file" name="file" accept=".csv,text/csv" required aria-label="File CSV" />
                  <button className="btn ghost" type="submit">Impor CSV</button>
                </form>
              </section>
            )}
          </div>
        )}
      </div>
    </>
  );
}
