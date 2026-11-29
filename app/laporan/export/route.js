import { getSession } from '@/lib/auth';
import { buildLaporan } from '@/lib/laporan';
import { toCsv } from '@/lib/csv';

export async function GET(req) {
  const user = await getSession();
  if (!user) return new Response('Silakan login terlebih dahulu.', { status: 401 });

  const params = Object.fromEntries(new URL(req.url).searchParams);
  const lap = await buildLaporan(user, params);
  const csv = '\uFEFF' + toCsv([lap.headers, ...lap.rows]);
  return new Response(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="laporan-${lap.jenis}.csv"`,
      'Cache-Control': 'no-store',
    },
  });
}
