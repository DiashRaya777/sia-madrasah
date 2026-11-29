import Link from 'next/link';
import { requireUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { ROLE_LABEL } from '@/lib/config';
import Flash from '@/components/Flash';

const count = async (table, filter) => {
  let q = db().from(table).select('*', { count: 'exact', head: true });
  if (filter) q = filter(q);
  const { count: c, error } = await q;
  if (error) throw new Error(error.message);
  return c ?? 0;
};

const HINT = {
  operator: ['Kelola data master dan impor siswa dari CSV.', 'Validasi nilai yang sudah diverifikasi wali kelas.'],
  kurikulum: ['Susun jadwal; sistem menolak bentrok guru, kelas, dan ruang.'],
  guru: ['Masukkan nilai tugas, UTS, dan UAS untuk kelas yang Anda ampu.'],
  wali_kelas: ['Periksa kelengkapan nilai kelas Anda, lalu verifikasi.'],
};

export default async function Home({ searchParams }) {
  const user = await requireUser();
  const sp = await searchParams;
  const [siswa, guru, kelas, mapel, jadwal, draft, verified, validated] = await Promise.all([
    count('siswa'), count('guru'), count('kelas'), count('mata_pelajaran'), count('jadwal'),
    count('nilai', (q) => q.eq('status_verifikasi', 'draft')),
    count('nilai', (q) => q.eq('status_verifikasi', 'verified')),
    count('nilai', (q) => q.eq('status_verifikasi', 'validated')),
  ]);

  return (
    <>
      <header className="page-head">
        <h1>Selamat datang, {user.nama.split(',')[0]}</h1>
        <p className="muted">Masuk sebagai {ROLE_LABEL[user.role]}.</p>
      </header>
      <Flash sp={sp} />

      <section className="panel">
        <h2>Posisi nilai dalam alur persetujuan</h2>
        <ol className="rail">
          <li><b>{draft}</b><span>Draft</span><small>diinput guru</small></li>
          <li><b>{verified}</b><span>Terverifikasi</span><small>oleh wali kelas</small></li>
          <li><b>{validated}</b><span>Tervalidasi</span><small>oleh operator, terkunci</small></li>
        </ol>
      </section>

      <section className="panel">
        <h2>Yang bisa Anda kerjakan</h2>
        <ul className="plain">{HINT[user.role].map((h) => <li key={h}>{h}</li>)}</ul>
        <p><Link href="/nilai" className="textlink">Buka halaman nilai</Link> atau <Link href="/laporan" className="textlink">lihat laporan</Link>.</p>
      </section>

      <section className="panel">
        <h2>Isi basis data</h2>
        <dl className="facts">
          <div><dt>Siswa</dt><dd>{siswa}</dd></div>
          <div><dt>Kelas</dt><dd>{kelas}</dd></div>
          <div><dt>Guru</dt><dd>{guru}</dd></div>
          <div><dt>Mata pelajaran</dt><dd>{mapel}</dd></div>
          <div><dt>Baris jadwal</dt><dd>{jadwal}</dd></div>
        </dl>
      </section>
    </>
  );
}
