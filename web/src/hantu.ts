import type { KartuArwah } from './types';

export type HantuId = 'pocong' | 'kuntilanak' | 'tuyul' | 'genderuwo' | 'jelangkung' | 'banaspati';

export interface Hantu {
  id: HantuId;
  nama: string;
  kemampuan: string;
  peran: string;
  /** warna arwah di peta + badge */
  warna: string;
}

export const HANTU: Hantu[] = [
  { id: 'pocong', nama: 'Pocong', kemampuan: 'Patroli lompat', peran: 'Check-in harian dapat +25 poin, bukan +20.', warna: '#eef0ea' },
  { id: 'kuntilanak', nama: 'Kuntilanak', kemampuan: 'Tawa dari pohon', peran: 'Bikin spot pohon makin angker saat Malam Jumat.', warna: '#f2a7c6' },
  { id: 'tuyul', nama: 'Tuyul', kemampuan: 'Nyolong', peran: 'Mencuri alat proyek developer.', warna: '#9fd8ff' },
  { id: 'genderuwo', nama: 'Genderuwo', kemampuan: 'Badan besar', peran: 'Menjaga gerbang dari tamu tak diundang.', warna: '#c49a6c' },
  { id: 'jelangkung', nama: 'Jelangkung', kemampuan: 'Datang tak dijemput', peran: 'Bonus poin dari mengajak teman (segera).', warna: '#d8c46a' },
  { id: 'banaspati', nama: 'Banaspati', kemampuan: 'Bola api', peran: 'Menyalakan lentera dan obor desa.', warna: '#ff9a5a' },
];

export const hantuById = (id: string | null | undefined) => HANTU.find(h => h.id === id) ?? null;

export const POIN = {
  checkin: 20,
  checkinPocong: 25,
  bikinKartu: 20,
  /** bonus tag akun desa di Story, sekali sehari; sama dengan bawaan POIN_STORY di bot Instagram */
  story: 15,
};

/** Bikin kartu + check-in: Level 2 di hari pertama, pilih wujud di hari ketiga. Angka wajib sama dengan supabase/schema.sql. */
export const AMBANG = {
  penasaran: 40,
  pilihWujud: 80,
  senior: 300,
};

/** Ganti wujud setelah punya wujud: bayar poin, sisa poin tetap minimal AMBANG.pilihWujud, dan ada jeda (sama dengan pilih_wujud di server). */
export const GANTI_WUJUD = { biaya: 25, jedaHari: 7 } as const;

export interface Level {
  nomor: 1 | 2 | 3 | 4;
  nama: string;
  /** poin minimal untuk level berikutnya, null kalau sudah tertinggi */
  berikutnya: number | null;
  dari: number;
}

export function levelOf(k: KartuArwah): Level {
  const p = k.poin;
  const wujud = hantuById(k.wujud);
  if (p >= AMBANG.senior && wujud) return { nomor: 4, nama: `${wujud.nama} Senior`, berikutnya: null, dari: AMBANG.senior };
  if (p >= AMBANG.pilihWujud) {
    return { nomor: 3, nama: wujud ? wujud.nama : 'Siap memilih wujud', berikutnya: AMBANG.senior, dari: AMBANG.pilihWujud };
  }
  if (p >= AMBANG.penasaran) return { nomor: 2, nama: 'Arwah Penasaran', berikutnya: AMBANG.pilihWujud, dari: AMBANG.penasaran };
  return { nomor: 1, nama: 'Arwah Baru', berikutnya: AMBANG.penasaran, dari: 0 };
}

/** Tanggal WIB YYYY-MM-DD, sama dengan server (hari_ini_wib), supaya check-in reset tengah malam WIB. */
const fmtWib = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit' });
export function hariIni(d = new Date()) {
  return fmtWib.format(d);
}

export function kemarin() {
  return hariIni(new Date(Date.now() - 86_400_000));
}
