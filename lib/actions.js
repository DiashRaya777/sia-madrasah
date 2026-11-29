'use server';

import { redirect } from 'next/navigation';
import bcrypt from 'bcryptjs';
import Papa from 'papaparse';
import { db } from '@/lib/db';
import { createSession, destroySession, requireUser } from '@/lib/auth';
import { ENTITIES, HARI } from '@/lib/config';

/* ---------- helper (tidak diekspor) ---------- */

function go(path, type, text) {
  const sep = path.includes('?') ? '&' : '?';
  redirect(`${path}${sep}${type}=${encodeURIComponent(text)}`);
}

// Hanya izinkan path internal agar tidak menjadi open redirect.
function safe(p, fallback) {
  return typeof p === 'string' && p.startsWith('/') && !p.startsWith('//') ? p : fallback;
}

const UNIQUE_MSG = {
  uq_siswa_nis: 'NIS sudah dipakai siswa lain.',
  uq_guru_nip: 'NIP sudah dipakai guru lain.',
  uq_guru_email: 'Email sudah dipakai guru lain.',
  uq_mapel_kode: 'Kode mata pelajaran sudah dipakai.',
  uq_kelas_tahun: 'Nama kelas sudah ada pada tahun ajaran tersebut.',
  uq_nilai_periode: 'Nilai siswa untuk mapel, semester, dan tahun ajaran ini sudah ada.',
};

function dbMessage(e) {
  if (e.code === '23505') {
    const hit = Object.keys(UNIQUE_MSG).find((k) => e.message.includes(k));
    return hit ? UNIQUE_MSG[hit] : 'Data duplikat: nilai unik tersebut sudah ada.';
  }
  if (e.code === '23503') return 'Data tidak dapat diproses karena masih berkaitan dengan data lain (foreign key).';
  if (e.code === '23514') return 'Data tidak memenuhi aturan validasi basis data.';
  return 'Kesalahan basis data: ' + e.message;
}

const str = (fd, k) => String(fd.get(k) ?? '').trim();
const validDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));
const hhmmss = (t) => (/^\d{2}:\d{2}$/.test(t) ? `${t}:00` : t);
const hm = (t) => t.slice(0, 5);

/* ---------- autentikasi ---------- */

export async function login(formData) {
  const username = str(formData, 'username').toLowerCase();
  const password = String(formData.get('password') ?? '');
  if (!username || !password) go('/login', 'err', 'Username dan kata sandi wajib diisi.');

  const { data, error } = await db().from('users').select('*').eq('username', username).maybeSingle();
  if (error) go('/login', 'err', 'Tidak dapat terhubung ke basis data. Periksa konfigurasi Supabase.');
  // Pesan sama untuk username salah maupun kata sandi salah.
  const ok = data ? await bcrypt.compare(password, data.password_hash) : false;
  if (!ok) go('/login', 'err', 'Username atau kata sandi salah.');

  await createSession(data);
  redirect('/');
}

export async function logout() {
  await destroySession();
  redirect('/login');
}

/* ---------- Fitur 2: data master + validasi ---------- */

export async function saveEntity(entity, formData) {
  const cfg = ENTITIES[entity];
  if (!cfg) redirect('/');
  await requireUser(cfg.edit);

  const id = str(formData, 'id');
  const base = `/master/${entity}` + (id ? `?edit=${encodeURIComponent(id)}` : '');
  const row = {};

  for (const f of cfg.fields) {
    let v = str(formData, f.name);
    if (!v) {
      if (f.required) go(base, 'err', `${f.label} wajib diisi.`);
      row[f.name] = null;
      continue;
    }
    if (f.type === 'number') {
      v = Number(v);
      if (!Number.isFinite(v) || (f.min != null && v < f.min) || (f.max != null && v > f.max)) {
        go(base, 'err', `${f.label} harus berupa angka ${f.min ?? ''}–${f.max ?? ''}.`);
      }
    }
    if (f.type === 'date' && !validDate(v)) go(base, 'err', `${f.label} tidak valid.`);
    if (f.pattern && !new RegExp(f.pattern).test(String(v))) go(base, 'err', f.patternMsg || `${f.label} tidak valid.`);
    row[f.name] = v;
  }

  const q = id ? db().from(cfg.table).update(row).eq(cfg.pk, id) : db().from(cfg.table).insert(row);
  const { error } = await q;
  if (error) go(base, 'err', dbMessage(error));
  go(`/master/${entity}`, 'msg', id ? 'Perubahan data disimpan.' : 'Data baru ditambahkan.');
}

export async function deleteEntity(entity, formData) {
  const cfg = ENTITIES[entity];
  if (!cfg) redirect('/');
  await requireUser(cfg.edit);
  const { error } = await db().from(cfg.table).delete().eq(cfg.pk, str(formData, 'id'));
  if (error) {
    go(`/master/${entity}`, 'err',
      error.code === '23503'
        ? 'Data tidak dapat dihapus karena masih direferensikan tabel lain (foreign key).'
        : dbMessage(error));
  }
  go(`/master/${entity}`, 'msg', 'Data dihapus.');
}

export async function importSiswa(formData) {
  await requireUser(['operator']);
  const base = '/master/siswa';
  const file = formData.get('file');
  if (!file || typeof file === 'string' || file.size === 0) go(base, 'err', 'Pilih file CSV terlebih dahulu.');
  if (file.size > 1_000_000) go(base, 'err', 'Ukuran file maksimal 1 MB.');

  const parsed = Papa.parse((await file.text()).replace(/^\uFEFF/, ''), {
    header: true, skipEmptyLines: true, transformHeader: (h) => h.trim().toLowerCase(),
  });
  const need = ['nis', 'nama_siswa', 'jenis_kelamin', 'tanggal_lahir', 'alamat', 'nama_kelas'];
  const missing = need.filter((h) => !parsed.meta.fields?.includes(h));
  if (missing.length) go(base, 'err', `Kolom CSV belum lengkap. Kolom yang hilang: ${missing.join(', ')}.`);
  if (parsed.data.length > 500) go(base, 'err', 'Maksimal 500 baris per impor.');

  const kelas = (await db().from('kelas').select('id_kelas,nama_kelas,tahun_ajaran').order('tahun_ajaran')).data || [];
  const kelasMap = new Map(kelas.map((k) => [k.nama_kelas.toLowerCase(), k.id_kelas])); // tahun terbaru menimpa
  const taken = new Set(((await db().from('siswa').select('nis')).data || []).map((r) => r.nis));

  const ok = [];
  const bad = [];
  parsed.data.forEach((r, i) => {
    const line = i + 2;
    const nis = (r.nis || '').trim();
    const jk = (r.jenis_kelamin || '').trim().toUpperCase();
    const tgl = (r.tanggal_lahir || '').trim();
    const kid = kelasMap.get((r.nama_kelas || '').trim().toLowerCase());
    let why = null;
    if (!nis || !(r.nama_siswa || '').trim() || !(r.alamat || '').trim()) why = 'NIS, nama, dan alamat wajib diisi';
    else if (!['L', 'P'].includes(jk)) why = 'jenis kelamin harus L atau P';
    else if (!validDate(tgl)) why = 'tanggal lahir harus berformat YYYY-MM-DD';
    else if (!kid) why = `kelas "${r.nama_kelas}" tidak ditemukan`;
    else if (taken.has(nis)) why = `NIS ${nis} sudah terdaftar`;
    if (why) { bad.push(`baris ${line}: ${why}`); return; }
    taken.add(nis);
    ok.push({ nis, nama_siswa: r.nama_siswa.trim(), jenis_kelamin: jk, tanggal_lahir: tgl, alamat: r.alamat.trim(), id_kelas: kid });
  });

  if (ok.length) {
    const { error } = await db().from('siswa').insert(ok);
    if (error) go(base, 'err', dbMessage(error));
  }
  const detail = bad.length ? ` Ditolak ${bad.length}: ${bad.slice(0, 3).join('; ')}${bad.length > 3 ? '; ...' : ''}.` : '';
  go(base, bad.length && !ok.length ? 'err' : 'msg', `Impor selesai: ${ok.length} siswa ditambahkan.${detail}`);
}

/* ---------- Fitur 3: jadwal + deteksi bentrok ---------- */

export async function saveJadwal(formData) {
  await requireUser(['kurikulum']);
  const base = '/jadwal';
  const row = {
    id_kelas: Number(str(formData, 'id_kelas')),
    id_guru: Number(str(formData, 'id_guru')),
    id_mapel: Number(str(formData, 'id_mapel')),
    hari: str(formData, 'hari'),
    jam_mulai: hhmmss(str(formData, 'jam_mulai')),
    jam_selesai: hhmmss(str(formData, 'jam_selesai')),
    ruang: str(formData, 'ruang'),
  };
  if (!row.id_kelas || !row.id_guru || !row.id_mapel || !row.ruang) go(base, 'err', 'Kelas, mapel, guru, dan ruang wajib diisi.');
  if (!HARI.includes(row.hari)) go(base, 'err', 'Hari tidak valid.');
  if (!/^\d{2}:\d{2}:\d{2}$/.test(row.jam_mulai) || !/^\d{2}:\d{2}:\d{2}$/.test(row.jam_selesai)) go(base, 'err', 'Format jam tidak valid.');
  if (row.jam_selesai <= row.jam_mulai) go(base, 'err', 'Jam selesai harus lebih besar dari jam mulai.');

  const { data: same, error: e1 } = await db()
    .from('jadwal')
    .select('id_kelas,id_guru,ruang,jam_mulai,jam_selesai,kelas(nama_kelas),guru(nama_guru)')
    .eq('hari', row.hari);
  if (e1) go(base, 'err', dbMessage(e1));

  // Dua rentang waktu bentrok jika mulai < selesai lawan dan selesai > mulai lawan.
  const clashes = [];
  for (const j of same) {
    if (!(row.jam_mulai < j.jam_selesai && row.jam_selesai > j.jam_mulai)) continue;
    const when = `${row.hari} ${hm(j.jam_mulai)}–${hm(j.jam_selesai)}`;
    if (j.id_guru === row.id_guru) clashes.push(`Bentrok guru: ${j.guru.nama_guru} sudah mengajar ${j.kelas.nama_kelas} pada ${when}.`);
    if (j.id_kelas === row.id_kelas) clashes.push(`Bentrok kelas: ${j.kelas.nama_kelas} sudah memiliki pelajaran pada ${when}.`);
    if (j.ruang.toLowerCase() === row.ruang.toLowerCase()) clashes.push(`Bentrok ruang: ${j.ruang} sudah dipakai ${j.kelas.nama_kelas} pada ${when}.`);
  }
  if (clashes.length) go(base, 'err', [...new Set(clashes)].join(' '));

  const { error } = await db().from('jadwal').insert(row);
  if (error) go(base, 'err', dbMessage(error));
  go(base, 'msg', 'Jadwal ditambahkan tanpa bentrok.');
}

export async function deleteJadwal(formData) {
  await requireUser(['kurikulum']);
  const { error } = await db().from('jadwal').delete().eq('id_jadwal', str(formData, 'id'));
  if (error) go('/jadwal', 'err', dbMessage(error));
  go('/jadwal', 'msg', 'Jadwal dihapus.');
}

/* ---------- Fitur 4: input nilai + alur verifikasi ---------- */

function periode(formData) {
  const id_kelas = Number(str(formData, 'id_kelas'));
  const id_mapel = Number(str(formData, 'id_mapel'));
  const semester = str(formData, 'semester');
  const tahun = str(formData, 'tahun');
  const back = `/nilai?kelas=${id_kelas}&mapel=${id_mapel}&semester=${encodeURIComponent(semester)}&tahun=${encodeURIComponent(tahun)}`;
  if (!id_kelas || !id_mapel || !['Ganjil', 'Genap'].includes(semester) || !/^\d{4}\/\d{4}$/.test(tahun)) {
    go('/nilai', 'err', 'Pilih kelas, mata pelajaran, semester, dan tahun ajaran yang valid.');
  }
  return { id_kelas, id_mapel, semester, tahun, back };
}

export async function saveNilai(formData) {
  const user = await requireUser(['guru']);
  const { id_kelas, id_mapel, semester, tahun, back } = periode(formData);

  const { data: boleh } = await db().from('jadwal').select('id_jadwal')
    .eq('id_guru', user.gid ?? -1).eq('id_kelas', id_kelas).eq('id_mapel', id_mapel).limit(1);
  if (!boleh?.length) go(back, 'err', 'Anda tidak mengampu mata pelajaran ini pada kelas tersebut.');

  const siswa = (await db().from('siswa').select('id_siswa,nama_siswa').eq('id_kelas', id_kelas)).data || [];
  const ids = siswa.map((s) => s.id_siswa);
  const exist = ids.length
    ? (await db().from('nilai').select('id_siswa,status_verifikasi').in('id_siswa', ids)
        .eq('id_mapel', id_mapel).eq('semester', semester).eq('tahun_ajaran', tahun)).data || []
    : [];
  const status = new Map(exist.map((e) => [e.id_siswa, e.status_verifikasi]));

  const rows = [];
  const errors = [];
  for (const s of siswa) {
    const raw = ['t', 'u', 'a'].map((p) => str(formData, `${p}_${s.id_siswa}`).replace(',', '.'));
    if (raw.every((v) => v === '')) continue;
    if (status.has(s.id_siswa) && status.get(s.id_siswa) !== 'draft') continue; // terkunci setelah diverifikasi
    if (raw.some((v) => v === '')) { errors.push(`${s.nama_siswa}: nilai tugas, UTS, dan UAS harus terisi semua`); continue; }
    const [t, u, a] = raw.map(Number);
    if ([t, u, a].some((v) => !Number.isFinite(v) || v < 0 || v > 100)) { errors.push(`${s.nama_siswa}: nilai harus 0–100`); continue; }
    rows.push({
      id_siswa: s.id_siswa, id_mapel, semester, tahun_ajaran: tahun,
      nilai_tugas: Math.round(t * 100) / 100, nilai_uts: Math.round(u * 100) / 100, nilai_uas: Math.round(a * 100) / 100,
      status_verifikasi: 'draft', diinput_oleh: user.uid,
    });
  }
  if (errors.length) go(back, 'err', `Tidak ada data yang disimpan. ${errors.slice(0, 3).join('; ')}.`);
  if (!rows.length) go(back, 'msg', 'Tidak ada perubahan untuk disimpan.');

  const { error } = await db().from('nilai').upsert(rows, { onConflict: 'id_siswa,id_mapel,semester,tahun_ajaran' });
  if (error) go(back, 'err', dbMessage(error));
  go(back, 'msg', `${rows.length} nilai disimpan sebagai draft.`);
}

export async function nilaiTransition(formData) {
  const user = await requireUser(['wali_kelas', 'operator']);
  const { id_kelas, id_mapel, semester, tahun, back } = periode(formData);
  const act = str(formData, 'act');

  const kelas = (await db().from('kelas').select('id_kelas,id_wali_kelas').eq('id_kelas', id_kelas).maybeSingle()).data;
  if (!kelas) go(back, 'err', 'Kelas tidak ditemukan.');
  const siswa = (await db().from('siswa').select('id_siswa,nama_siswa').eq('id_kelas', id_kelas)).data || [];
  const ids = siswa.map((s) => s.id_siswa);
  if (!ids.length) go(back, 'err', 'Kelas ini belum memiliki siswa.');

  const setStatus = async (to, from) => {
    const { data, error } = await db().from('nilai').update({ status_verifikasi: to })
      .in('id_siswa', ids).eq('id_mapel', id_mapel).eq('semester', semester).eq('tahun_ajaran', tahun)
      .in('status_verifikasi', from).select('id_nilai');
    if (error) go(back, 'err', dbMessage(error));
    return data.length;
  };

  const isWali = user.role === 'wali_kelas' && kelas.id_wali_kelas === user.gid;

  if (act === 'verify') {
    if (!isWali) go(back, 'err', 'Hanya wali kelas dari kelas ini yang dapat memverifikasi nilai.');
    const have = new Set(((await db().from('nilai').select('id_siswa').in('id_siswa', ids)
      .eq('id_mapel', id_mapel).eq('semester', semester).eq('tahun_ajaran', tahun)).data || []).map((r) => r.id_siswa));
    const kosong = siswa.filter((s) => !have.has(s.id_siswa));
    if (kosong.length) {
      go(back, 'err', `Nilai belum lengkap: ${kosong.length} siswa belum memiliki nilai (${kosong.slice(0, 3).map((s) => s.nama_siswa).join(', ')}${kosong.length > 3 ? ', ...' : ''}).`);
    }
    const n = await setStatus('verified', ['draft']);
    go(back, n ? 'msg' : 'err', n ? `${n} nilai diverifikasi.` : 'Tidak ada nilai berstatus draft untuk diverifikasi.');
  }

  if (act === 'validate') {
    if (user.role !== 'operator') go(back, 'err', 'Hanya operator yang dapat memvalidasi nilai.');
    const n = await setStatus('validated', ['verified']);
    go(back, n ? 'msg' : 'err', n ? `${n} nilai divalidasi dan dikunci.` : 'Tidak ada nilai terverifikasi untuk divalidasi.');
  }

  if (act === 'reject') {
    if (user.role === 'wali_kelas' && !isWali) go(back, 'err', 'Anda bukan wali kelas dari kelas ini.');
    const from = user.role === 'operator' ? ['verified', 'validated'] : ['verified'];
    const n = await setStatus('draft', from);
    go(back, n ? 'msg' : 'err', n ? `${n} nilai dikembalikan ke draft untuk diperbaiki guru.` : 'Tidak ada nilai yang dapat dikembalikan.');
  }

  go(back, 'err', 'Aksi tidak dikenal.');
}
