// Bobot simulasi dari Laporan Personal 1: tugas 30%, UTS 30%, UAS 40%.
export function nilaiAkhir(n) {
  const v = Number(n.nilai_tugas) * 0.3 + Number(n.nilai_uts) * 0.3 + Number(n.nilai_uas) * 0.4;
  return Math.round(v * 100) / 100;
}

export const statusNilai = (akhir, kkm) => (akhir >= Number(kkm) ? 'Tuntas' : 'Perlu remedial');

export const STATUS_LABEL = { draft: 'Draft', verified: 'Terverifikasi', validated: 'Tervalidasi' };

export const fmt = (v) => Number(v).toFixed(2);
