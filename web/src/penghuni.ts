// Menggabungkan penghuni dari database (semua kartu terverifikasi) dengan arwah yang sedang online (daring.ts).
// Nama, wujud, dan status selalu dari database, jadi Tolak dan Hapus status berlaku untuk semua orang.
import { daftarPenghuni, type BarisPenghuni } from './db';
import type { ArwahLain } from './daring';
import { hantuById, type HantuId } from './hantu';

export interface Penghuni {
  id: string;
  /** id kartu; null = tamu atau kartu yang belum terverifikasi */
  kartu: string | null;
  nama: string;
  /** nama + wujud, untuk label di peta */
  label: string;
  wujud: HantuId | null;
  level: 1 | 2;
  online: boolean;
  status: string | null;
  /** aksesoris Pasar Ghaib yang dipakai */
  kepala?: string | null;
  sekitar?: string | null;
  /** posisi asli; null = berjalan sendiri */
  pos: { x: number; z: number; r?: 0 | 1 } | null;
}

export function pasangPenghuni(tampil: (p: Penghuni[]) => void) {
  let baris: BarisPenghuni[] = [];
  let lain: ArwahLain[] = [];
  let saya: string | null = null;
  let terakhir = 0;
  let antre: number | undefined;
  const idPeta = new Map<string, string>(); // id sambungan → id di peta
  const ditanya = new Set<string>(); // kartu online yang tidak ada di daftar (belum terverifikasi): cukup dicek sekali
  const pergi = new Map<string, number>(); // baru keluar dari ruang ini: langsung offline tanpa menunggu database

  function gabung() {
    idPeta.clear();
    const hadir = new Map<string, ArwahLain>();
    const tamu: Penghuni[] = [];
    const ada = new Set(baris.map(b => b.id));
    for (const o of lain) {
      if (o.kartu && o.kartu === saya) continue; // tab lain milik sendiri
      if (o.kartu && ada.has(o.kartu)) {
        if (hadir.has(o.kartu)) continue; // satu kartu satu arwah
        hadir.set(o.kartu, o);
        idPeta.set(o.id, o.kartu);
      } else {
        idPeta.set(o.id, o.id);
        const h = hantuById(o.wujud)?.nama ?? 'Arwah';
        tamu.push({ id: o.id, kartu: null, nama: `${h} ${o.kode}`, label: `${h} ${o.kode}`, wujud: o.wujud, level: o.level, online: true, status: null, pos: { x: o.x, z: o.z, r: o.r } });
      }
    }
    tampil([...tamu, ...baris.filter(b => b.id !== saya).map((b): Penghuni => {
      const o = hadir.get(b.id), h = hantuById(b.wujud);
      return {
        id: b.id, kartu: b.id, nama: b.nama, label: h ? `${b.nama} · ${h.nama}` : b.nama, wujud: h?.id ?? null, level: b.tingkat >= 2 ? 2 : 1,
        online: !!o || (b.online && Date.now() - (pergi.get(b.id) ?? 0) > 180_000), status: b.status, kepala: b.kepala ?? null, sekitar: b.sekitar ?? null, pos: o ? { x: o.x, z: o.z, r: o.r } : null,
      };
    })]);
  }

  async function muat() {
    clearTimeout(antre);
    antre = undefined;
    terakhir = Date.now();
    const hasil = await daftarPenghuni();
    if (!hasil) return; // database tidak terjangkau: daftar lama tetap dipakai
    baris = hasil;
    gabung();
  }
  /** Paling sering sekali per 10 detik, dengan jeda acak supaya semua HP tidak bertanya bersamaan. */
  function segera() {
    if (antre !== undefined || document.hidden) return;
    antre = window.setTimeout(muat, Math.max(0, terakhir + 10_000 - Date.now()) + Math.random() * 1500);
  }
  setInterval(() => { if (!document.hidden) void muat(); }, 60_000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) segera(); });
  void muat();

  return {
    segera,
    setLain(daftar: ArwahLain[]) {
      const kini = new Set(daftar.map(o => o.kartu));
      for (const o of lain) if (o.kartu && !kini.has(o.kartu)) pergi.set(o.kartu, Date.now());
      for (const o of daftar) {
        if (!o.kartu) continue;
        pergi.delete(o.kartu);
        if (!baris.some(b => b.id === o.kartu) && !ditanya.has(o.kartu)) { ditanya.add(o.kartu); segera(); }
      }
      lain = daftar;
      gabung();
    },
    setSaya(id: string | null) { if (id !== saya) { saya = id; gabung(); } },
    idDiPeta: (idSambungan: string) => idPeta.get(idSambungan),
  };
}
