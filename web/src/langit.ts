// Warna langit dan cahaya per jam WIB. Nilai di antara dua titik waktu dihaluskan.
import * as THREE from 'three';

interface Titik { jam: number; langit: number; hemi: number; hemiKuat: number; arah: number; arahKuat: number; malam: number }

const MALAM = { langit: 0x0b1620, hemi: 0x8fb0d8, hemiKuat: 1.25, arah: 0xb8d0ff, arahKuat: 1.8, malam: 1 };
const DINI = { ...MALAM, langit: 0x070d16, hemiKuat: 1.05, arahKuat: 1.5 };
const SIANG = { langit: 0x9fd3e8, hemi: 0xe4f2ff, hemiKuat: 2.4, arah: 0xfff1d0, arahKuat: 3.2, malam: 0 };

const TITIK: Titik[] = [
  { jam: 0, ...DINI },
  { jam: 4.5, ...DINI },
  { jam: 5.7, langit: 0xe9a58a, hemi: 0xe8c8c8, hemiKuat: 1.6, arah: 0xffc08a, arahKuat: 2, malam: 0.4 },
  { jam: 7.5, ...SIANG, arahKuat: 2.6 },
  { jam: 10, ...SIANG },
  { jam: 15, ...SIANG },
  { jam: 17.2, langit: 0xf5a56c, hemi: 0xf4e0d0, hemiKuat: 2, arah: 0xffc48a, arahKuat: 2.9, malam: 0.25 },
  { jam: 18.4, ...MALAM },
  { jam: 22, ...MALAM },
  { jam: 24, ...DINI },
];

export interface Suasana { langit: THREE.Color; hemi: THREE.Color; hemiKuat: number; arah: THREE.Color; arahKuat: number; malam: number }

export function suasana(jam: number): Suasana {
  const i = Math.max(1, TITIK.findIndex(t => t.jam > jam));
  const a = TITIK[i - 1], b = TITIK[i];
  const f = (jam - a.jam) / (b.jam - a.jam);
  const warna = (k: 'langit' | 'hemi' | 'arah') => new THREE.Color(a[k]).lerp(new THREE.Color(b[k]), f);
  const angka = (k: 'hemiKuat' | 'arahKuat' | 'malam') => a[k] + (b[k] - a[k]) * f;
  return {
    langit: warna('langit'), hemi: warna('hemi'), arah: warna('arah'),
    hemiKuat: angka('hemiKuat'), arahKuat: angka('arahKuat'), malam: angka('malam'),
  };
}
