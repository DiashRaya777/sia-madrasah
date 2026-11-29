import 'server-only';
import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

export const COOKIE = 'sia_session';
const TTL = 60 * 60 * 8; // 8 jam

function secret() {
  const s = process.env.SESSION_SECRET || '';
  if (s.length < 32) throw new Error('SESSION_SECRET harus diatur dan minimal 32 karakter.');
  return new TextEncoder().encode(s);
}

export async function createSession(user) {
  const token = await new SignJWT({
    uid: user.id_user,
    username: user.username,
    nama: user.nama,
    role: user.role,
    gid: user.id_guru ?? null,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(`${TTL}s`)
    .sign(secret());

  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: TTL,
  });
}

export async function getSession() {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    return payload;
  } catch {
    return null;
  }
}

export async function destroySession() {
  (await cookies()).delete(COOKIE);
}

// Wajib login; jika `roles` diberikan, peran harus termasuk di dalamnya.
export async function requireUser(roles) {
  const s = await getSession();
  if (!s) redirect('/login');
  if (roles && !roles.includes(s.role)) {
    redirect('/?err=' + encodeURIComponent('Akses ditolak: peran Anda tidak diizinkan membuka halaman tersebut.'));
  }
  return s;
}
