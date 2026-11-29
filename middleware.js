import { NextResponse } from 'next/server';
import { jwtVerify } from 'jose';

// Gerbang pertama: tanpa cookie sesi yang valid, semua halaman (kecuali /login) dialihkan ke /login.
// Pemeriksaan peran tetap dilakukan lagi di setiap halaman dan server action.
export async function middleware(req) {
  if (req.nextUrl.pathname === '/login') return NextResponse.next();
  const token = req.cookies.get('sia_session')?.value;
  try {
    await jwtVerify(token, new TextEncoder().encode(process.env.SESSION_SECRET || ''));
    return NextResponse.next();
  } catch {
    const url = req.nextUrl.clone();
    url.pathname = '/login';
    url.search = '';
    return NextResponse.redirect(url);
  }
}

export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'] };
