import 'server-only';
import { db, must } from './db';

// Cakupan data per peran: operator/kurikulum melihat semua; wali kelas hanya kelasnya;
// guru hanya pasangan kelas-mapel yang tercantum di jadwalnya.
export async function getScope(user) {
  if (user.role === 'operator' || user.role === 'kurikulum') return { all: true };
  if (user.role === 'wali_kelas') {
    const rows = must(await db().from('kelas').select('id_kelas').eq('id_wali_kelas', user.gid ?? -1));
    return { kelas: new Set(rows.map((r) => r.id_kelas)) };
  }
  const rows = must(await db().from('jadwal').select('id_kelas,id_mapel').eq('id_guru', user.gid ?? -1));
  return {
    kelas: new Set(rows.map((r) => r.id_kelas)),
    mapel: new Set(rows.map((r) => r.id_mapel)),
    pairs: new Set(rows.map((r) => `${r.id_kelas}:${r.id_mapel}`)),
  };
}

export const allowKelas = (sc, k) => sc.all || sc.kelas.has(k);
export const allowMapel = (sc, m) => sc.all || !sc.mapel || sc.mapel.has(m);
export const allowPair = (sc, k, m) => sc.all || (sc.pairs ? sc.pairs.has(`${k}:${m}`) : sc.kelas.has(k));
