export type SpotTipe = 'gerbang' | 'spanduk' | 'rumah' | 'lentera' | 'beringin' | 'sumur' | 'makam';

export interface Spot {
  id: string;
  nama: string;
  /** 0 = sudah ada sebelum Day 1 */
  day: number;
  usulan: string;
  tipe: SpotTipe;
  x: number;
  z: number;
  blok: string;
}

export interface Blok {
  id: string;
  nama: string;
  penghuni: number;
  mingguIni: number;
  kuncen: string | null;
}

export interface Desa {
  nama: string;
  handle: string;
  day: number;
  diperbarui: string;
  penghuniGaib: number;
  hariMenujuPenggusuran: number;
  tingkatAngker: number;
  manusiaKabur: number;
  pengumuman: { tanggal: string; judul: string; isi: string }[];
  spots: Spot[];
  rencana: { nama: string; tipe: SpotTipe; catatan: string }[];
  blok: Blok[];
  /** jumlah anggota per jenis hantu, diisi Juru Kunci dari data pendaftar */
  pasukan: Record<string, number>;
  /** Lapangan Gentayangan: daftar acara (waktu WIB, format ISO) */
  lapangan?: { acara: import('./lapangan').AcaraLapangan[] };
}

export interface KartuArwah {
  /** id di database; kosong di mode lokal */
  id?: string;
  nomor: string;
  username: string;
  namaArwah: string;
  blok: string;
  dibuat: string;
  /** Poin Seram */
  poin: number;
  /** id hantu (lihat hantu.ts), null sampai dipilih di level 3 */
  wujud: string | null;
  /** kapan terakhir ganti wujud (ISO); kosong = belum pernah ganti */
  wujudDiganti?: string | null;
  /** aksesoris Pasar Ghaib yang dipakai */
  pakai?: { kepala: string | null; sekitar: string | null };
  checkinTerakhir: string | null;
  /** hari berturut-turut check-in */
  beruntun: number;
  /** sudah dicocokkan Juru Kunci dengan daftar follower */
  terverifikasi: boolean;
  ditolak: boolean;
  /** status sekali pakai; yang baru menimpa yang lama */
  status?: string | null;
  /** nomor rumah ghaib di bloknya (diberikan setelah terverifikasi) */
  rumah?: number | null;
}
