import './globals.css';
import { getSession } from '@/lib/auth';
import Nav from '@/components/Nav';

export const metadata = {
  title: 'SIA Madrasah',
  description: 'Sistem informasi akademik pendukung untuk madrasah (prototipe tugas Sistem Informasi Manajemen).',
};

export default async function RootLayout({ children }) {
  const user = await getSession();
  return (
    <html lang="id">
      <body className={user ? 'app' : 'bare'}>
        {user && <Nav user={user} />}
        <main>{children}</main>
      </body>
    </html>
  );
}
