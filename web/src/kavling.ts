// Kavling rumah ghaib warga: tiap Kartu Arwah terverifikasi dapat satu rumah di blok pilihannya.
// Letak kavling dihitung dari peta (pohon, danau, jalan, kuburan dihindari), urut dari yang paling dekat tengah blok,
// jadi "Blok Rawa No. 1" selalu di tempat yang sama untuk semua orang.
import { terpakai } from './alam';

export type BlokId = 'rawa' | 'beringin' | 'sumur';
export interface Kavling { x: number; z: number; /** arah pintu (radian, menghadap tengah desa) */ hadap: number }

/** Jarak antar kavling (sama dengan kavling di video tukang ghaib). */
const JARAK = 3.5;
/** Kotak wilayah tiap blok di peta, plus titik awal grid. Rawa No. 1–6 = rumah yang dibangun tukang ghaib di video Day 2. */
const WILAYAH: Record<BlokId, { x: [number, number]; z: [number, number]; awal: [number, number] }> = {
  rawa: { x: [-46, -15], z: [-22, 13], awal: [-22.75, -5.25] },
  beringin: { x: [-12, 15], z: [-26, -6.5], awal: [1.5, -10.5] },
  sumur: { x: [22.5, 44], z: [-12, 14], awal: [29, -2] },
};
/** Zona proyek Pak Bono (tidak dibagi kavling) dan pusat desa (tempat tokoh dan spot cerita). */
const LARANG = [
  { x: [21, 34], z: [5, 16] },
  { x: [-10, 13], z: [-4, 15] },
];
const TENGAH_DESA = { x: 1.5, z: 5 };

export function hitungKavling(rintangan: { x: number; z: number; r: number }[], spot: { x: number; z: number }[] = []): Record<BlokId, Kavling[]> {
  const hasil = {} as Record<BlokId, Kavling[]>;
  for (const id of Object.keys(WILAYAH) as BlokId[]) {
    const w = WILAYAH[id], daftar: (Kavling & { d: number })[] = [];
    const [ax, az] = w.awal;
    for (let i = Math.ceil((w.x[0] - ax) / JARAK); ax + i * JARAK <= w.x[1]; i++) {
      for (let j = Math.ceil((w.z[0] - az) / JARAK); az + j * JARAK <= w.z[1]; j++) {
        const x = ax + i * JARAK, z = az + j * JARAK;
        if (LARANG.some(l => x > l.x[0] && x < l.x[1] && z > l.z[0] && z < l.z[1])) continue;
        if (Math.hypot(x, z) > 50 || terpakai(x, z, 1.4)) continue;
        if (rintangan.some(o => Math.hypot(o.x - x, o.z - z) < o.r + 1.15)) continue;
        if (spot.some(s => Math.hypot(s.x - x, s.z - z) < 3)) continue;
        // jarak ke titik awal; sedikit condong ke arah tengah desa supaya kavling pertama dekat keramaian
        const d = Math.hypot(x - ax, z - az) + Math.hypot(x - TENGAH_DESA.x, z - TENGAH_DESA.z) * 0.15;
        daftar.push({ x, z, d, hadap: Math.atan2(TENGAH_DESA.x - x, TENGAH_DESA.z - z) });
      }
    }
    // Rawa No. 1–6 = rumah yang dibangun tukang ghaib di video Day 2 (lihat KAVLING di panggung.ts)
    const utama = id === 'rawa' ? [[-22.75, -5.25], [-22.75, -1.75], [-22.75, -8.75], [-26.25, -5.25], [-26.25, -1.75], [-26.25, -8.75]] : [];
    for (const q of daftar) { const u = utama.findIndex(([x, z]) => x === q.x && z === q.z); if (u >= 0) q.d = -10 + u; }
    daftar.sort((a, b) => a.d - b.d);
    hasil[id] = daftar.map(({ x, z, hadap }) => ({ x, z, hadap: Math.round(hadap / (Math.PI / 2)) * (Math.PI / 2) }));
  }
  return hasil;
}

/** Kalau blok sudah penuh: Mbah membuka lahan baru di seberang jalan raya (selatan). Dipakai bergiliran oleh ketiga blok. */
export function kavlingCadangan(blok: string, ke: number, rintangan: { x: number; z: number; r: number }[]): Kavling {
  const urut = ['rawa', 'beringin', 'sumur'].indexOf(blok);
  const n = ke * 3 + Math.max(0, urut);
  let i = 0;
  for (let x = -40; x <= 40; x += JARAK) for (let z = 24; z <= 46; z += JARAK) {
    if (terpakai(x, z, 1.4) || Math.hypot(x, z) > 54 || rintangan.some(o => Math.hypot(o.x - x, o.z - z) < o.r + 1.15)) continue;
    if (i++ === n) return { x, z, hadap: Math.PI };
  }
  return { x: -40 + (ke % 20) * 4, z: 48, hadap: Math.PI };
}

export const NAMA_BLOK: Record<string, string> = { rawa: 'Blok Rawa', beringin: 'Blok Beringin', sumur: 'Blok Sumur' };
export const alamatRumah = (blok: string, nomor: number) => `${NAMA_BLOK[blok] ?? 'Blok ' + blok} No. ${nomor}`;
