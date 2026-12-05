// Arwah tukang dari desa sebelah, rumah ghaib yang mereka bangun, tanda keramat (wujud rumah ghaib di siang hari),
// dan kentongan Mbah Kunci untuk memanggil mereka. Gaya sama dengan hantu3d.ts: bulat, lucu, tanpa darah.
import * as THREE from 'three';
import { bola, glow, lengan, m, mesh, wajah } from './hantu3d';

/** Bahan tembus pandang bercahaya untuk badan arwah. */
const tembus = (warna: number, opasitas = 0.78) => new THREE.MeshStandardMaterial({
  color: warna, emissive: warna, emissiveIntensity: 0.35, transparent: true, opacity: opasitas, roughness: 0.6, depthWrite: false,
});

export interface ArwahTukang {
  group: THREE.Group;
  badan: THREE.Group; kepala: THREE.Group; kiri: THREE.Group; kanan: THREE.Group;
  kedip: (t: number) => void;
}

/** Satu arwah tukang melayang (tanpa kaki, ekor berkibar). mandor = memakai peci, kumis, dan membawa gulungan denah. */
export function buatArwahTukang(mandor: boolean, warna = 0xbff5dc): ArwahTukang {
  const g = new THREE.Group(), b = new THREE.Group();
  g.add(b);
  const kulit = tembus(warna), kain = tembus(mandor ? 0x8fc9b0 : 0xa9dcc4, 0.85);
  // badan seperti tetesan terbalik dengan ekor melambai
  mesh(b, new THREE.LatheGeometry([[0, 0.18], [0.22, 0.24], [0.42, 0.5], [0.45, 0.8], [0.38, 1.02], [0, 1.1]].map(([r, y]) => new THREE.Vector2(r, y)), 22), kain);
  const ekor = mesh(b, new THREE.ConeGeometry(0.24, 0.5, 14), kain, [0, 0.0, -0.06], [1, 1, 1], [Math.PI + 0.25, 0, 0]);
  const k = new THREE.Group();
  k.position.y = 1.5;
  b.add(k);
  mesh(k, bola(0.44), kulit, [0, 0, 0], [1.05, 0.96, 0.96]);
  for (const s of [-1, 1]) mesh(k, bola(0.07), m(0xffb7c9, { transparent: true, opacity: 0.7 }), [s * 0.26, -0.12, 0.36], [1, 0.6, 0.4]);
  const kedip = wajah(k, { y: 0.04, z: 0.4, jarak: 0.17, r: 0.07, senyum: 0.15, warnaMulut: 0x3a5a4a });
  if (mandor) {
    mesh(k, new THREE.CylinderGeometry(0.33, 0.37, 0.24, 22), m(0x1d1b22, { roughness: 0.6 }), [0, 0.36, -0.02], [1, 1, 1.05], [-0.1, 0, 0]);
    for (const s of [-1, 1]) lengan(k, [s * 0.02, -0.11, 0.42], [s * 0.15, -0.15, 0.38], 0.032, m(0x2f3a36));
  } else {
    // caping bambu
    mesh(k, new THREE.ConeGeometry(0.72, 0.36, 22, 1, true), m(0xd9b46a, { side: THREE.DoubleSide, roughness: 0.95 }), [0, 0.42, 0], [1, 1, 1], [-0.08, 0, 0]);
    mesh(k, new THREE.TorusGeometry(0.71, 0.02, 6, 30), m(0xb08a44), [0, 0.25, 0.02], [1, 1, 1], [Math.PI / 2 - 0.08, 0, 0]);
  }
  // handuk di leher
  mesh(b, new THREE.TorusGeometry(0.33, 0.06, 8, 24), m(mandor ? 0xf2c14e : 0xf4f1e6), [0, 1.1, 0], [1, 1, 1], [Math.PI / 2, 0, 0]);
  const tangan = (s: number) => {
    const a = new THREE.Group();
    a.position.set(s * 0.4, 0.92, 0.04);
    lengan(a, [0, 0, 0], [s * 0.18, -0.16, 0.3], 0.085, kain);
    mesh(a, bola(0.09), kulit, [s * 0.2, -0.18, 0.4]);
    b.add(a);
    return a;
  };
  const kiri = tangan(1), kanan = tangan(-1);
  if (mandor) {
    // gulungan denah biru di tangan kiri
    const gulung = mesh(kiri, new THREE.CylinderGeometry(0.06, 0.06, 0.5, 12), m(0x6fa3e0), [0.22, -0.18, 0.45], [1, 1, 1], [0, 0, Math.PI / 2]);
    gulung.castShadow = false;
  } else {
    // palu kayu di tangan kanan
    const palu = new THREE.Group();
    palu.position.set(-0.2, -0.18, 0.42);
    mesh(palu, new THREE.CylinderGeometry(0.025, 0.025, 0.42, 6), m(0x8a5a34), [0, 0.12, 0]);
    mesh(palu, new THREE.BoxGeometry(0.2, 0.1, 0.1), m(0x9aa0a6, { metalness: 0.5, roughness: 0.4 }), [0, 0.33, 0]);
    kanan.add(palu);
  }
  g.userData.ekor = ekor;
  return { group: g, badan: b, kepala: k, kiri, kanan, kedip };
}

export interface RumahGhaib { group: THREE.Group; /** 0 = belum ada, 1 = berdiri utuh */ bangun: (q: number, t: number) => void }

/** Rumah ghaib kecil: dinding hijau tembus pandang bercahaya, atap gelap, jendela kuning, sedikit melayang. */
export function buatRumahGhaib(warna = 0x7affd0): RumahGhaib {
  const g = new THREE.Group(), isi = new THREE.Group();
  g.add(isi);
  const dinding = tembus(warna, 0.55);
  dinding.emissiveIntensity = 0.6;
  const rangka = m(0x2b4a3f, { emissive: 0x0c2a20, emissiveIntensity: 0.5 });
  mesh(isi, new THREE.BoxGeometry(1.5, 1.05, 1.2), dinding, [0, 0.62, 0]).castShadow = false;
  for (const [x, z] of [[-0.75, -0.6], [0.75, -0.6], [-0.75, 0.6], [0.75, 0.6]]) mesh(isi, new THREE.BoxGeometry(0.08, 1.1, 0.08), rangka, [x, 0.6, z]);
  const atap = mesh(isi, new THREE.ConeGeometry(1.25, 0.8, 4), m(0x23302c, { roughness: 0.8 }), [0, 1.55, 0], [1, 1, 0.82], [0, Math.PI / 4, 0]);
  atap.castShadow = false;
  mesh(isi, new THREE.BoxGeometry(0.34, 0.6, 0.04), m(0x1b2a24), [0.25, 0.4, 0.62]);
  mesh(isi, new THREE.BoxGeometry(0.3, 0.26, 0.04), glow(0xffd27a, 1.3), [-0.38, 0.78, 0.62]);
  mesh(isi, new THREE.BoxGeometry(1.7, 0.08, 1.4), rangka, [0, 0.08, 0]);
  const cahaya = new THREE.PointLight(warna, 0, 4.5, 2);
  cahaya.position.set(0, 1, 0.9);
  isi.add(cahaya);
  return { group: g, bangun: (q, t) => {
    // muncul dari tanah sambil berputar sedikit, lalu mengambang naik-turun pelan
    const k = Math.min(1, Math.max(0, q)), e = 1 - Math.pow(1 - k, 3);
    g.visible = k > 0.001;
    isi.scale.set(0.3 + e * 0.7, Math.max(0.001, e), 0.3 + e * 0.7);
    isi.rotation.y = (1 - e) * 1.2;
    isi.position.y = 0.12 + Math.sin(t * 1.4 + g.position.x) * 0.06 * e;
    dinding.opacity = 0.2 + 0.35 * e;
    cahaya.intensity = 2.2 * e;
  } };
}

/** Tanda keramat: wujud rumah ghaib di siang hari. Batu kecil berbalut kain putih-kuning, bunga sesajen di depannya. */
export function buatTandaKeramat() {
  const g = new THREE.Group();
  mesh(g, new THREE.DodecahedronGeometry(0.42), m(0x8b928c), [0, 0.32, 0], [1, 1.25, 0.9]);
  mesh(g, new THREE.TorusGeometry(0.4, 0.06, 8, 24), m(0xf6f2e4), [0, 0.38, 0], [1, 1, 0.85], [Math.PI / 2, 0, 0]);
  mesh(g, new THREE.TorusGeometry(0.36, 0.05, 8, 24), m(0xf2c94c), [0, 0.52, 0], [1, 1, 0.85], [Math.PI / 2 + 0.1, 0, 0]);
  mesh(g, new THREE.BoxGeometry(0.06, 0.3, 0.02), m(0xf2c94c), [0.36, 0.3, 0.12], [1, 1, 1], [0, 0, 0.2]);
  for (let i = 0; i < 5; i++) mesh(g, bola(0.05), m([0xe84a5f, 0xf6f2e4, 0xf2c94c][i % 3]), [-0.2 + i * 0.1, 0.05, 0.48]);
  mesh(g, new THREE.CylinderGeometry(0.16, 0.12, 0.06, 12), m(0x7a5a3a), [0, 0.03, 0.48]);
  return g;
}

/** Kentongan bambu dengan tali, dipegang Mbah Kunci. */
export function buatKentongan() {
  const g = new THREE.Group();
  mesh(g, new THREE.CylinderGeometry(0.1, 0.1, 0.62, 14), m(0xb9874a), [0, 0, 0]);
  mesh(g, new THREE.BoxGeometry(0.03, 0.42, 0.06), m(0x3a2a1a), [0, 0, 0.09]);
  for (const y of [-0.28, 0.28]) mesh(g, new THREE.TorusGeometry(0.1, 0.015, 6, 16), m(0x8a6234), [0, y, 0], [1, 1, 1], [Math.PI / 2, 0, 0]);
  return g;
}
