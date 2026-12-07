// Zona proyek Pak Bono di peta: tanah dikupas, pagar seng, patok survei, dan papan proyek.
// Makin banyak warga desa, makin sempit zonanya (pagarnya mundur ke pojok dekat jalan raya).
// Di jumlah TARGET warga, proyeknya "ditunda": yang tersisa hanya papan miring bertuliskan DITUNDA.
import * as THREE from 'three';
import { ZONA_PROYEK } from './kavling';
import { tulisan } from './papan';

/** Jumlah warga yang membuat proyek mundur total. */
export const TARGET_WARGA = 300;
const bahan = (color: number) => new THREE.MeshStandardMaterial({ color, roughness: 0.9, flatShading: true });

/** Seberapa besar zona proyek tersisa (1 = penuh, 0 = hilang). */
export const sisaProyek = (warga: number) => Math.max(0, 1 - warga / TARGET_WARGA);

export function buatZonaProyek() {
  const group = new THREE.Group();
  const isi = new THREE.Group();
  group.add(isi);
  const tanah = bahan(0x8a6a48), seng = bahan(0x8f9aa1), sengGelap = bahan(0x6f7a80), kayu = bahan(0x6e5540), oranye = bahan(0xff7a2f);
  const [x0, x1] = ZONA_PROYEK.x, [z0, z1] = ZONA_PROYEK.z;
  let sisaKini = -1;

  function papan(teks: string, kecil: string, miring = 0) {
    const g = new THREE.Group();
    for (const s of [-1, 1]) { const t = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2, 0.12), kayu); t.position.set(s * 0.9, 1, 0); g.add(t); }
    const p = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.9, 0.08), bahan(0xf2efe6));
    p.position.y = 1.75;
    tulisan(p, 2.16, 0.86, 0.045, '#f2efe6', [
      { teks, y: 0.38, besar: 0.32, warna: '#c0392b' },
      { teks: kecil, y: 0.75, besar: 0.17, warna: '#333' },
    ]);
    g.add(p);
    g.rotation.z = miring;
    return g;
  }

  function bangun(sisa: number) {
    isi.clear();
    if (sisa <= 0.02) {
      const p = papan('DITUNDA', 'Proyek Griya Mulus · warga terlalu banyak', 0.12);
      p.position.set(x1 - 1.5, 0, z1 - 1.2);
      p.rotation.y = -0.4;
      isi.add(p);
      return;
    }
    // zona menyusut ke pojok tenggara (dekat jalan raya)
    const ax = x1 - (x1 - x0) * sisa, az = z1 - (z1 - z0) * sisa, lebar = x1 - ax, dalam = z1 - az;
    const lantai = new THREE.Mesh(new THREE.PlaneGeometry(lebar, dalam).rotateX(-Math.PI / 2), tanah);
    lantai.position.set((ax + x1) / 2, 0.015, (az + z1) / 2);
    lantai.receiveShadow = true;
    isi.add(lantai);
    // pagar seng di sisi barat dan utara (yang menghadap desa), dengan celah masuk
    const sisi: [number, number, number, number][] = [[ax, az, x1, az], [ax, az, ax, z1]];
    sisi.forEach(([a, b, c, d], k) => {
      const panjang = Math.hypot(c - a, d - b), n = Math.max(1, Math.round(panjang / 1.6));
      for (let i = 0; i < n; i++) {
        if (k === 0 && i === Math.floor(n / 2)) continue; // gerbang proyek
        const u = (i + 0.5) / n, x = a + (c - a) * u, z = b + (d - b) * u;
        const lembar = new THREE.Mesh(new THREE.BoxGeometry(panjang / n - 0.08, 1.6, 0.05), i % 2 ? seng : sengGelap);
        lembar.position.set(x, 0.9, z);
        lembar.rotation.y = Math.atan2(-(d - b), c - a);
        lembar.rotation.z = ((i * 7) % 5 - 2) * 0.02;
        lembar.castShadow = true;
        isi.add(lembar);
      }
    });
    // patok survei di pojok
    for (const [x, z] of [[ax, az], [x1, az], [ax, z1]]) {
      const t = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.2, 0.1), kayu);
      t.position.set(x, 0.6, z);
      isi.add(t);
      const pita = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.14), oranye);
      pita.position.set(x, 1.1, z);
      isi.add(pita);
    }
    const p = papan('AREA PROYEK', 'Perumahan Griya Mulus · DILARANG MASUK');
    p.position.set(Math.max(ax + 1.4, x1 - 3.5), 0, az - 0.6);
    isi.add(p);
  }

  return {
    group,
    /** jumlah warga desa (Kartu Arwah terverifikasi) menentukan luas zona */
    setWarga(warga: number) {
      const s = Math.round(sisaProyek(warga) * 20) / 20;
      if (s === sisaKini) return;
      sisaKini = s;
      bangun(s);
    },
  };
}
