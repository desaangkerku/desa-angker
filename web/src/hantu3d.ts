// Model 3D keenam wujud hantu. Semua menghadap +z, berdiri di y=0, tinggi sekitar 2-2,6 unit.
// Batasan konten: lucu, tanpa darah, tanpa luka (lihat docs/series-bible.md).
import * as THREE from 'three';
import type { HantuId } from './hantu';

export interface ModelHantu {
  group: THREE.Group;
  /** gerakan diam (idle); t = detik. laju 0 = diam, 1 = berjalan, >1 = berlari: gerak jalan dicampur sesuai laju */
  animate: (t: number, laju?: number) => void;
  /** hanya kedipan mata (t = 0 berarti mata terpejam), untuk model yang gerak badannya diatur di tempat lain */
  kedip?: (t: number) => void;
  /** bagian yang bisa digerakkan sutradara video (rekam.ts); hanya ada di tokoh utama */
  bagian?: { badan: THREE.Group; kepala: THREE.Group; kiri?: THREE.Group; kanan?: THREE.Group; ujung?: THREE.Object3D | null };
}

export const m = (color: number, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.9, ...extra });
export const glow = (color: number, k = 1) => m(color, { emissive: color, emissiveIntensity: k });

type V3 = [number, number, number];

// ============ Gerak jalan natural ============
// Dipakai model lengkap (arwah sendiri) dan versi ringan pengunjung lain (ringan.ts) supaya gerakannya sama.
/** Sendi yang diayun saat berjalan. Grup sendi ditandai userData.sendi agar ringan.ts bisa memisahkannya. */
export type NamaSendi = 'kaki0' | 'kaki1' | 'tangan0' | 'tangan1' | 'api';
export type Sendi = Partial<Record<NamaSendi, THREE.Object3D>>;
/** b = badan yang bergerak; nilainya dicampur dari gerak diam ke gerak jalan sebesar laju (0..1, lari sampai ~1,7). */
export type GayaJalan = (t: number, laju: number, b: THREE.Object3D, s: Sendi) => void;
const campur = (a: number, b: number, k: number) => a + (b - a) * k;
const tandai = <T extends THREE.Object3D>(o: T, nama: NamaSendi) => { o.userData.sendi = nama; return o; };

export const GAYA_JALAN: Record<HantuId | 'arwah', GayaJalan> = {
  // Pocong: lompat-lompat maju, condong saat di udara, gepeng sedikit saat mendarat
  pocong(t, laju, b) {
    const k = Math.min(1, laju), f = (t * (1.7 + laju * 0.4)) % 1, udara = f < 0.62;
    const y = udara ? Math.sin((f / 0.62) * Math.PI) * (0.34 + laju * 0.08) : 0;
    const gepeng = udara ? 1 + Math.sin((f / 0.62) * Math.PI) * 0.05 : 1 - Math.sin(((f - 0.62) / 0.38) * Math.PI) * 0.13;
    b.position.y = campur(b.position.y, y, k);
    b.rotation.x = campur(b.rotation.x, udara ? 0.16 : -0.04, k);
    const sy = campur(b.scale.y, gepeng, k), sx = 1 / Math.sqrt(sy);
    b.scale.set(sx, sy, sx);
  },
  // Kuntilanak: melayang lebih tinggi, condong ke depan, rambut-gaun melambai, kedua tangan menjulur ke depan
  kuntilanak(t, laju, b, s) {
    const k = Math.min(1, laju);
    b.position.y = campur(b.position.y, 0.42 + Math.sin(t * 3) * 0.07, k);
    b.rotation.x = campur(b.rotation.x, 0.22 + laju * 0.06, k);
    b.rotation.z = campur(b.rotation.z, Math.sin(t * 2.2) * 0.09, k);
    [s.tangan0, s.tangan1].forEach((l, i) => { if (l) l.rotation.x = campur(l.rotation.x, -0.55 + Math.sin(t * 3 + i * 1.3) * 0.12, k); });
  },
  // Tuyul: langkah kecil cepat, badan memutar kiri-kanan, tangan berayun berlawanan dengan kaki
  tuyul(t, laju, b, s) {
    const k = Math.min(1, laju), w = t * (11 + laju * 3), ayun = Math.sin(w);
    b.position.y = campur(b.position.y, Math.abs(Math.cos(w)) * 0.08, k);
    b.rotation.x = campur(b.rotation.x, 0.1 + laju * 0.06, k);
    b.rotation.y = campur(b.rotation.y, ayun * 0.14, k);
    b.rotation.z = campur(b.rotation.z, ayun * 0.05, k);
    if (s.kaki0) s.kaki0.rotation.x = campur(s.kaki0.rotation.x, ayun * (0.75 + laju * 0.15), k);
    if (s.kaki1) s.kaki1.rotation.x = campur(s.kaki1.rotation.x, -ayun * (0.75 + laju * 0.15), k);
    if (s.tangan0) s.tangan0.rotation.x = campur(s.tangan0.rotation.x, -ayun * 0.5, k);
    if (s.tangan1) s.tangan1.rotation.x = campur(s.tangan1.rotation.x, ayun * 0.3, k);
  },
  // Genderuwo: langkah berat dan lambat, badan turun tiap kaki menapak, berat badan pindah kiri-kanan
  genderuwo(t, laju, b, s) {
    const k = Math.min(1, laju), w = t * (5 + laju * 1.5), ayun = Math.sin(w);
    b.position.y = campur(b.position.y, -Math.abs(Math.cos(w)) * 0.07 + 0.03, k);
    b.rotation.x = campur(b.rotation.x, 0.08 + laju * 0.05, k);
    b.rotation.z = campur(b.rotation.z, ayun * 0.07, k);
    b.rotation.y = campur(b.rotation.y, -ayun * 0.06, k);
    if (s.kaki0) s.kaki0.rotation.x = campur(s.kaki0.rotation.x, ayun * 0.5, k);
    if (s.kaki1) s.kaki1.rotation.x = campur(s.kaki1.rotation.x, -ayun * 0.5, k);
    if (s.tangan0) s.tangan0.rotation.x = campur(s.tangan0.rotation.x, -ayun * 0.42, k);
    if (s.tangan1) s.tangan1.rotation.x = campur(s.tangan1.rotation.x, ayun * 0.42, k);
  },
  // Jelangkung: boneka bertongkat satu, jalan dengan loncat-goyang kiri-kanan
  jelangkung(t, laju, b) {
    const k = Math.min(1, laju), w = t * (6 + laju * 1.5);
    b.position.y = campur(b.position.y, 0.08 + Math.abs(Math.sin(w)) * 0.22, k);
    b.rotation.z = campur(b.rotation.z, Math.sin(w) * 0.2, k);
    b.rotation.x = campur(b.rotation.x, 0.12, k);
    b.rotation.y = campur(b.rotation.y, Math.sin(w) * 0.12, k);
  },
  // Banaspati: terbang menukik ke depan, lidah api tertarik ke belakang
  banaspati(t, laju, b, s) {
    const k = Math.min(1, laju);
    b.rotation.x = campur(b.rotation.x, 0.3, k);
    b.rotation.z = campur(b.rotation.z, Math.sin(t * 2.6) * 0.08, k);
    if (s.api) s.api.rotation.x = campur(s.api.rotation.x, -0.75 - laju * 0.1, k);
  },
  // Roh arwah (belum punya wujud): melayang condong ke depan, bergoyang pelan
  arwah(t, laju, b) {
    const k = Math.min(1, laju);
    b.rotation.x = campur(b.rotation.x, 0.28, k);
    b.rotation.z = campur(b.rotation.z, Math.sin(t * 2.4) * 0.07, k);
  },
};

export function mesh(parent: THREE.Object3D, geo: THREE.BufferGeometry, material: THREE.Material, pos: V3 = [0, 0, 0], scale: V3 = [1, 1, 1], rot: V3 = [0, 0, 0]) {
  const o = new THREE.Mesh(geo, material);
  o.position.set(...pos);
  o.scale.set(...scale);
  o.rotation.set(...rot);
  o.castShadow = true;
  parent.add(o);
  return o;
}

export const bola = (r: number) => new THREE.SphereGeometry(r, 28, 20);
/** Bentuk putar dari daftar [radius, tinggi]. */
export const putar = (titik: [number, number][], seg = 28) =>
  new THREE.LatheGeometry(new THREE.SplineCurve(titik.map(([r, y]) => new THREE.Vector2(r, y))).getPoints(24).map(p => p.setX(Math.max(0, p.x))), seg);
/** Anggota badan: tabung berujung bulat dari a ke b. */
export function lengan(parent: THREE.Object3D, a: V3, b: V3, r: number, material: THREE.Material) {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
  const o = mesh(parent, new THREE.CapsuleGeometry(r, va.distanceTo(vb), 6, 14), material);
  o.position.copy(va).lerp(vb, 0.5);
  o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.sub(va).normalize());
  return o;
}

interface Wajah { y: number; z: number; jarak: number; r: number; iris?: number; kelopak?: THREE.Material; senyum?: number; warnaMulut?: number; /** mulut "o" */ bulat?: boolean }
/** Mata besar berkilau + senyum. z = permukaan wajah di titik mata. */
export function wajah(parent: THREE.Object3D, w: Wajah) {
  const mata: THREE.Group[] = [];
  for (const s of [-1, 1]) {
    const e = new THREE.Group();
    e.position.set(s * w.jarak, w.y, w.z);
    e.rotation.y = s * 0.22;
    mesh(e, bola(w.r), m(w.iris ?? 0x1c1a24, { roughness: 0.25 }), [0, 0, 0], [1, 1.2, 0.45]);
    mesh(e, bola(w.r * 0.32), new THREE.MeshBasicMaterial({ color: 0xffffff }), [w.r * 0.3, w.r * 0.45, w.r * 0.38], [1, 1, 0.5]);
    mesh(e, bola(w.r * 0.15), new THREE.MeshBasicMaterial({ color: 0xffffff }), [-w.r * 0.35, -w.r * 0.5, w.r * 0.38], [1, 1, 0.5]);
    if (w.kelopak) mesh(e, new THREE.SphereGeometry(w.r * 1.16, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.4), w.kelopak, [0, w.r * 0.1, 0], [1, 1.2, 0.6]);
    parent.add(e);
    mata.push(e);
  }
  const lebar = w.senyum ?? w.r * 0.9;
  if (w.bulat) mesh(parent, bola(lebar), m(w.warnaMulut ?? 0x4a3f48), [0, w.y - w.r * 1.75, w.z + w.r * 0.2], [0.85, 1.1, 0.4]);
  else mesh(parent, new THREE.TorusGeometry(lebar, lebar * 0.16, 8, 20, Math.PI), m(w.warnaMulut ?? 0x4a3f48), [0, w.y - w.r * 1.5, w.z + w.r * 0.25], [1, 0.7, 1], [0, 0, Math.PI]);
  return (t: number) => {
    const kedip = t % 3.7 < 0.13 ? 0.1 : 1;
    mata.forEach(e => (e.scale.y = kedip));
  };
}
export function pipi(parent: THREE.Object3D, x: number, y: number, z: number, r: number, warna: number) {
  for (const s of [-1, 1]) mesh(parent, bola(r), m(warna), [s * x, y, z], [1, 0.65, 0.25], [0, s * 0.45, 0]);
}

/** Kain sarung kotak-kotak untuk Ocong. */
function kainSarung() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d')!;
  x.fillStyle = '#2f7d5b';
  x.fillRect(0, 0, 64, 64);
  x.fillStyle = 'rgba(10,50,38,.6)';
  x.fillRect(0, 0, 24, 64);
  x.fillRect(0, 0, 64, 24);
  x.fillStyle = 'rgba(255,226,140,.9)';
  x.fillRect(42, 0, 4, 64);
  x.fillRect(0, 42, 64, 4);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Pocong. utama = Ocong, si tokoh utama: pita hijau + sarung kotak-kotak. */
function pocong(utama = false): ModelHantu {
  const g = new THREE.Group(), b = new THREE.Group();
  g.add(b);
  const kain = m(0xfaf8f0, { emissive: 0x5c5b54, emissiveIntensity: 0.45 }), lipat = m(0xe2dfd2), tali = m(0xc2b08a);
  const pita = utama ? m(0x3f9a70) : tali;
  // badan empuk, menyempit di tiap ikatan
  mesh(b, putar([[0, 0], [0.3, 0.01], [0.34, 0.07], [0.29, 0.19], [0.39, 0.36], [0.45, 0.52], [0.455, 0.64], [0.5, 0.8], [0.5, 1], [0.34, 1.18]]), kain);
  for (const [y, r] of [[0.19, 0.295], [0.62, 0.455]]) mesh(b, new THREE.TorusGeometry(r, 0.032, 10, 36), tali, [0, y, 0], [1, 1, 1], [Math.PI / 2, 0, 0]);
  // lipatan kain menyilang
  mesh(b, new THREE.TorusGeometry(0.425, 0.022, 8, 40), lipat, [0, 0.43, 0], [1, 1, 1], [Math.PI / 2 + 0.2, 0.22, 0]);
  mesh(b, new THREE.TorusGeometry(0.485, 0.022, 8, 40), lipat, [0, 0.79, 0], [1, 1, 1], [Math.PI / 2 + 0.12, -0.25, 0]);
  const k = new THREE.Group();
  k.position.y = 1.62;
  b.add(k);
  mesh(k, putar([[0, -0.7], [0.42, -0.58], [0.68, -0.22], [0.72, 0.08], [0.6, 0.42], [0.33, 0.7], [0.12, 0.86], [0.19, 1], [0.27, 1.12], [0.2, 1.11], [0, 1.02]], 40), kain);
  mesh(k, bola(0.56), m(0xf0e6da, { emissive: 0x5c5048, emissiveIntensity: 0.4 }), [0, 0, 0.24]);
  mesh(k, new THREE.TorusGeometry(0.475, 0.05, 14, 40), kain, [0, 0, 0.56], [1, 1.03, 1]);
  // pita di ikatan kepala
  for (const s of [-1, 1]) {
    mesh(k, bola(0.17), pita, [s * 0.2, 0.88, 0.1], [1.15, 0.78, 0.45], [0, 0, s * 0.35]);
    mesh(k, new THREE.CapsuleGeometry(0.045, 0.14, 4, 10), pita, [s * 0.1, 0.76, 0.2], [1, 1, 0.5], [-0.5, 0, s * 0.5]);
  }
  mesh(k, bola(0.08), pita, [0, 0.87, 0.15]);
  // wajah polos: mata bulat besar, alis sayu, pipi merona
  const kedip = wajah(k, { y: 0.02, z: 0.745, jarak: 0.2, r: 0.125, senyum: 0.09, warnaMulut: 0x6b4448 });
  for (const s of [-1, 1]) {
    mesh(k, new THREE.CapsuleGeometry(0.017, 0.09, 4, 8), m(0x8a7a70), [s * 0.2, 0.24, 0.715], [1, 1, 1], [0, 0, Math.PI / 2 - s * 0.4]);
  }
  pipi(k, 0.34, -0.13, 0.665, 0.08, 0xeaa9a0);
  let ujung: THREE.Object3D | null = null;
  if (utama) {
    const pola = (u: number, v: number) => {
      const t = kainSarung();
      t.repeat.set(u, v);
      return m(0xffffff, { map: t, side: THREE.DoubleSide });
    };
    mesh(b, new THREE.TorusGeometry(0.47, 0.14, 14, 40), pola(10, 2), [0, 0.98, 0], [1, 1, 0.85], [Math.PI / 2, 0, 0]);
    ujung = new THREE.Group();
    ujung.position.set(0.22, 0.96, 0.56);
    ujung.rotation.y = 0.3;
    mesh(ujung, new THREE.CapsuleGeometry(0.14, 0.34, 8, 18), pola(3, 2), [0, -0.24, 0], [1, 1, 0.35]);
    mesh(ujung, bola(0.12), pola(2, 2), [0, 0, 0.03], [1, 0.9, 0.7]);
    b.add(ujung);
  }
  return { group: g, kedip, bagian: { badan: b, kepala: k, ujung }, animate: (t, laju = 0) => {
    kedip(t);
    const f = (t * 0.9) % 1;
    b.position.y = f < 0.5 ? Math.sin(f * 2 * Math.PI) * 0.28 : 0;
    const s = f >= 0.5 ? 1 - Math.sin((f - 0.5) * 2 * Math.PI) * 0.06 : 1;
    b.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s));
    b.rotation.x = 0;
    if (laju > 0.01) GAYA_JALAN.pocong(t, laju, b, {});
    k.rotation.z = Math.sin(t * 1.3) * 0.05;
    if (ujung) ujung.rotation.x = -b.position.y * 1.4;
  } };
}

function kuntilanak(): ModelHantu {
  const g = new THREE.Group(), b = new THREE.Group();
  g.add(b);
  const gaun = m(0xf4eef0, { side: THREE.DoubleSide }), kulit = m(0xfbeae8, { emissive: 0x6b5558, emissiveIntensity: 0.4 }), rambut = m(0x17141d, { roughness: 0.55, side: THREE.DoubleSide });
  mesh(b, putar([[0.66, 0.2], [0.5, 0.5], [0.34, 0.95], [0.27, 1.25], [0.12, 1.36]]), gaun);
  for (let i = 0; i < 12; i++) { // ujung gaun bergelombang
    const a = (i / 12) * Math.PI * 2;
    mesh(b, bola(0.17), gaun, [Math.cos(a) * 0.53, 0.2, Math.sin(a) * 0.53], [1, 0.75, 1]);
  }
  mesh(b, bola(0.52), kulit, [0, 1.76, 0], [1, 0.96, 0.92]);
  // rambut: tudung, tirai panjang di belakang, poni belah tengah
  mesh(b, new THREE.SphereGeometry(0.59, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.52), rambut, [0, 1.8, -0.06], [1, 1, 0.98], [-0.42, 0, 0]);
  mesh(b, new THREE.CylinderGeometry(0.57, 0.72, 1.5, 32, 1, true, Math.PI * 0.42, Math.PI * 1.16), rambut, [0, 1.08, -0.06], [1, 1, 0.8]);
  for (const s of [-1, 1]) {
    lengan(b, [s * 0.5, 1.8, 0.14], [s * 0.55, 0.85, 0.2], 0.1, rambut);
    mesh(b, bola(0.3), rambut, [s * 0.25, 2.1, 0.3], [1, 0.42, 0.6], [0.35, 0, -s * 0.62]);
  }
  // bunga kamboja di rambut
  const bunga = new THREE.Group();
  bunga.position.set(0.43, 2.1, 0.4);
  bunga.rotation.set(-0.2, 0.6, 0);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    mesh(bunga, bola(0.085), m(0xf2a7c6), [Math.cos(a) * 0.1, Math.sin(a) * 0.1, 0], [1.1, 0.7, 0.4], [0, 0, a]);
  }
  mesh(bunga, bola(0.055), glow(0xffd56b, 0.4), [0, 0, 0.03]);
  b.add(bunga);
  const tangan: THREE.Group[] = [];
  for (const s of [-1, 1]) {
    const l = new THREE.Group();
    l.position.set(s * 0.27, 1.2, 0.08);
    lengan(l, [0, 0, 0], [s * 0.16, -0.16, 0.42], 0.105, gaun);
    mesh(l, bola(0.1), kulit, [s * 0.19, -0.18, 0.58]);
    b.add(l);
    tangan.push(tandai(l, s < 0 ? 'tangan0' : 'tangan1'));
  }
  const kedip = wajah(b, { y: 1.75, z: 0.44, jarak: 0.18, r: 0.1, iris: 0x5a2038, senyum: 0.12, warnaMulut: 0xa8456b });
  pipi(b, 0.32, 1.6, 0.38, 0.085, 0xf2a7c6);
  return { group: g, kedip, animate: (t, laju = 0) => {
    kedip(t + 1);
    b.position.y = 0.25 + Math.sin(t * 1.6) * 0.1;
    b.rotation.set(0, 0, Math.sin(t * 1.1) * 0.05);
    tangan.forEach((l, i) => (l.rotation.x = Math.sin(t * 1.6 + i) * 0.15));
    if (laju > 0.01) GAYA_JALAN.kuntilanak(t, laju, b, { tangan0: tangan[0], tangan1: tangan[1] });
  } };
}

function tuyul(): ModelHantu {
  const g = new THREE.Group(), b = new THREE.Group();
  g.add(b);
  const kulit = m(0xa9cfc4, { roughness: 0.6 }), celana = m(0x3d6fa5), karung = m(0xa98255);
  // kaki berengsel di pinggul supaya bisa melangkah
  const kaki = [-1, 1].map(s => {
    const l = tandai(new THREE.Group(), s < 0 ? 'kaki0' : 'kaki1');
    l.position.set(s * 0.15, 0.4, 0);
    lengan(l, [0, -0.26, 0], [-s * 0.01, -0.04, 0], 0.095, kulit);
    mesh(l, bola(0.13), kulit, [s * 0.01, -0.31, 0.06], [0.9, 0.65, 1.35]);
    g.add(l);
    return l;
  });
  mesh(b, bola(0.34), kulit, [0, 0.67, 0], [1, 1.05, 0.9]);
  mesh(b, new THREE.SphereGeometry(0.365, 28, 14, 0, Math.PI * 2, Math.PI * 0.53, Math.PI * 0.47), celana, [0, 0.67, 0], [1, 1.05, 0.93]);
  mesh(b, new THREE.TorusGeometry(0.35, 0.035, 8, 28), m(0xf0d36a), [0, 0.63, 0], [1, 0.92, 1], [Math.PI / 2, 0, 0]);
  const k = new THREE.Group();
  k.position.y = 1.42;
  b.add(k);
  mesh(k, bola(0.6), kulit, [0, 0, 0], [1.04, 0.96, 0.96]);
  for (const s of [-1, 1]) mesh(k, new THREE.ConeGeometry(0.15, 0.36, 16), kulit, [s * 0.7, 0.02, 0], [1, 1, 0.5], [0, 0, -s * 1.25]);
  const kedip = wajah(k, { y: 0.02, z: 0.54, jarak: 0.21, r: 0.14, iris: 0x24324a, senyum: 0.16 });
  mesh(k, new THREE.BoxGeometry(0.07, 0.07, 0.03), m(0xffffff), [0.05, -0.27, 0.59]);
  pipi(k, 0.4, -0.14, 0.43, 0.085, 0xe9a3a0);
  // karung hasil nyolong (tangan kiri) + koin (tangan kanan); tiap tangan berengsel di bahu
  const kiri = tandai(new THREE.Group(), 'tangan0'), kanan = tandai(new THREE.Group(), 'tangan1');
  kiri.position.set(-0.28, 0.82, 0.05);
  kanan.position.set(0.28, 0.82, 0.05);
  b.add(kiri, kanan);
  lengan(kiri, [0, 0, 0], [-0.24, -0.1, 0.11], 0.08, kulit);
  mesh(kiri, bola(0.3), karung, [-0.42, -0.32, 0.01], [1, 1.1, 0.95]);
  mesh(kiri, new THREE.ConeGeometry(0.15, 0.22, 14), karung, [-0.39, 0.05, 0.04], [1, 1, 1], [Math.PI, 0, 0]);
  mesh(kiri, new THREE.TorusGeometry(0.1, 0.026, 8, 18), m(0x6b4a2b), [-0.39, -0.02, 0.04], [1, 1, 1], [Math.PI / 2, 0, 0]);
  lengan(kanan, [0, 0, 0], [0.34, 0.04, 0.29], 0.08, kulit);
  const koin = mesh(kanan, new THREE.CylinderGeometry(0.14, 0.14, 0.04, 24), m(0xffcf4d, { metalness: 0.5, roughness: 0.3, emissive: 0xffa800, emissiveIntensity: 0.35 }), [0.48, 0.18, 0.41], [1, 1, 1], [Math.PI / 2, 0, 0]);
  const sendi: Sendi = { kaki0: kaki[0], kaki1: kaki[1], tangan0: kiri, tangan1: kanan };
  return { group: g, kedip, animate: (t, laju = 0) => {
    kedip(t + 2);
    b.position.y = Math.abs(Math.sin(t * 3)) * 0.05;
    b.rotation.set(0, 0, 0);
    kaki.forEach(l => (l.rotation.x = 0));
    kiri.rotation.x = kanan.rotation.x = 0;
    if (laju > 0.01) GAYA_JALAN.tuyul(t, laju, b, sendi);
    k.rotation.z = Math.sin(t * 1.5) * 0.1;
    koin.rotation.z = t * 3;
    koin.position.y = 0.22 + Math.abs(Math.sin(t * 3)) * 0.1;
  } };
}

function genderuwo(): ModelHantu {
  const g = new THREE.Group(), b = new THREE.Group();
  g.add(b);
  const bulu = m(0x5b4030, { flatShading: true }), buluMuda = m(0x8a6748, { flatShading: true }), muka = m(0xb08a67), taring = m(0xfff6de);
  // kaki besar berengsel di pinggul
  const kaki = [-1, 1].map(s => {
    const l = tandai(new THREE.Group(), s < 0 ? 'kaki0' : 'kaki1');
    l.position.set(s * 0.36, 0.62, 0);
    lengan(l, [0, -0.37, 0], [-s * 0.02, -0.07, 0], 0.25, bulu);
    mesh(l, bola(0.28), buluMuda, [s * 0.02, -0.48, 0.12], [1, 0.5, 1.25]);
    g.add(l);
    return l;
  });
  mesh(b, new THREE.IcosahedronGeometry(0.88, 3), bulu, [0, 1.2, 0], [1.08, 1, 0.82]);
  mesh(b, new THREE.IcosahedronGeometry(0.62, 3), buluMuda, [0, 1.06, 0.26], [0.95, 1, 0.82]);
  // bulu kusut di badan
  for (let i = 0; i < 70; i++) {
    const y = 0.92 - (i / 69) * 1.55, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996;
    const n = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
    if (n.z > 0.3) continue;
    const c = mesh(b, new THREE.ConeGeometry(0.11, 0.28, 5), i % 3 ? bulu : buluMuda, [n.x * 0.95, 1.2 + n.y * 0.88, n.z * 0.72]);
    c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n.clone().add(new THREE.Vector3(0, -0.7, 0)).normalize());
  }
  const k = new THREE.Group();
  k.position.set(0, 2.02, 0.2);
  b.add(k);
  mesh(k, new THREE.IcosahedronGeometry(0.6, 3), bulu, [0, 0, 0], [1.05, 0.95, 0.9]);
  mesh(k, bola(0.47), muka, [0, -0.06, 0.2], [1.05, 0.88, 0.82]);
  for (let i = 0; i < 9; i++) mesh(k, new THREE.ConeGeometry(0.12, 0.36, 5), bulu, [(i - 4) * 0.115, 0.56 - Math.abs(i - 4) * 0.045, (i % 2) * 0.14], [1, 1, 1], [0.15, 0, -(i - 4) * 0.17]);
  for (const s of [-1, 1]) {
    mesh(k, bola(0.15), muka, [s * 0.63, 0.04, 0], [0.6, 1, 0.6]);
    mesh(k, new THREE.CapsuleGeometry(0.05, 0.17, 4, 10), bulu, [s * 0.2, 0.2, 0.54], [1, 1, 1], [0, 0, Math.PI / 2 + s * 0.22]);
    mesh(k, new THREE.ConeGeometry(0.05, 0.16, 12), taring, [s * 0.16, -0.22, 0.58]);
  }
  mesh(k, bola(0.11), m(0x7c573d), [0, -0.07, 0.6], [1.3, 0.8, 0.7]);
  const kedip = wajah(k, { y: 0.06, z: 0.55, jarak: 0.2, r: 0.075, iris: 0x2a1408, senyum: 0.001 });
  mesh(k, new THREE.CapsuleGeometry(0.024, 0.32, 4, 10), m(0x3a241a), [0, -0.29, 0.565], [1, 1, 1], [0, 0, Math.PI / 2]);
  const tangan: THREE.Group[] = [];
  for (const s of [-1, 1]) {
    const l = new THREE.Group();
    l.position.set(s * 0.82, 1.55, 0.05);
    lengan(l, [0, 0, 0], [s * 0.3, -0.75, 0.14], 0.23, bulu);
    mesh(l, bola(0.27), buluMuda, [s * 0.34, -1.0, 0.2]);
    b.add(l);
    tangan.push(tandai(l, s < 0 ? 'tangan0' : 'tangan1'));
  }
  const sendi: Sendi = { kaki0: kaki[0], kaki1: kaki[1], tangan0: tangan[0], tangan1: tangan[1] };
  return { group: g, kedip, animate: (t, laju = 0) => {
    kedip(t + 0.5);
    const n = Math.sin(t * 1.4);
    b.scale.set(1 + n * 0.015, 1 + n * 0.02, 1 + n * 0.015);
    b.position.y = 0;
    b.rotation.set(0, 0, 0);
    kaki.forEach(l => (l.rotation.x = 0));
    k.rotation.y = Math.sin(t * 0.7) * 0.18 * (1 - Math.min(1, laju) * 0.7);
    tangan.forEach((l, i) => (l.rotation.x = Math.sin(t * 1.4 + i * Math.PI) * 0.12));
    if (laju > 0.01) GAYA_JALAN.genderuwo(t, laju, b, sendi);
  } };
}

function jelangkung(): ModelHantu {
  const g = new THREE.Group(), b = new THREE.Group();
  g.add(b);
  const kayu = m(0x7a5636, { flatShading: true }), batok = m(0x9a6b42, { roughness: 0.7 }), baju = m(0xd8c46a, { side: THREE.DoubleSide }), jerami = m(0xe0c27a);
  mesh(b, new THREE.CylinderGeometry(0.055, 0.07, 1.5, 8), kayu, [0, 0.75, 0]);
  mesh(b, new THREE.CylinderGeometry(0.055, 0.055, 1.75, 8), kayu, [0, 1.12, 0], [1, 1, 1], [0, 0, Math.PI / 2]);
  // baju kain bertambal
  mesh(b, putar([[0.48, 0.4], [0.4, 0.7], [0.31, 1.05], [0.2, 1.28], [0.08, 1.34]]), baju);
  for (const s of [-1, 1]) {
    mesh(b, new THREE.CylinderGeometry(0.13, 0.22, 0.52, 18, 1, true), baju, [s * 0.46, 1.11, 0], [1, 1, 1], [0, 0, s * Math.PI / 2]);
    for (let i = 0; i < 6; i++) mesh(b, new THREE.ConeGeometry(0.025, 0.3, 5), jerami, [s * 0.94, 1.12 + (i - 2.5) * 0.035, ((i % 3) - 1) * 0.05], [1, 1, 1], [0, 0, -s * (Math.PI / 2 + (i - 2.5) * 0.16)]);
  }
  mesh(b, new THREE.BoxGeometry(0.19, 0.19, 0.02), m(0xb5523f), [0.13, 0.78, 0.375], [1, 1, 1], [-0.22, 0.3, 0.15]);
  mesh(b, new THREE.BoxGeometry(0.15, 0.15, 0.02), m(0x4f7d6a), [-0.16, 0.6, 0.41], [1, 1, 1], [-0.22, -0.35, -0.2]);
  mesh(b, new THREE.TorusGeometry(0.2, 0.065, 8, 24), m(0xb5523f), [0, 1.31, 0], [1, 1, 1], [Math.PI / 2, 0, 0]);
  const k = new THREE.Group();
  k.position.y = 1.78;
  b.add(k);
  mesh(k, bola(0.5), batok, [0, 0, 0], [1.02, 0.97, 0.95]);
  for (let i = 0; i < 11; i++) { // rambut jerami
    const a = (i / 11) * Math.PI * 2;
    mesh(k, new THREE.ConeGeometry(0.045, 0.42, 6), jerami, [Math.cos(a) * 0.15, 0.6, Math.sin(a) * 0.15], [1, 1, 1], [Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6]);
  }
  // wajah digambar kapur
  const kapur = new THREE.MeshBasicMaterial({ color: 0xfff6df });
  for (const s of [-1, 1]) {
    mesh(k, new THREE.TorusGeometry(0.1, 0.022, 8, 24), kapur, [s * 0.18, 0.06, 0.45], [1, 1.1, 1], [0, s * 0.35, 0]);
    mesh(k, bola(0.042), kapur, [s * 0.18, 0.06, 0.455]);
  }
  mesh(k, new THREE.TorusGeometry(0.16, 0.02, 8, 20, Math.PI), kapur, [0, -0.15, 0.465], [1, 0.65, 1], [0.15, 0, Math.PI]);
  for (const x of [-0.08, 0, 0.08]) mesh(k, new THREE.CapsuleGeometry(0.013, 0.06, 4, 6), kapur, [x, -0.245 + Math.abs(x) * 0.25, 0.465]);
  return { group: g, animate: (t, laju = 0) => {
    b.rotation.set(0, Math.sin(t * 0.9) * 0.2, Math.sin(t * 2) * 0.09);
    k.rotation.z = Math.sin(t * 2 + 1) * 0.14;
    b.position.y = 0.12 + Math.sin(t * 2.4) * 0.06;
    if (laju > 0.01) {
      GAYA_JALAN.jelangkung(t, laju, b, {});
      k.rotation.z -= Math.sin(t * (6 + laju * 1.5) - 0.6) * 0.18 * Math.min(1, laju); // kepala telat menyusul goyangan
    }
  } };
}

function banaspati(): ModelHantu {
  const g = new THREE.Group(), b = new THREE.Group();
  g.add(b);
  b.position.y = 1.15;
  mesh(b, bola(0.6), m(0xff7a2a, { emissive: 0xff4a10, emissiveIntensity: 0.6 }));
  mesh(b, bola(0.5), m(0xffc04d, { emissive: 0xff9a20, emissiveIntensity: 0.6 }), [0, -0.06, 0.17], [1, 0.92, 0.94]);
  const lidah: { o: THREE.Mesh; f: number }[] = [];
  const apiG = tandai(new THREE.Group(), 'api'); // semua lidah api, ditarik ke belakang saat terbang maju
  b.add(apiG);
  const api = (x: number, y: number, z: number, r: number, h: number, warna: number, miring = 0) => {
    const geo = putar([[0, -0.1], [r * 0.85, 0.05], [r, h * 0.25], [r * 0.45, h * 0.65], [0, h]], 16);
    lidah.push({ o: mesh(apiG, geo, glow(warna, 0.65), [x, y, z], [1, 1, 1], [0, 0, miring]), f: lidah.length * 1.7 });
  };
  api(0, 0.35, -0.05, 0.34, 1.1, 0xff5a1c);
  api(0, 0.42, 0.14, 0.2, 0.7, 0xffb03a);
  for (const s of [-1, 1]) {
    api(s * 0.3, 0.28, -0.05, 0.25, 0.75, 0xff6a20, -s * 0.28);
    api(s * 0.5, 0.02, -0.08, 0.2, 0.6, 0xff4a18, -s * 0.5);
    api(s * 0.22, 0.2, -0.36, 0.25, 0.8, 0xff5a1c, -s * 0.15);
  }
  const kedip = wajah(b, { y: 0.02, z: 0.6, jarak: 0.2, r: 0.11, iris: 0x4a1505, senyum: 0.15, warnaMulut: 0x7a2208 });
  for (const s of [-1, 1]) mesh(b, new THREE.CapsuleGeometry(0.03, 0.14, 4, 8), m(0x7a2208), [s * 0.2, 0.21, 0.6], [1, 1, 1], [0, 0, Math.PI / 2 + s * 0.35]);
  const percik = Array.from({ length: 7 }, (_, i) => mesh(g, bola(0.045), glow(0xffb040, 1.2), [0, i, 0]));
  const cahaya = new THREE.PointLight(0xff8a3a, 5, 6);
  cahaya.position.set(0, 1.2, 0.9);
  g.add(cahaya);
  return { group: g, kedip, animate: (t, laju = 0) => {
    kedip(t + 3);
    b.position.y = 1.15 + Math.sin(t * 2) * 0.1;
    b.rotation.set(0, 0, 0);
    apiG.rotation.x = 0;
    if (laju > 0.01) GAYA_JALAN.banaspati(t, laju, b, { api: apiG });
    const nyala = 1 + Math.min(1, laju) * 0.25; // api lebih panjang saat melesat
    lidah.forEach(({ o, f }) => o.scale.set(1, nyala + Math.sin(t * 6 + f) * 0.14, 1));
    percik.forEach((p, i) => {
      const f = (t * 0.5 + i / 7) % 1, a = i * 2.4 + t * 0.6;
      p.position.set(Math.cos(a) * (0.85 - f * 0.3), 0.6 + f * 2, Math.sin(a) * (0.85 - f * 0.3));
      p.scale.setScalar(1 - f);
    });
    cahaya.intensity = 5 + Math.sin(t * 9) * 0.8;
  } };
}

const PEMBUAT: Record<HantuId, () => ModelHantu> = { pocong: () => pocong(), kuntilanak, tuyul, genderuwo, jelangkung, banaspati };
export const buatHantu = (id: HantuId): ModelHantu => PEMBUAT[id]();
export const buatOcong = (): ModelHantu => pocong(true);

/** Kain lurik untuk baju Mbah Kunci. */
function kainLurik() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 8;
  const x = c.getContext('2d')!;
  x.fillStyle = '#6b4a35';
  x.fillRect(0, 0, 64, 8);
  x.fillStyle = '#2e2019';
  for (const p of [0, 16, 32, 48]) x.fillRect(p, 0, 7, 8);
  x.fillStyle = '#d9b77c';
  for (const p of [10, 42]) x.fillRect(p, 0, 2, 8);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function kunci(skala: number, logam: THREE.Material) {
  const g = new THREE.Group();
  mesh(g, new THREE.TorusGeometry(0.13, 0.04, 10, 24), logam, [0, 0.36, 0]);
  mesh(g, new THREE.CylinderGeometry(0.035, 0.035, 0.5, 12), logam);
  mesh(g, new THREE.BoxGeometry(0.15, 0.05, 0.05), logam, [0.09, -0.22, 0]);
  mesh(g, new THREE.BoxGeometry(0.11, 0.05, 0.05), logam, [0.07, -0.11, 0]);
  g.scale.setScalar(skala);
  return g;
}

/** Mbah Kunci, juru kunci desa: karakter pemilik akun. */
export function buatMbahKunci(): ModelHantu {
  const g = new THREE.Group(), b = new THREE.Group();
  g.add(b);
  const kulit = m(0xc98f64, { emissive: 0x4a2c18, emissiveIntensity: 0.3 }), putih = m(0xf5f1e6, { emissive: 0x55524a, emissiveIntensity: 0.4 });
  const sarungTex = kainSarung();
  sarungTex.repeat.set(8, 2.4);
  const sarung = m(0xffffff, { map: sarungTex }), lurikTex = kainLurik();
  lurikTex.repeat.set(7, 1);
  const lurik = m(0xffffff, { map: lurikTex }), kain = m(0x6b4a35), blangkon = m(0x3a2418), emas = m(0xe9b84a, { metalness: 0.45, roughness: 0.35, emissive: 0x9a6510, emissiveIntensity: 0.4 });
  for (const s of [-1, 1]) {
    mesh(g, bola(0.14), kulit, [s * 0.17, 0.09, 0.14], [0.9, 0.55, 1.3]);
    mesh(g, bola(0.15), m(0x4a3020), [s * 0.17, 0.035, 0.14], [0.95, 0.22, 1.35]);
  }
  mesh(b, putar([[0, 0.1], [0.36, 0.11], [0.4, 0.2], [0.41, 0.5], [0.38, 0.72], [0, 0.74]]), sarung);
  mesh(b, putar([[0, 0.6], [0.43, 0.61], [0.44, 0.7], [0.4, 0.95], [0.27, 1.14], [0, 1.18]]), lurik);
  for (const y of [0.75, 0.88, 1.01]) mesh(b, bola(0.026), emas, [0, y, 0.435 - (y - 0.75) * 0.33]);
  // serenceng kunci di pinggang
  const renceng = new THREE.Group();
  renceng.position.set(0.3, 0.62, 0.35);
  mesh(renceng, new THREE.TorusGeometry(0.09, 0.018, 8, 20), emas);
  for (const [i, warna] of [emas, m(0xb8c0c4, { metalness: 0.5, roughness: 0.4 }), m(0xb5734a, { metalness: 0.4, roughness: 0.4 })].entries()) {
    const kc = kunci(0.42, warna);
    kc.position.set((i - 1) * 0.07, -0.2, 0.02 * i);
    kc.rotation.z = (i - 1) * 0.3 + Math.PI;
    kc.rotation.x = Math.PI;
    renceng.add(kc);
  }
  b.add(renceng);
  // kepala
  const k = new THREE.Group();
  k.position.y = 1.62;
  b.add(k);
  mesh(k, bola(0.56), kulit, [0, 0, 0], [1.02, 0.95, 0.96]);
  for (const s of [-1, 1]) {
    mesh(k, bola(0.13), kulit, [s * 0.57, -0.04, 0], [0.55, 1, 0.75]);
    mesh(k, bola(0.12), putih, [s * 0.5, 0.06, -0.12], [0.6, 1.1, 1.1]);
    mesh(k, new THREE.CapsuleGeometry(0.045, 0.15, 6, 12), putih, [s * 0.21, 0.185, 0.52], [1, 1, 0.8], [0, 0, Math.PI / 2 - s * 0.25]);
    lengan(k, [s * 0.05, -0.17, 0.57], [s * 0.2, -0.21, 0.53], 0.068, putih); // kumis tebal
    lengan(k, [s * 0.2, -0.21, 0.53], [s * 0.34, -0.13, 0.46], 0.042, putih);
  }
  mesh(k, bola(0.1), m(0xb87a52), [0, -0.06, 0.57], [1.15, 0.85, 0.8]);
  mesh(k, new THREE.ConeGeometry(0.11, 0.26, 16), putih, [0, -0.54, 0.34], [1, 1, 0.7], [Math.PI - 0.25, 0, 0]);
  const kedip = wajah(k, { y: 0.04, z: 0.5, jarak: 0.2, r: 0.09, iris: 0x2a1810, senyum: 0.001, warnaMulut: 0xc98f64 });
  pipi(k, 0.36, -0.06, 0.41, 0.075, 0xdf8468);
  // blangkon miring
  const topi = new THREE.Group();
  topi.rotation.set(-0.16, 0, -0.14);
  mesh(topi, new THREE.SphereGeometry(0.6, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.42), blangkon, [0, 0.09, -0.02], [1.02, 0.95, 1]);
  mesh(topi, new THREE.TorusGeometry(0.565, 0.028, 10, 40), m(0x6e4a2a), [0, 0.25, -0.02], [1.02, 1, 2.4], [Math.PI / 2, 0, 0]);
  mesh(topi, bola(0.15), blangkon, [0, 0.2, -0.62]);
  for (let i = 0; i < 9; i++) { // titik motif batik
    if (Math.abs(i - 4) < 1) continue;
    const a = ((i - 4) / 9) * Math.PI * 1.5;
    mesh(topi, bola(0.03), m(0xd9b77c), [Math.sin(a) * 0.515, 0.42, Math.cos(a) * 0.505 - 0.02]);
  }
  for (const s of [-1, 1]) lengan(topi, [s * 0.24, 0.31, 0.51], [0, 0.5, 0.45], 0.03, m(0xd9b77c)); // lipatan depan blangkon
  k.add(topi);
  // tangan kiri melambai, tangan kanan memegang kunci raksasa
  const kiri = new THREE.Group();
  kiri.position.set(0.34, 1.02, 0.02);
  lengan(kiri, [0, 0, 0], [0.32, 0.06, 0.14], 0.11, kain);
  mesh(kiri, bola(0.11), kulit, [0.46, 0.12, 0.2]);
  b.add(kiri);
  const kanan = new THREE.Group();
  kanan.position.set(-0.34, 1.02, 0.02);
  lengan(kanan, [0, 0, 0], [-0.26, -0.14, 0.24], 0.11, kain);
  mesh(kanan, bola(0.12), kulit, [-0.36, -0.18, 0.34]);
  const besar = kunci(1.9, emas);
  besar.name = 'kunci-besar';
  besar.position.set(-0.46, -0.04, 0.42);
  besar.rotation.z = 0.3; // ujung kunci condong ke luar supaya tidak menembus kepala
  kanan.add(besar);
  b.add(kanan);
  return { group: g, kedip, bagian: { badan: b, kepala: k, kiri, kanan }, animate: t => {
    kedip(t + 1.5);
    b.rotation.z = Math.sin(t * 1.2) * 0.03;
    k.rotation.z = Math.sin(t * 1.2 + 1) * 0.06;
    kiri.rotation.z = 0.3 + Math.sin(t * 3) * 0.22;
    kanan.rotation.x = Math.sin(t * 1.2) * 0.07;
    renceng.rotation.z = Math.sin(t * 2.4) * 0.15;
  } };
}

/** Pak Bono, mandor PT Griya Mulus Sejahtera. */
export interface ModelBono extends ModelHantu {
  /** bagian yang digerakkan takut.ts */
  bagian: { badan: THREE.Group; kepala: THREE.Group; kaki: THREE.Group[]; kiri: THREE.Group; kanan: THREE.Group; helm: THREE.Group; papan: THREE.Group; kaget: (ya: boolean) => void };
}

export function buatPakBono(): ModelBono {
  const g = new THREE.Group(), b = new THREE.Group();
  g.add(b);
  const kulit = m(0xe0a87c, { emissive: 0x4a2c18, emissiveIntensity: 0.25 }), kuning = m(0xffc928, { roughness: 0.45 }), oranye = m(0xf0702a), kemeja = m(0xdfe6ea), celana = m(0x34435a), pantul = m(0xf7f3b8, { emissive: 0x8a8750, emissiveIntensity: 0.4 });
  const kaki = [-1, 1].map(s => {
    const l = new THREE.Group();
    l.position.set(s * 0.19, 0.5, 0);
    lengan(l, [0, 0, 0], [0, -0.3, 0], 0.14, celana);
    mesh(l, bola(0.16), m(0x3a2a20), [0, -0.41, 0.06], [0.9, 0.6, 1.3]);
    b.add(l);
    return l;
  });
  mesh(b, putar([[0, 0.42], [0.36, 0.44], [0.47, 0.62], [0.46, 0.82], [0.35, 1.06], [0, 1.16]]), oranye);
  mesh(b, new THREE.TorusGeometry(0.472, 0.03, 8, 36), pantul, [0, 0.7, 0], [1, 1, 1.6], [Math.PI / 2, 0, 0]);
  mesh(b, new THREE.BoxGeometry(0.14, 0.2, 0.04), kemeja, [0, 1.0, 0.36], [1, 1, 1], [-0.45, 0, 0]);
  mesh(b, new THREE.ConeGeometry(0.055, 0.26, 8), m(0xb5373a), [0, 0.95, 0.42], [1, 1, 0.5], [-0.35, 0, 0]);
  const k = new THREE.Group();
  k.position.y = 1.58;
  b.add(k);
  mesh(k, bola(0.53), kulit, [0, 0, 0], [1.05, 0.95, 0.96]);
  mesh(k, bola(0.09), m(0xcf9065), [0, -0.05, 0.53], [1.2, 0.9, 0.8]);
  for (const s of [-1, 1]) {
    mesh(k, bola(0.12), kulit, [s * 0.55, -0.04, 0], [0.55, 1, 0.75]);
    lengan(k, [s * 0.02, -0.165, 0.525], [s * 0.13, -0.18, 0.5], 0.035, m(0x2a201c));
    mesh(k, new THREE.CapsuleGeometry(0.026, 0.13, 4, 10), m(0x2a201c), [s * 0.2, 0.19, 0.49], [1, 1, 1], [0, 0, Math.PI / 2 - s * 0.35]);
  }
  const tenang = new THREE.Group(), melotot = new THREE.Group();
  k.add(tenang, melotot);
  melotot.visible = false;
  for (const s of [-1, 1]) {
    mesh(melotot, bola(0.16), m(0xffffff, { emissive: 0x777777, emissiveIntensity: 0.4 }), [s * 0.19, 0.05, 0.43], [1, 1.2, 0.7]);
    mesh(melotot, bola(0.045), m(0x1c1a24), [s * 0.185, 0.05, 0.545], [1, 1, 0.5]);
  }
  mesh(melotot, bola(0.13), m(0x4a1f22), [0, -0.3, 0.42], [0.9, 1.15, 0.45]);
  for (const x of [-0.09, 0, 0.09]) mesh(k, new THREE.CapsuleGeometry(0.014, 0.16, 4, 6), m(0x2a201c), [x, 0.53, 0], [1, 1, 1], [0, 0, -x * 4]); // rambut tiga helai, terlihat saat helm lepas
  const kedip = wajah(tenang, { y: 0.03, z: 0.475, jarak: 0.2, r: 0.085, senyum: 0.001, warnaMulut: 0xe0a87c });
  const helm = new THREE.Group();
  k.add(helm);
  mesh(helm, new THREE.SphereGeometry(0.58, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.46), kuning, [0, 0.17, -0.02], [1.02, 0.92, 1.02]);
  mesh(helm, new THREE.CylinderGeometry(0.66, 0.68, 0.045, 40), kuning, [0, 0.235, 0.05], [0.97, 1, 1.05]);
  mesh(helm, new THREE.TorusGeometry(0.55, 0.045, 8, 28, Math.PI), kuning, [0, 0.19, -0.02], [1, 0.97, 1], [0, Math.PI / 2, 0]);
  // papan jepit
  const papan = new THREE.Group();
  papan.position.set(0.18, 0.86, 0.62);
  papan.rotation.set(-0.7, -0.2, 0);
  mesh(papan, new THREE.BoxGeometry(0.42, 0.52, 0.03), m(0x8a5a34));
  mesh(papan, new THREE.BoxGeometry(0.35, 0.43, 0.01), m(0xfafaf2), [0, -0.02, 0.022]);
  mesh(papan, new THREE.BoxGeometry(0.16, 0.06, 0.04), m(0x9aa4aa), [0, 0.23, 0.025]);
  for (const y of [0.1, 0.02, -0.06]) mesh(papan, new THREE.BoxGeometry(0.25, 0.018, 0.006), m(0x7a858c), [0, y, 0.03]);
  b.add(papan);
  const kanan = new THREE.Group();
  kanan.position.set(0.38, 0.98, 0.02);
  lengan(kanan, [0, 0, 0], [0.02, -0.22, 0.44], 0.1, kemeja);
  mesh(kanan, bola(0.105), kulit, [-0.01, -0.21, 0.58]);
  b.add(kanan);
  const tangan = new THREE.Group();
  tangan.position.set(-0.38, 0.98, 0.02);
  lengan(tangan, [0, 0, 0], [-0.16, -0.3, 0.1], 0.1, kemeja);
  mesh(tangan, bola(0.105), kulit, [-0.2, -0.43, 0.14]);
  b.add(tangan);
  const kaget = (ya: boolean) => { melotot.visible = ya; tenang.visible = !ya; };
  return { group: g, kedip, bagian: { badan: b, kepala: k, kaki, kiri: tangan, kanan, helm, papan, kaget }, animate: t => {
    kedip(t + 0.8);
    kaki.forEach((l, i) => (l.rotation.x = Math.sin(t * 6 + i * Math.PI) * 0.45));
    tangan.rotation.x = Math.sin(t * 6) * 0.35;
    b.position.y = Math.abs(Math.sin(t * 6)) * 0.04;
    k.rotation.y = Math.sin(t * 0.9) * 0.4;
  } };
}
