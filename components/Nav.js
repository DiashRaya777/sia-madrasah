import NavLink from './NavLink';
import { logout } from '@/lib/actions';
import { ROLE_LABEL, ALL_ROLES } from '@/lib/config';

const MENU = [
  { href: '/', label: 'Beranda', roles: ALL_ROLES },
  { href: '/master/siswa', label: 'Siswa', roles: ['operator', 'kurikulum'] },
  { href: '/master/kelas', label: 'Kelas', roles: ['operator', 'kurikulum'] },
  { href: '/master/guru', label: 'Guru', roles: ['operator', 'kurikulum'] },
  { href: '/master/mapel', label: 'Mata pelajaran', roles: ['operator', 'kurikulum'] },
  { href: '/jadwal', label: 'Jadwal', roles: ALL_ROLES },
  { href: '/nilai', label: 'Nilai', roles: ['guru', 'wali_kelas', 'operator'] },
  { href: '/laporan', label: 'Laporan', roles: ALL_ROLES },
];

export default function Nav({ user }) {
  return (
    <aside className="side">
      <div className="brand">
        <strong>SIA Madrasah</strong>
        <span>Prototipe pendukung EMIS/RDM</span>
      </div>
      <nav aria-label="Menu utama">
        {MENU.filter((m) => m.roles.includes(user.role)).map((m) => (
          <NavLink key={m.href} href={m.href}>{m.label}</NavLink>
        ))}
      </nav>
      <div className="who">
        <b>{user.nama}</b>
        <span>{ROLE_LABEL[user.role]}</span>
        <form action={logout}><button type="submit" className="link">Keluar</button></form>
      </div>
    </aside>
  );
}
