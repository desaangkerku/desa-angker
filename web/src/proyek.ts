// Properti proyek Pak Bono: pohon yang bisa ditebang (lalu tumbang menyisakan tunggul dan tumpukan kayu) dan kapaknya.
// Gaya sama dengan hantu3d.ts: bulat, lucu, warna lembut.
import * as THREE from 'three';
import { m, mesh } from './hantu3d';

/** Tinggi tunggul: batang di atas titik ini yang tumbang. */
const TUNGGUL = 0.42;

export interface PohonTebang {
  group: THREE.Group;
  /** kondisi pohon. getar = guncangan sesaat setelah dibacok (0..1); jatuh = 0 tegak .. 1 rebah di tanah;
   *  kayu = tumpukan kayu sudah dipotong-potong (adegan sesudahnya). */
  atur: (k: { getar: number; jatuh: number; kayu: boolean; t: number }) => void;
  /** arah rebah (sudut dunia, 0 = ke +z); tumpukan kayu ikut arah ini */
  arah: (dunia: number) => void;
  /** dalamnya takik bacokan di batang (0 = belum dibacok, 1 = hampir putus) */
  takik: (q: number) => void;
  /** serpihan kayu yang terpental dari bacokan; q = 0..1 sejak bacokan terakhir (di luar itu disembunyikan) */
  serpih: (q: number) => void;
  /** debu saat batang menghantam tanah; q = 0..1 */
  debu: (q: number) => void;
}

/** Pohon rindang yang bisa ditebang. Bacokan dari sisi +z lokal; arah rebah diatur lewat `arah()`. */
export function buatPohonTebang(): PohonTebang {
  const g = new THREE.Group();
  const kulit = m(0x6b4a2e, { roughness: 0.95 }), dalam = m(0xe9c98f, { roughness: 0.9 }), daun = m(0x3f6b3a, { roughness: 0.9 }), daun2 = m(0x4f8045, { roughness: 0.9 });
  // tunggul (selalu ada) dengan permukaan potong kayu terang
  mesh(g, new THREE.CylinderGeometry(0.27, 0.34, TUNGGUL, 12), kulit, [0, TUNGGUL / 2, 0]);
  const potong = mesh(g, new THREE.CylinderGeometry(0.265, 0.265, 0.02, 16), dalam, [0, TUNGGUL + 0.005, 0]);
  const cincin = mesh(g, new THREE.TorusGeometry(0.15, 0.012, 4, 20), m(0xb98d55), [0, TUNGGUL + 0.02, 0], [1, 1, 1], [Math.PI / 2, 0, 0]);
  for (const a of [0.4, 2.3, 4.1]) mesh(g, new THREE.CylinderGeometry(0.05, 0.12, 0.5, 6), kulit, [Math.cos(a) * 0.32, 0.08, Math.sin(a) * 0.32], [1, 1, 1], [Math.sin(a) * 1.2, 0, -Math.cos(a) * 1.2]); // akar
  // bagian atas yang tumbang: berporos di tinggi tunggul
  const atas = new THREE.Group();
  atas.position.y = TUNGGUL;
  atas.rotation.order = 'YXZ';
  g.add(atas);
  mesh(atas, new THREE.CylinderGeometry(0.2, 0.27, 2.0, 10), kulit, [0, 1.0, 0]);
  mesh(atas, new THREE.CylinderGeometry(0.06, 0.1, 0.8, 6), kulit, [0.32, 1.65, 0], [1, 1, 1], [0, 0, -0.8]);
  mesh(atas, new THREE.IcosahedronGeometry(1.05, 1), daun, [0, 2.45, 0], [1, 0.85, 1]);
  mesh(atas, new THREE.IcosahedronGeometry(0.72, 1), daun2, [0.55, 2.05, 0.35]);
  mesh(atas, new THREE.IcosahedronGeometry(0.66, 1), daun2, [-0.5, 2.15, -0.3]);
  mesh(atas, new THREE.IcosahedronGeometry(0.55, 1), daun, [0.05, 3.05, 0.1]);
  // takik bacokan di batang (makin dalam tiap bacokan)
  const takik = mesh(g, new THREE.BoxGeometry(0.2, 0.12, 0.12), m(0xe9c98f), [0, TUNGGUL + 0.04, 0.24], [1, 1, 1], [0, 0, 0]);
  // tumpukan kayu hasil tebangan (adegan sesudahnya)
  const kayu = new THREE.Group();
  for (const [x, y, z, p] of [[0, 0.2, -1.6, 1.3], [0.42, 0.2, -1.6, 1.1], [0.21, 0.55, -1.6, 1.2], [-0.42, 0.2, -1.6, 1.0]] as const) {
    const batang = mesh(kayu, new THREE.CylinderGeometry(0.19, 0.19, p, 10), kulit, [x, y, z], [1, 1, 1], [Math.PI / 2, 0, 0]);
    batang.castShadow = true;
    for (const s of [-1, 1]) mesh(kayu, new THREE.CylinderGeometry(0.185, 0.185, 0.02, 12), dalam, [x, y, z + s * p / 2], [1, 1, 1], [Math.PI / 2, 0, 0]);
  }
  mesh(kayu, new THREE.IcosahedronGeometry(0.45, 0), daun, [0.5, 0.25, -2.8], [1, 0.5, 1.2]); // ranting dan daun sisa
  kayu.visible = false;
  g.add(kayu);
  // serpihan kayu
  const serpihan = Array.from({ length: 9 }, (_, i) => {
    const o = mesh(g, new THREE.BoxGeometry(0.09, 0.03, 0.05), dalam, [0, 0, 0]);
    o.userData.arah = new THREE.Vector3(Math.cos(i * 2.1) * 0.9 + 0.3, 1.2 + (i % 3) * 0.5, 0.8 + Math.sin(i * 1.3) * 0.7);
    o.visible = false;
    return o;
  });
  // debu cokelat saat menghantam tanah
  const debu = Array.from({ length: 8 }, (_, i) => {
    const o = new THREE.Mesh(new THREE.SphereGeometry(0.35, 14, 10), new THREE.MeshStandardMaterial({ color: 0xb89a6e, transparent: true, opacity: 0, depthWrite: false, roughness: 1 }));
    o.userData.jauh = 0.9 + i * 0.5; o.userData.sisi = (i % 2 ? 1 : -1) * 0.5;
    o.visible = false;
    g.add(o);
    return o;
  });
  let dalamTakik = 0, ARAH = 0;
  return {
    group: g,
    atur: ({ getar, jatuh, kayu: dipotong, t }) => {
      atas.visible = !dipotong;
      kayu.visible = dipotong;
      potong.visible = cincin.visible = jatuh > 0.02 || dipotong;
      takik.visible = !dipotong && jatuh < 0.02 && dalamTakik > 0;
      takik.scale.set(1, 1, 0.3 + dalamTakik * 0.7);
      // pohon bergetar sesaat tiap kena bacok, lalu rebah menjauhi Pak Bono
      atas.rotation.set(-Math.min(1, jatuh) * (Math.PI / 2 - 0.06), ARAH, Math.sin(t * 45) * 0.04 * getar);
    },
    takik: (q: number) => { dalamTakik = Math.min(1, Math.max(0, q)); },
    arah: (dunia: number) => { ARAH = dunia - g.rotation.y - Math.PI; kayu.rotation.y = ARAH; },
    serpih: q => serpihan.forEach(o => {
      o.visible = q > 0 && q < 1;
      if (!o.visible) return;
      const a = o.userData.arah as THREE.Vector3;
      o.position.set(-a.x * q * 0.9, TUNGGUL + 0.05 + a.y * q - 2.6 * q * q, 0.25 + a.z * q * 0.8);
      o.rotation.set(q * 14 + a.x, q * 9, q * 11);
    }),
    debu: q => debu.forEach((o, i) => {
      const k = q - i * 0.04;
      o.visible = k > 0 && k < 1;
      if (!o.visible) return;
      const j = o.userData.jauh * (1 + k * 0.4), s = o.userData.sisi * (1 + k * 0.4);
      o.position.set(-Math.sin(ARAH) * j + Math.cos(ARAH) * s, 0.2 + k * 0.6, -Math.cos(ARAH) * j - Math.sin(ARAH) * s);
      o.scale.setScalar(0.6 + k * 1.6);
      (o.material as THREE.MeshStandardMaterial).opacity = (1 - k) * 0.7;
    }),
  };
}

/** Kapak: gagang kayu dengan mata besi, dipegang di ujung gagang. Mata kapak di +y lokal, tajamnya ke +z. */
export function buatKapak() {
  const g = new THREE.Group();
  mesh(g, new THREE.CylinderGeometry(0.035, 0.04, 0.85, 8), m(0x9a6a3a), [0, 0.32, 0]);
  const mata = mesh(g, new THREE.BoxGeometry(0.06, 0.2, 0.26), m(0xaab2b8, { metalness: 0.6, roughness: 0.35 }), [0, 0.66, 0.1]);
  mata.castShadow = true;
  mesh(g, new THREE.BoxGeometry(0.065, 0.24, 0.05), m(0xe8eef2, { metalness: 0.7, roughness: 0.2 }), [0, 0.66, 0.24]);
  return g;
}
