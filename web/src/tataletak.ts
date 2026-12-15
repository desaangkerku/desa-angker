// Tata letak desa (Update #10): alun-alun besar di tengah, tiga dusun (Blok Beringin, Sumur, Rawa) di tanah lapang
// yang dikelilingi hutan, sungai yang turun dari bukit barat ke danau lalu keluar lewat bawah jalan raya.
// Hanya angka dan geometri (tanpa three.js), supaya bisa dipakai modul mana pun tanpa saling-impor.

export type Titik = [number, number];

/** Alun-alun: tanah lapang besar di pusat desa (gerbang, lentera, rumah kosong, jemuran ada di dalamnya). */
export const ALUN = { x: 1, z: 0, r: 9.5 };

/** Pusat tiap dusun = letak ciri khas bloknya. r0 = jari-jari Gang 1 (di luar ciri khas). */
export const DUSUN = {
  rawa: { x: -24.5, z: -5.25, r0: 4.6 },
  beringin: { x: 0.5, z: -28, r0: 5.6 },
  sumur: { x: 28, z: -12, r0: 4.4 },
} as const;
export type DusunId = keyof typeof DUSUN;

/** Gapura Gaib (portal ke Lapangan Gentayangan): di rumput seberang jalan raya, di luar jalan setapak. */
export const GAPURA = { x: 7, z: 25 };

/** Studio Kumpul Arwah: pendopo tempat Mbah dan para hantu syuting video YouTube, di antara Gapura Gaib dan sungai.
 *  hadap = arah depan pendopo (radian, 0 = +z), menghadap kamera bawaan peta. */
export const STUDIO = { x: 14.2, z: 31.5, hadap: 0, r: 4.6 };

/** Gang paling luar yang boleh dibuka (sisanya pindah ke lahan cadangan seberang jalan). */
export const RMAKS = 24;

/** Sungai: hulu dari kaki bukit barat ke danau, hilir dari danau ke bawah jalan raya lalu ke selatan. */
export const SUNGAI: Titik[][] = [
  [[-21.5, -32], [-17.5, -26.5], [-13, -19], [-8, -14.5], [0, -12.5], [7, -12], [12, -9], [15.2, -5.8]],
  [[21.4, 2.2], [20.6, 7], [20, 12], [19.7, 17.8], [20.5, 26], [22, 36], [24, 47], [25.5, 58]],
];
/** Lebar air sungai. */
export const LEBAR_SUNGAI = 2.6;

/** Jalan setapak desa (pita tanah). Yang menyeberang sungai otomatis diberi jembatan. */
export const JALUR: Titik[][] = [
  // alun-alun → Dusun Beringin (lewat jembatan utara)
  [[0.6, -9], [0.4, -13], [0.5, -17.5], [0.5, -22]],
  // alun-alun → Dusun Rawa
  [[-8.3, -1], [-13, -2.6], [-17, -4], [-19.6, -5]],
  // alun-alun → tepi danau → jembatan timur → Dusun Sumur
  [[10.2, 1.8], [14.2, 5.2], [17.6, 6.3], [21, 5.6], [24, 3], [26.4, -1.5], [27.6, -7.4]],
  // jalan hutan Rawa ↔ Beringin
  [[-21.2, -9.2], [-16.5, -13.2], [-11.5, -17.2], [-6.8, -21], [-4.6, -24.4]],
  // seberang jalan raya (dari dulu)
  [[0, 20], [-2, 25], [-9, 31], [-18, 34], [-27, 36]],
  [[31, 19], [34, 26], [32, 34], [22, 41], [8, 41], [-3, 35], [-9, 31]],
  [[-33, 20], [-42, 25], [-46, 33], [-45, 44]],
];

/** Jarak titik ke polyline. */
export function jarakGaris(x: number, z: number, garis: Titik[]) {
  let m = Infinity;
  for (let i = 0; i < garis.length - 1; i++) {
    const [ax, az] = garis[i], [bx, bz] = garis[i + 1], dx = bx - ax, dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    m = Math.min(m, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return m;
}
export const diSungai = (x: number, z: number, jarak = 0) => SUNGAI.some(s => jarakGaris(x, z, s) < LEBAR_SUNGAI / 2 + jarak);
export const diJalur = (x: number, z: number, jarak = 0) => JALUR.some(s => jarakGaris(x, z, s) < 1 + jarak);
export const diAlun = (x: number, z: number, jarak = 0) => Math.hypot(x - ALUN.x, z - ALUN.z) < ALUN.r + jarak;

/** Jembatan: titik potong jalur dan sungai, dengan arah jalurnya (radian, sumbu x = sepanjang jembatan). */
export const JEMBATAN: { x: number; z: number; arah: number }[] = (() => {
  const hasil: { x: number; z: number; arah: number }[] = [];
  for (const j of JALUR) for (let a = 0; a < j.length - 1; a++) for (const s of SUNGAI) for (let b = 0; b < s.length - 1; b++) {
    const [p, q] = [j[a], j[a + 1]], [r, u] = [s[b], s[b + 1]];
    const d1x = q[0] - p[0], d1z = q[1] - p[1], d2x = u[0] - r[0], d2z = u[1] - r[1];
    const den = d1x * d2z - d1z * d2x;
    if (Math.abs(den) < 1e-9) continue;
    const t = ((r[0] - p[0]) * d2z - (r[1] - p[1]) * d2x) / den, w = ((r[0] - p[0]) * d1z - (r[1] - p[1]) * d1x) / den;
    if (t < 0 || t > 1 || w < 0 || w > 1) continue;
    hasil.push({ x: p[0] + d1x * t, z: p[1] + d1z * t, arah: Math.atan2(-d1z, d1x) });
  }
  return hasil;
})();

/** Arah dari pusat dusun ke alun-alun (radian, atan2(dz, dx)). */
export const arahKeAlun = (id: DusunId) => Math.atan2(ALUN.z - DUSUN[id].z, ALUN.x - DUSUN[id].x);
/** Papan nama dusun: di samping jalan masuk, menghadap alun-alun. */
export function letakPapan(id: DusunId, jarak: number) {
  const a = arahKeAlun(id), d = DUSUN[id], samping = 1.9;
  return { x: d.x + Math.cos(a) * jarak - Math.sin(a) * samping, z: d.z + Math.sin(a) * jarak + Math.cos(a) * samping };
}
/** Jarak papan dari ciri khas (sama dengan blokpeta.ts). */
export const JARAK_PAPAN: Record<DusunId, number> = { beringin: 3.1, sumur: 2.1, rawa: 2.8 };
