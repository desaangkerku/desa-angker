// Arwah Level 1-2 (belum memilih wujud): roh kabut kecil. Siang hari pura-pura jadi balon.
// Menghadap +z, melayang di atas y=0, tinggi sekitar 2,6 unit seperti hantu lain.
import * as THREE from 'three';
import { bola, lengan, m, mesh, pipi, putar, wajah, GAYA_JALAN, type ModelHantu } from './hantu3d';
import type { Samaran } from './samaran';

export interface PilihanArwah {
  /** 1 = Arwah Baru, 2 = Arwah Penasaran */
  level: 1 | 2;
  /** true = pengunjung lain (kebiruan), supaya diri sendiri mudah ditemukan */
  lain?: boolean;
}

const WARNA = {
  saya: { atas: 0xeafff6, bawah: 0x5fd9b4, pijar: 0x2f6f5c, api: 0x58f0c0 },
  lain: { atas: 0xc6d1fa, bawah: 0x7f9bea, pijar: 0x3a4a7c, api: 0x8fb0ff },
};

/** Badan tetes kabut: warna bergradasi dan ekornya memudar (alpha per titik). */
function kabut(titik: [number, number][], atas: number, bawah: number, pudar: number) {
  const geo = putar(titik, 40);
  const p = geo.attributes.position, n = p.count;
  geo.computeBoundingBox();
  const { min, max } = geo.boundingBox!;
  const a = new THREE.Color(atas), b = new THREE.Color(bawah), c = new THREE.Color();
  const warna = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const k = (p.getY(i) - min.y) / (max.y - min.y);
    c.copy(b).lerp(a, THREE.MathUtils.smoothstep(k, 0.1, 0.62));
    warna.set([c.r, c.g, c.b, pudar + (1 - pudar) * THREE.MathUtils.smoothstep(k, 0, 0.4)], i * 4);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(warna, 4));
  return geo;
}

/** Kamera peta melihat dari atas, jadi wajah diputar sedikit ke atas mengikuti bulatnya kepala. */
function mendongak(parent: THREE.Object3D) {
  const g = new THREE.Group();
  g.rotation.x = -0.42;
  parent.add(g);
  return g;
}

function api(parent: THREE.Object3D, warna: number, y: number, skala: number) {
  const g = new THREE.Group();
  g.position.y = y;
  g.scale.setScalar(skala);
  parent.add(g);
  // dua lidah api miring + inti terang di depan, supaya tidak terbaca sebagai tetes air
  const bentuk: [number, number][] = [[0, 0], [0.15, 0.04], [0.19, 0.14], [0.12, 0.29], [0.05, 0.4], [0, 0.52]];
  const lidah = (tinggi: number, belok: number) => {
    const geo = putar(bentuk, 20), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + belok * (p.getY(i) / 0.52) ** 2, p.getY(i) * tinggi, p.getZ(i));
    return geo;
  };
  const luar = mesh(g, lidah(1, 0.14), new THREE.MeshBasicMaterial({ color: warna }));
  mesh(g, lidah(0.62, -0.12), luar.material, [-0.11, 0.01, 0], [0.75, 1, 0.75]).castShadow = false;
  const dalam = mesh(g, lidah(0.9, 0.08), new THREE.MeshBasicMaterial({ color: 0xfdfff0 }), [0.01, 0.02, 0.12], [0.55, 0.55, 0.5]);
  luar.castShadow = dalam.castShadow = false;
  return g;
}

export function buatArwah({ level, lain = false }: PilihanArwah): ModelHantu {
  const w = lain ? WARNA.lain : WARNA.saya, dua = level === 2;
  const g = new THREE.Group(), b = new THREE.Group();
  g.add(b);
  const kulit = m(0xffffff, { vertexColors: true, transparent: true, roughness: 0.55, emissive: w.pijar, emissiveIntensity: dua ? 0.95 : 0.6 });
  // y=0 di pusat kepala; ekor Level 2 lebih panjang
  const ekor = dua ? -1.42 : -1.18;
  const geo = kabut([[0, ekor], [0.1, ekor + 0.13], [0.25, ekor + 0.36], [0.45, -0.52], [0.67, -0.2], [0.72, 0.1], [0.6, 0.42], [0.36, 0.63], [0.15, 0.71], [0, 0.72]], w.atas, w.bawah, 0.35);
  mesh(b, geo, kulit);
  const asal = Float32Array.from(geo.attributes.position.array);

  const muka = mendongak(b);
  const kedip = wajah(muka, { y: 0.04, z: 0.665, jarak: 0.235, r: 0.145, senyum: dua ? 0.1 : 0.06, warnaMulut: 0x4d5a66, bulat: !dua });
  // alis: Level 1 sayu kebingungan, Level 2 satu terangkat karena penasaran
  const alis = m(lain ? 0x6b7cae : 0x58a08a);
  for (const s of [-1, 1]) {
    const naik = dua && s === 1;
    mesh(muka, new THREE.CapsuleGeometry(0.018, 0.1, 4, 8), alis, [s * 0.24, naik ? 0.37 : 0.3, naik ? 0.6 : 0.635], [1, 1, 1], [0, 0, Math.PI / 2 - s * (dua ? -0.15 : 0.4)]);
  }
  pipi(muka, 0.41, -0.14, 0.565, 0.085, 0xf5a8b0);
  // tangan mungil; tangan kanan Level 2 memegang kaca pembesar
  const tangan = [-1, 1].map(s => {
    const t = new THREE.Group();
    t.position.set(dua && s === 1 ? 0.42 : s * 0.56, dua && s === 1 ? -0.46 : -0.3, 0.22);
    (dua && s === 1 ? muka : b).add(t); // tangan berkaca pembesar ikut arah wajah
    lengan(t, [0, 0, 0], dua && s === 1 ? [0.04, -0.02, 0.62] : [s * 0.12, dua ? -0.08 : 0.06, 0.12], 0.1, m(w.atas, { emissive: w.pijar, emissiveIntensity: 0.5, roughness: 0.55 }));
    return t;
  });
  const nyala = api(b, w.api, 0.88, dua ? 1.15 : 0.85);
  let kaca: THREE.Group | null = null, mataBesar: THREE.Group | null = null;
  if (dua) { // kaca pembesar: mata di baliknya tampak membesar
    const emas = m(0xe9b84a, { roughness: 0.35, emissive: 0x6b4a10, emissiveIntensity: 0.5 });
    kaca = new THREE.Group();
    kaca.position.set(0.27, 0.04, 0.9);
    kaca.rotation.y = 0.2;
    muka.add(kaca);
    mesh(kaca, new THREE.TorusGeometry(0.27, 0.035, 12, 40), emas);
    mesh(kaca, new THREE.CylinderGeometry(0.265, 0.265, 0.02, 36), m(0xf4fffb, { emissive: 0x9fc9bd, emissiveIntensity: 0.4, roughness: 0.2 }), [0, 0, -0.01], [1, 1, 1], [Math.PI / 2, 0, 0]);
    lengan(kaca, [0.11, -0.29, 0], [0.2, -0.56, 0], 0.04, m(0x7a4a2c));
    mataBesar = new THREE.Group();
    kaca.add(mataBesar);
    const putih = new THREE.MeshBasicMaterial({ color: 0xffffff });
    mesh(mataBesar, bola(0.19), m(0x1c1a24, { roughness: 0.25 }), [0, 0, 0.01], [1, 1.12, 0.25]);
    mesh(mataBesar, bola(0.062), putih, [0.06, 0.085, 0.05], [1, 1, 0.4]);
    mesh(mataBesar, bola(0.03), putih, [-0.065, -0.09, 0.05], [1, 1, 0.4]);
  }

  return { group: g, kedip, animate: (t, laju = 0) => {
    const k = Math.min(1, laju);
    b.position.y = 1.55 + Math.sin(t * 1.7) * 0.08;
    b.rotation.set(0, 0, Math.sin(t * 1.1) * 0.05);
    if (laju > 0.01) GAYA_JALAN.arwah(t, laju, b, {});
    const p = geo.attributes.position as THREE.BufferAttribute;
    const cepat = 2.4 + k * 3, seret = 0.4 + k * 0.5; // saat melayang maju ekor meliuk lebih cepat dan terseret ke belakang
    for (let i = 0; i < p.count; i++) { // ekor meliuk, makin ke ujung makin jauh
      const y = asal[i * 3 + 1], d = Math.max(0, -0.3 - y);
      p.setX(i, asal[i * 3] + Math.sin(t * cepat - d * 3.2) * 0.32 * d * d + 0.22 * d * d);
      p.setZ(i, asal[i * 3 + 2] - seret * d * d);
    }
    p.needsUpdate = true;
    tangan.forEach((o, i) => (o.rotation.z = dua && i === 1 ? 0 : Math.sin(t * 2.2 + i * Math.PI) * 0.2));
    nyala.scale.y = (dua ? 1.15 : 0.85) * (1 + Math.sin(t * 9) * 0.08 + Math.sin(t * 5.3) * 0.06);
    nyala.rotation.z = Math.sin(t * 3.1) * 0.12;
    if (kaca && mataBesar) {
      kaca.rotation.z = Math.sin(t * 1.3) * 0.05;
      mataBesar.position.x = Math.sin(t * 0.9) * 0.025; // melirik ke sana kemari
      mataBesar.scale.y = t % 3.7 < 0.13 ? 0.1 : 1;
    }
    kedip(t);
  } };
}

/** Siang: menahan napas jadi balon yang diikat ke batu. */
export function samaranArwah({ lain = false }: Partial<PilihanArwah> = {}): Samaran {
  const g = new THREE.Group(), ayun = new THREE.Group();
  g.add(ayun);
  ayun.position.y = 0.2;
  mesh(g, new THREE.DodecahedronGeometry(0.24), m(0x8b8f8c, { flatShading: true }), [0, 0.12, 0], [1.2, 0.75, 1]);
  const karet = m(lain ? 0x86a3f2 : 0x62d3ae, { roughness: 0.22 });
  mesh(ayun, new THREE.CylinderGeometry(0.014, 0.014, 1, 6), m(0xf1ead8), [0, 0.5, 0]);
  const b = new THREE.Group();
  b.position.y = 1.72;
  ayun.add(b);
  mesh(b, putar([[0, -0.74], [0.14, -0.67], [0.46, -0.36], [0.67, 0.02], [0.64, 0.36], [0.38, 0.66], [0, 0.76]], 40), karet);
  mesh(b, new THREE.ConeGeometry(0.1, 0.13, 14), karet, [0, -0.76, 0]);
  mesh(b, bola(0.1), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 }), [-0.3, 0.46, 0.4], [1, 1.5, 0.4], [-0.5, -0.5, 0.5]);
  const muka = mendongak(b);
  muka.position.set(0, 0.04, 0.1); // balon lebih gembung daripada kepala arwah
  const kedip = wajah(muka, { y: 0.06, z: 0.63, jarak: 0.22, r: 0.125, senyum: 0.05, warnaMulut: 0x35514a });
  pipi(muka, 0.4, -0.1, 0.515, 0.085, 0xf08f9c); // merah karena menahan napas
  kedip(0);
  return { group: g, jadi: 'balon', tinggi: 2.95, animate: t => {
    ayun.rotation.z = Math.sin(t * 1.1) * 0.09;
    ayun.rotation.x = Math.sin(t * 0.8) * 0.05;
    kedip(t % 6 > 5.2 ? 1 : 0); // sesekali mengintip
  } };
}
