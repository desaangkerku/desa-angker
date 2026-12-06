// Penyimpanan Kartu Arwah.
// - Kalau VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY diisi (.env.local), data disimpan di Supabase
//   dan semua perubahan poin dijalankan di server (lihat supabase/schema.sql).
// - Kalau belum diisi, aplikasi berjalan di "mode lokal": data hanya di browser ini (untuk uji coba).
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { POIN, hariIni, kemarin } from './hantu';
import type { KartuArwah } from './types';

const URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const MODE: 'supabase' | 'lokal' = URL && KEY ? 'supabase' : 'lokal';

export const supabase: SupabaseClient | null =
  MODE === 'supabase' ? createClient(URL!, KEY!, { auth: { storageKey: 'desa-angker-arwah' } }) : null;

/** Client terpisah untuk halaman Juru Kunci, supaya login admin tidak menimpa sesi arwah di browser yang sama. */
export const supabaseAdmin = (): SupabaseClient | null =>
  MODE === 'supabase' ? createClient(URL!, KEY!, { auth: { storageKey: 'desa-angker-juru-kunci' } }) : null;

export interface Statistik {
  total: number;
  blok: Record<string, number>;
  blok_minggu_ini: Record<string, number>;
  pasukan: Record<string, number>;
}

/** Pesan kesalahan dari server → kalimat untuk pengunjung. */
const PESAN: Record<string, string> = {
  SUDAH_PUNYA_KARTU: 'Perangkat ini sudah punya Kartu Arwah.',
  USERNAME_DIPAKAI: 'Username ini sudah terdaftar. Kalau itu akunmu, DM Juru Kunci di Instagram.',
  SUDAH_CHECKIN: 'Kamu sudah check-in malam ini. Datang lagi besok.',
  POIN_KURANG: 'Poin Seram belum cukup untuk memilih wujud.',
  WUJUD_SUDAH_DIPILIH: 'Wujudmu sudah dipilih dan tidak bisa diganti.',
  KARTU_DITOLAK: 'Kartu ini ditolak Juru Kunci. DM kami di Instagram kalau ini keliru.',
  LINK_TIDAK_BERLAKU: 'Link ini sudah dipakai atau kedaluwarsa. Balas MASUK lagi di DM Instagram untuk link baru.',
  BELUM_TERVERIFIKASI: 'Status bisa dipasang setelah kartumu terverifikasi.',
  STATUS_KEPANJANGAN: 'Status maksimal 140 huruf.',
  STATUS_LINK: 'Status tidak boleh berisi link.',
  STATUS_TERLALU_CEPAT: 'Tunggu 10 detik sebelum mengganti status lagi.',
  LEWAT_DM: 'Kartu Arwah sekarang dibuat lewat DM Instagram. Muat ulang halaman ini lalu ikuti langkahnya.',
  BELUM_PUNYA_KARTU: 'Bikin Kartu Arwah dulu.',
  OBROLAN_BELUM_TERVERIFIKASI: 'Kamu bisa ikut ngobrol setelah kartumu terverifikasi.',
  DIBISUKAN: 'Kamu lagi dibisukan Juru Kunci, belum bisa ngobrol dulu.',
  OBROLAN_KOSONG: 'Pesannya masih kosong.',
  OBROLAN_KEPANJANGAN: 'Pesan maksimal 150 huruf.',
  OBROLAN_LINK: 'Pesan tidak boleh berisi link.',
  OBROLAN_TERLALU_CEPAT: 'Pelan-pelan, tunggu 3 detik ya.',
  ENERGI_BELUM_TERVERIFIKASI: 'Bola energi bisa diambil setelah kartumu terverifikasi.',
  BOLA_SUDAH_DIAMBIL: 'Bola ini sudah kamu ambil.',
  BOLA_HILANG: 'Bolanya keburu menguap. Cari bola yang baru!',
  ENERGI_HABIS: 'Jatah 15 bola energi hari ini sudah habis. Besok lagi ya!',
};

export class DesaError extends Error {}

const ubahPesan = (raw: string) => {
  const kode = Object.keys(PESAN).find(k => raw.includes(k));
  if (kode) return new DesaError(PESAN[kode]);
  if (/username_check/.test(raw)) return new DesaError('Username Instagram hanya boleh huruf, angka, titik, dan garis bawah.');
  if (/anonymous/i.test(raw)) return new DesaError('Login anonim belum diaktifkan di Supabase. Hubungi Juru Kunci.');
  return new DesaError('Desa sedang berkabut, coba lagi sebentar lagi.');
};

interface Row {
  id: string; nomor: string; username: string; nama_arwah: string; blok: string; dibuat: string;
  poin: number; wujud: string | null; checkin_terakhir: string | null; beruntun: number;
  terverifikasi: boolean; ditolak: boolean; status?: string | null; rumah?: number | null;
}
const dariRow = (r: Row): KartuArwah => ({
  id: r.id, nomor: r.nomor, username: r.username, namaArwah: r.nama_arwah, blok: r.blok, dibuat: r.dibuat.slice(0, 10),
  poin: r.poin, wujud: r.wujud, checkinTerakhir: r.checkin_terakhir, beruntun: r.beruntun,
  terverifikasi: r.terverifikasi, ditolak: r.ditolak, status: r.status ?? null, rumah: r.rumah ?? null,
});

async function pastikanLogin() {
  const { data } = await supabase!.auth.getSession();
  if (data.session) return data.session.user.id;
  const { data: d, error } = await supabase!.auth.signInAnonymously();
  if (error || !d.user) throw ubahPesan(error?.message ?? 'anonymous');
  return d.user.id;
}

async function rpc(fn: string, args?: Record<string, unknown>): Promise<KartuArwah> {
  await pastikanLogin();
  const { data, error } = await supabase!.rpc(fn, args);
  if (error) throw ubahPesan(error.message);
  return dariRow(data as Row);
}

// ---------- Mode lokal ----------
const KARTU_KEY = 'desa-angker:kartu';
const lokalBaca = (): KartuArwah | null => {
  try {
    const raw = JSON.parse(localStorage.getItem(KARTU_KEY) ?? 'null');
    if (!raw) return null;
    return { poin: POIN.bikinKartu, wujud: null, checkinTerakhir: null, beruntun: 0, terverifikasi: false, ditolak: false, ...raw };
  } catch {
    return null;
  }
};
const lokalSimpan = (k: KartuArwah) => {
  localStorage.setItem(KARTU_KEY, JSON.stringify(k));
  return k;
};

// ---------- API yang dipakai aplikasi ----------
export async function ambilKartu(): Promise<KartuArwah | null> {
  if (MODE === 'lokal') return lokalBaca();
  const { data: s } = await supabase!.auth.getSession();
  if (!s.session) return null; // belum pernah daftar di perangkat ini
  const { data, error } = await supabase!.from('arwah').select('*').eq('user_id', s.session.user.id).maybeSingle();
  if (error) throw ubahPesan(error.message);
  return data ? dariRow(data as Row) : null;
}

export async function buatKartu(username: string, namaArwah: string, blok: string, day: number): Promise<KartuArwah> {
  if (MODE === 'supabase') return rpc('buat_kartu', { p_username: username, p_nama: namaArwah, p_blok: blok });
  if (lokalBaca()) throw ubahPesan('SUDAH_PUNYA_KARTU');
  return lokalSimpan({
    nomor: `DA-${String(day).padStart(3, '0')}-${Math.floor(1000 + Math.random() * 9000)}`,
    username, namaArwah, blok, dibuat: hariIni(),
    poin: POIN.bikinKartu, wujud: null, checkinTerakhir: null, beruntun: 0, terverifikasi: false, ditolak: false,
  });
}

export async function checkin(): Promise<KartuArwah> {
  if (MODE === 'supabase') return rpc('checkin');
  const k = lokalBaca();
  if (!k) throw ubahPesan('BELUM_PUNYA_KARTU');
  if (k.checkinTerakhir === hariIni()) throw ubahPesan('SUDAH_CHECKIN');
  k.beruntun = k.checkinTerakhir === kemarin() ? k.beruntun + 1 : 1;
  k.checkinTerakhir = hariIni();
  k.poin += k.wujud === 'pocong' ? POIN.checkinPocong : POIN.checkin;
  return lokalSimpan(k);
}

export async function pilihWujud(wujud: string): Promise<KartuArwah> {
  if (MODE === 'supabase') return rpc('pilih_wujud', { p_wujud: wujud });
  const k = lokalBaca();
  if (!k) throw ubahPesan('BELUM_PUNYA_KARTU');
  if (k.wujud) throw ubahPesan('WUJUD_SUDAH_DIPILIH');
  k.wujud = wujud;
  return lokalSimpan(k);
}

/** Link pribadi dari DM Instagram (#undang=kode). `ada` = kartu terverifikasinya sudah ada, tinggal dipindah ke sini. */
export interface Undangan { username: string; ada: boolean }
export async function lihatUndangan(kode: string): Promise<Undangan | null> {
  if (MODE === 'lokal') return null;
  const { data, error } = await supabase!.rpc('lihat_undangan', { p_kode: kode });
  if (error) throw ubahPesan(error.message);
  return data as Undangan | null;
}
export const pakaiUndangan = (kode: string, namaArwah?: string, blok?: string) =>
  rpc('pakai_undangan', { p_kode: kode, p_nama: namaArwah ?? null, p_blok: blok ?? null });

/** Satu penghuni di peta. Tidak pernah berisi username. */
export interface BarisPenghuni { id: string; nama: string; wujud: string | null; tingkat: 1 | 2 | 3 | 4; status: string | null; online: boolean }
/** Semua penghuni untuk peta; sekaligus menandai pemanggil sedang online. Null kalau gagal. */
export async function daftarPenghuni(): Promise<BarisPenghuni[] | null> {
  if (MODE === 'lokal') return [];
  const { data, error } = await supabase!.rpc('penghuni_desa');
  return error ? null : (data as BarisPenghuni[]);
}

/** Identitas untuk sesama pemilik kartu. `username` null kalau kartu yang melihat belum terverifikasi. */
export interface Identitas { nama: string; wujud: string | null; tingkat: 1 | 2 | 3 | 4; blok: string; dibuat: string; status: string | null; username: string | null }
export async function lihatArwah(id: string): Promise<Identitas | null> {
  const { data, error } = await supabase!.rpc('lihat_arwah', { p_id: id });
  if (error) throw ubahPesan(error.message);
  return data as Identitas | null;
}

/** Teks kosong menghapus status. */
export async function ubahStatus(teks: string): Promise<KartuArwah> {
  if (MODE === 'supabase') return rpc('ubah_status', { p_teks: teks });
  const k = lokalBaca();
  if (!k) throw ubahPesan('BELUM_PUNYA_KARTU');
  return lokalSimpan({ ...k, status: teks.replace(/\s+/g, ' ').trim().slice(0, 140) || null });
}

/** Satu pesan obrolan desa. `arwah` = id kartu pengirim. */
export interface Pesan { id: number; arwah: string; nama: string; wujud: string | null; teks: string; dibuat: string; tokoh?: string | null }
let obrolanLokal: Pesan[] = [];
/** 50 pesan terakhir dalam 24 jam, urut lama ke baru. Null kalau gagal. */
export async function bacaObrolan(): Promise<Pesan[] | null> {
  if (MODE === 'lokal') return obrolanLokal.filter(p => Date.now() - Date.parse(p.dibuat) < 86_400_000);
  const { data, error } = await supabase!.rpc('baca_obrolan');
  return error ? null : (data as Pesan[]);
}
export async function kirimObrolan(teks: string): Promise<Pesan> {
  if (MODE === 'supabase') {
    await pastikanLogin();
    const { data, error } = await supabase!.rpc('kirim_obrolan', { p_teks: teks });
    if (error) throw ubahPesan(error.message);
    return data as Pesan;
  }
  const k = lokalBaca();
  if (!k) throw ubahPesan('BELUM_PUNYA_KARTU');
  const bersih = teks.replace(/\s+/g, ' ').trim();
  if (!bersih) throw ubahPesan('OBROLAN_KOSONG');
  if ([...bersih].length > 150) throw ubahPesan('OBROLAN_KEPANJANGAN');
  const p: Pesan = { id: (obrolanLokal.at(-1)?.id ?? 0) + 1, arwah: k.id ?? 'lokal', nama: k.namaArwah, wujud: k.wujud, teks: bersih, dibuat: new Date().toISOString() };
  obrolanLokal = [...obrolanLokal, p].slice(-50);
  return p;
}
/** Pesan yang memanggil Ocong ("ocong", "@ocong", "Ocong!"); kata seperti "kocongan" tidak dihitung. */
export const memanggilOcong = (teks: string) => /(^|[^a-z])ocong/i.test(teks);
const CADANGAN_OCONG = ['Iya {nama}? Saya lagi lompat-lompat keliling desa nih.', 'Halo {nama}! Makin serem, makin aman ya.', 'Sebentar {nama}, Mbah Kunci nyari sendal lagi. Padahal dipakai.'];
/** Meminta Ocong menjawab pesan `id`. Null kalau Ocong diam (sibuk, sudah dijawab, atau gagal). */
export async function panggilOcong(id: number): Promise<Pesan | null> {
  if (MODE === 'lokal') {
    const asal = obrolanLokal.find(p => p.id === id);
    if (!asal) return null;
    await new Promise(r => setTimeout(r, 1200));
    const p: Pesan = { id: (obrolanLokal.at(-1)?.id ?? 0) + 1, arwah: 'ocong', nama: 'Ocong', wujud: 'pocong', tokoh: 'ocong',
      teks: CADANGAN_OCONG[id % CADANGAN_OCONG.length].replace('{nama}', asal.nama), dibuat: new Date().toISOString() };
    obrolanLokal = [...obrolanLokal, p].slice(-50);
    return p;
  }
  const { data, error } = await supabase!.functions.invoke('ocong', { body: { id } });
  return error ? null : ((data as { pesan: Pesan | null })?.pesan ?? null);
}

/** Menghapus pesan sendiri (atau pesan siapa pun untuk Juru Kunci). */
export async function hapusObrolan(id: number) {
  if (MODE === 'lokal') { obrolanLokal = obrolanLokal.filter(p => p.id !== id); return; }
  const { error } = await supabase!.rpc('hapus_obrolan', { p_id: id });
  if (error) throw ubahPesan(error.message);
}

export async function hapusKartuLokal() {
  localStorage.removeItem(KARTU_KEY);
}

/** Angka langsung dari database. Null di mode lokal (pakai angka manual di desa.json). */
export async function ambilStatistik(): Promise<Statistik | null> {
  if (MODE === 'lokal') return null;
  const { data, error } = await supabase!.rpc('statistik');
  if (error) return null;
  return data as Statistik;
}

// ---------- Rumah ghaib warga ----------
/** Satu rumah ghaib di peta: milik satu Kartu Arwah terverifikasi. Tidak berisi username. */
export interface BarisRumah { id: string; nama: string; blok: string; nomor: number; wujud: string | null }
/** Semua rumah warga. Null kalau gagal. Mode lokal: rumah kartu di perangkat ini saja (nomor 1). */
export async function daftarRumah(): Promise<BarisRumah[] | null> {
  if (MODE === 'lokal') {
    const k = lokalBaca();
    return k ? [{ id: 'lokal', nama: k.namaArwah, blok: k.blok, nomor: 1, wujud: k.wujud }] : [];
  }
  const { data, error } = await supabase!.rpc('rumah_desa');
  return error ? null : (data as BarisRumah[]);
}

// ---------- Bola energi ----------
export const ENERGI = { bola: 8, menit: 15, jatah: 15 } as const;
export const giliranKini = (ms = Date.now()) => Math.floor(ms / 1000 / 60 / ENERGI.menit);
export interface HasilEnergi { jumlah: number; poin: number; sisa: number }
export interface EnergiSaya { giliran: number; diambil: { giliran: number; bola: number }[]; sisa: number }

const ENERGI_KEY = 'desa-angker:energi';
const lokalEnergi = (): { hari: string; diambil: string[] } => {
  try {
    const e = JSON.parse(localStorage.getItem(ENERGI_KEY) ?? 'null');
    if (e?.hari === hariIni()) return e;
  } catch { /* data rusak: mulai baru */ }
  return { hari: hariIni(), diambil: [] };
};
/** Isi bola diundi seperti di server: 15% kutukan (-2..-8), 55% kecil, 25% sedang, 5% emas (+20..+30). */
export function undiEnergi(acak = Math.random, lagi = Math.random) {
  const a = acak();
  if (a < 0.15) return -(2 + Math.floor(lagi() * 7));
  if (a < 0.7) return 1 + Math.floor(lagi() * 5);
  if (a < 0.95) return 6 + Math.floor(lagi() * 7);
  return 20 + Math.floor(lagi() * 11);
}

export async function energiSaya(): Promise<EnergiSaya | null> {
  if (MODE === 'lokal') {
    const e = lokalEnergi();
    return { giliran: giliranKini(), diambil: e.diambil.map(x => { const [g, b] = x.split(':').map(Number); return { giliran: g, bola: b }; }), sisa: ENERGI.jatah - e.diambil.length };
  }
  const { data: s } = await supabase!.auth.getSession();
  if (!s.session) return null;
  const { data, error } = await supabase!.rpc('energi_saya');
  return error ? null : (data as EnergiSaya | null);
}

export async function ambilEnergi(giliran: number, bola: number): Promise<HasilEnergi> {
  if (MODE === 'supabase') {
    await pastikanLogin();
    const { data, error } = await supabase!.rpc('ambil_energi', { p_giliran: giliran, p_bola: bola });
    if (error) throw ubahPesan(error.message);
    return data as HasilEnergi;
  }
  const k = lokalBaca();
  if (!k) throw ubahPesan('BELUM_PUNYA_KARTU');
  const e = lokalEnergi(), kunci = `${giliran}:${bola}`;
  if (Math.abs(giliran - giliranKini()) > 1) throw ubahPesan('BOLA_HILANG');
  if (e.diambil.includes(kunci)) throw ubahPesan('BOLA_SUDAH_DIAMBIL');
  if (e.diambil.length >= ENERGI.jatah) throw ubahPesan('ENERGI_HABIS');
  const lama = k.poin;
  k.poin = Math.max(0, k.poin + undiEnergi());
  lokalSimpan(k);
  e.diambil.push(kunci);
  localStorage.setItem(ENERGI_KEY, JSON.stringify(e));
  return { jumlah: k.poin - lama, poin: k.poin, sisa: ENERGI.jatah - e.diambil.length };
}
