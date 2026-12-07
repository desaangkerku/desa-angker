// Kavling rumah ghaib warga: tiap Kartu Arwah terverifikasi dapat satu rumah di blok pilihannya.
// Sejak Update #10 tiap blok adalah dusun di tanah lapang tengah hutan. Rumah dibangun melingkar dari ciri khas dusun:
// Gang 1 paling dalam, lalu Gang 2, Gang 3, dan seterusnya; di tiap gang, yang paling dekat alun-alun lebih dulu.
// Letak dihitung hanya dari bentuk desa yang tetap (sungai, jalan, danau, kuburan, bukit, spot), BUKAN dari pohon,
// jadi "Blok Rawa No. 1" selalu di tempat yang sama untuk semua orang. Pohon yang tertimpa rumah dibabat (scene.babat).
import { terpakai } from './alam';
import { BUKIT } from './pinggiran';
import { ALUN, DUSUN, JARAK_PAPAN, RMAKS, arahKeAlun, diJalur, letakPapan, type DusunId } from './tataletak';

export type BlokId = DusunId;
export interface Kavling { x: number; z: number; /** arah pintu (radian, menghadap ciri khas dusun) */ hadap: number; /** nomor gang (1 = paling dalam) */ gang: number }

/** Jarak antar kavling (sama dengan kavling di video tukang ghaib). */
const JARAK = 3.5;
/** Zona proyek Pak Bono (tidak pernah dibagi kavling). */
export const ZONA_PROYEK = { x: [21, 34] as [number, number], z: [5, 16] as [number, number] };
const LUAS_RUMAH = 54;

/** Semua kavling tiap dusun, urut nomor rumah. spot = benda cerita yang tidak boleh ditimpa rumah. */
export function hitungKavling(spot: { x: number; z: number }[] = []): Record<BlokId, Kavling[]> {
  const hasil = {} as Record<BlokId, Kavling[]>;
  const ids = Object.keys(DUSUN) as BlokId[];
  for (const id of ids) {
    const d = DUSUN[id], a0 = arahKeAlun(id), papan = letakPapan(id, JARAK_PAPAN[id]), daftar: Kavling[] = [];
    for (let gang = 1; ; gang++) {
      const r = d.r0 + (gang - 1) * JARAK;
      if (r > RMAKS) break;
      const n = Math.floor((2 * Math.PI * r) / JARAK), cincin: (Kavling & { beda: number })[] = [];
      for (let j = 0; j < n; j++) {
        const a = a0 + ((j + 0.5) / n) * Math.PI * 2, x = d.x + Math.cos(a) * r, z = d.z + Math.sin(a) * r;
        if (Math.hypot(x, z) > LUAS_RUMAH || terpakai(x, z, 1.4) || diJalur(x, z, 1.3)) continue;
        if (Math.hypot(x - ALUN.x, z - ALUN.z) < ALUN.r + 2.5 || Math.hypot(x - papan.x, z - papan.z) < 2) continue;
        if (x > ZONA_PROYEK.x[0] - 1 && x < ZONA_PROYEK.x[1] + 1 && z > ZONA_PROYEK.z[0] - 1 && z < ZONA_PROYEK.z[1] + 1) continue;
        if (z > 12) continue; // tidak sampai ke tepi jalan raya
        if (BUKIT.some(([bx, bz, br]) => Math.hypot(x - bx, z - bz) < br + 1.6)) continue;
        if (spot.some(s => Math.hypot(s.x - x, s.z - z) < 3)) continue;
        // batas antar dusun: rumah selalu lebih dekat ke dusunnya sendiri, dengan jalur hutan di antaranya
        const milik = Math.hypot(x - d.x, z - d.z);
        if (ids.some(o => o !== id && Math.hypot(x - DUSUN[o].x, z - DUSUN[o].z) < milik + 2.5)) continue;
        const beda = Math.abs(Math.atan2(Math.sin(a - a0), Math.cos(a - a0)));
        cincin.push({ x, z, hadap: Math.atan2(d.x - x, d.z - z), gang, beda });
      }
      cincin.sort((p, q) => p.beda - q.beda);
      daftar.push(...cincin.map(({ x, z, hadap, gang }) => ({ x, z, hadap, gang })));
    }
    hasil[id] = daftar;
  }
  return hasil;
}

/** Kalau dusun sudah penuh: Mbah membuka lahan baru di seberang jalan raya (selatan). Dipakai bergiliran oleh ketiga blok. */
export function kavlingCadangan(blok: string, ke: number, rintangan: { x: number; z: number; r: number }[]): Kavling {
  const urut = ['rawa', 'beringin', 'sumur'].indexOf(blok);
  const n = ke * 3 + Math.max(0, urut);
  let i = 0;
  for (let x = -40; x <= 40; x += JARAK) for (let z = 24; z <= 46; z += JARAK) {
    if (terpakai(x, z, 1.4) || diJalur(x, z, 1) || Math.hypot(x, z) > 54 || rintangan.some(o => o.r > 0 && Math.hypot(o.x - x, o.z - z) < o.r + 1.15)) continue;
    if (i++ === n) return { x, z, hadap: Math.PI, gang: 0 };
  }
  return { x: -40 + (ke % 20) * 4, z: 48, hadap: Math.PI, gang: 0 };
}

export const NAMA_BLOK: Record<string, string> = { rawa: 'Blok Rawa', beringin: 'Blok Beringin', sumur: 'Blok Sumur' };
export const alamatRumah = (blok: string, nomor: number) => `${NAMA_BLOK[blok] ?? 'Blok ' + blok} No. ${nomor}`;
