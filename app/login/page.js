import { login } from '@/lib/actions';
import Flash from '@/components/Flash';

const DEMO = [
  ['operator', 'operator123', 'Admin / Operator'],
  ['kurikulum', 'kurikulum123', 'Tim Kurikulum'],
  ['guru1', 'guru123', 'Guru (Matematika)'],
  ['guru2', 'guru123', 'Guru (Bahasa Indonesia)'],
  ['wali1', 'wali123', 'Wali kelas X-A'],
];

export default async function LoginPage({ searchParams }) {
  const sp = await searchParams;
  return (
    <div className="login">
      <section className="login-hero">
        <h1>Jadwal, nilai, dan rekap dalam satu tempat.</h1>
        <p>Data akademik inti dikelola bersama oleh operator, kurikulum, guru, dan wali kelas, tanpa input ganda.</p>
      </section>
      <section className="login-card">
        <h2>Masuk</h2>
        <Flash sp={sp} />
        <form action={login} className="stack">
          <label className="field"><span>Username</span>
            <input name="username" autoComplete="username" required autoFocus /></label>
          <label className="field"><span>Kata sandi</span>
            <input name="password" type="password" autoComplete="current-password" required /></label>
          <button type="submit" className="btn">Masuk</button>
        </form>
        {process.env.SHOW_DEMO_ACCOUNTS === 'true' && (
          <details className="demo">
            <summary>Akun demo (data simulasi)</summary>
            <table>
              <thead><tr><th>Username</th><th>Kata sandi</th><th>Peran</th></tr></thead>
              <tbody>{DEMO.map(([u, p, r]) => <tr key={u}><td><code>{u}</code></td><td><code>{p}</code></td><td>{r}</td></tr>)}</tbody>
            </table>
          </details>
        )}
      </section>
    </div>
  );
}
