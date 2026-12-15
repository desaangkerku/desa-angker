// Cuaca Desa Angker: cerah, mendung, hujan, dan (khusus Desember) salju dan hujan bersalju.
// Cuaca ditentukan dari tanggal + blok 3 jam WIB, jadi semua pengunjung melihat cuaca yang sama pada saat yang sama.
// Perpindahan cuaca selalu pelan (sekitar setengah menit), tidak pernah tiba-tiba.
import * as THREE from 'three';
import { tanggalWib } from './acara';

export type JenisCuaca = 'cerah' | 'mendung' | 'hujan' | 'salju' | 'hujansalju';
export interface NilaiCuaca { mendung: number; hujan: number; salju: number }

const NILAI: Record<JenisCuaca, NilaiCuaca> = {
  cerah: { mendung: 0, hujan: 0, salju: 0 },
  mendung: { mendung: 0.85, hujan: 0, salju: 0 },
  hujan: { mendung: 1, hujan: 1, salju: 0 },
  salju: { mendung: 0.35, hujan: 0, salju: 1 },
  hujansalju: { mendung: 0.9, hujan: 0.55, salju: 0.7 },
};
export const NAMA_CUACA: Record<JenisCuaca, string> = { cerah: 'Cerah', mendung: 'Mendung', hujan: 'Hujan', salju: 'Bersalju', hujansalju: 'Hujan salju' };

/** angka acak tetap dari teks (sama di semua HP) */
function acakTetap(teks: string) {
  let h = 2166136261;
  for (let i = 0; i < teks.length; i++) h = Math.imul(h ^ teks.charCodeAt(i), 16777619);
  return ((h >>> 0) % 10000) / 10000;
}

/** Cuaca saat ini. Saat `npm run dev`, bisa dipaksa lewat ?cuaca=hujan untuk uji coba. */
export function cuacaKini(jam: number, d = new Date()): JenisCuaca {
  if (import.meta.env.DEV) {
    const uji = new URLSearchParams(location.search).get('cuaca');
    if (uji && uji in NILAI) return uji as JenisCuaca;
  }
  const t = tanggalWib(d), blok = Math.floor(jam / 3), r = acakTetap(`${t.th}-${t.bln}-${t.tgl}-${blok}`);
  if (t.bln === 12) return r < 0.45 ? 'salju' : r < 0.65 ? 'cerah' : r < 0.82 ? 'mendung' : r < 0.93 ? 'hujansalju' : 'hujan';
  return r < 0.55 ? 'cerah' : r < 0.78 ? 'mendung' : 'hujan';
}

/** Hujan: garis-garis air jatuh miring di sekitar yang sedang dilihat. */
export function buatHujan() {
  const N = 1400, LEBAR = 60, TINGGI = 24, PANJANG = 1.3, MIRING = 0.18;
  const pos = new Float32Array(N * 6), y0 = new Float32Array(N), x0 = new Float32Array(N), z0 = new Float32Array(N), laju = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    x0[i] = (Math.random() - 0.5) * LEBAR;
    z0[i] = (Math.random() - 0.5) * LEBAR;
    y0[i] = Math.random() * TINGGI;
    laju[i] = 17 + Math.random() * 6;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const bahan = new THREE.LineBasicMaterial({ color: 0xbcd3e6, transparent: true, opacity: 0, depthWrite: false });
  const garis = new THREE.LineSegments(geo, bahan);
  garis.frustumCulled = false;
  garis.visible = false;
  let banyak = 0;
  return {
    garis,
    /** kuat 0..1: 0 = tidak hujan. Hanya sebagian garis yang digambar saat gerimis. */
    animate(dt: number, pusat: THREE.Vector3, kuat: number, malam: number) {
      garis.visible = kuat > 0.02;
      if (!garis.visible) return;
      bahan.opacity = Math.min(0.75, kuat * 0.8) * (1 - malam * 0.3);
      banyak = Math.floor(N * Math.min(1, kuat));
      garis.position.set(pusat.x, 0, pusat.z);
      for (let i = 0; i < banyak; i++) {
        let y = y0[i] - laju[i] * dt;
        if (y < 0) y += TINGGI;
        y0[i] = y;
        const j = i * 6;
        pos[j] = x0[i]; pos[j + 1] = y; pos[j + 2] = z0[i];
        pos[j + 3] = x0[i] - MIRING * PANJANG; pos[j + 4] = y - PANJANG; pos[j + 5] = z0[i];
      }
      geo.setDrawRange(0, banyak * 2);
      geo.attributes.position.needsUpdate = true;
    },
  };
}

/** Pengatur cuaca: nilai sekarang bergerak pelan menuju nilai cuaca tujuan. */
export function buatPengaturCuaca() {
  let tujuan: NilaiCuaca = { ...NILAI.cerah };
  const kini: NilaiCuaca = { ...NILAI.cerah };
  let pertama = true;
  return {
    kini,
    setJenis(j: JenisCuaca, langsung = false) {
      tujuan = { ...NILAI[j] };
      if (pertama || langsung) { Object.assign(kini, tujuan); pertama = false; } // saat halaman dibuka langsung sesuai cuaca
    },
    /** dipanggil tiap gambar; mengembalikan true bila nilainya berubah */
    langkah(dt: number) {
      const k = Math.min(1, dt / 12); // sekitar setengah menit untuk berganti penuh
      let ubah = false;
      for (const key of ['mendung', 'hujan', 'salju'] as const) {
        const beda = tujuan[key] - kini[key];
        if (Math.abs(beda) < 0.002) { if (kini[key] !== tujuan[key]) { kini[key] = tujuan[key]; ubah = true; } continue; }
        kini[key] += beda * k;
        ubah = true;
      }
      return ubah;
    },
  };
}
