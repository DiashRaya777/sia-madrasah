import 'server-only';
import { createClient } from '@supabase/supabase-js';

let client;

// Klien Supabase dengan service role: HANYA berjalan di server (Server Component/Action/Route).
export function db() {
  if (!client) {
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !key) {
      throw new Error('SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY belum diatur di environment variables.');
    }
    client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  }
  return client;
}

// Ambil data atau lempar error agar tampil di halaman error Next.js.
export function must({ data, error }) {
  if (error) throw new Error(error.message);
  return data;
}
